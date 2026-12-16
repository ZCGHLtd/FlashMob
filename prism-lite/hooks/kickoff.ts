import type { EngineInterface } from 'claude-code'

/**
 * 5h 窗口重置后自动发一条极小的 haiku 请求，让新窗口立即开始计时。
 *
 * 全局只由一个会话触发：各会话通过跨会话的 `$.store` 抢占同一个
 * 「已过期 resetsAt」，写入后稍等再读回，只有读回仍是自己的会话才发送。
 */

/** 检查间隔：1 分钟 */
export const KICKOFF_INTERVAL_MS = 60_000

/** 抢占写入后等待其他会话写入落定的时间 */
const CLAIM_SETTLE_MS = 3_000

/** 跨会话存储的抢占记录 key */
const CLAIM_KEY = 'kickoff.claim'

type Claim = { reset: string; owner: string }

function parseClaim(saved: unknown): Claim | null {
  if (typeof saved !== 'string') {
    return null
  }
  const [reset, owner] = saved.split('|')

  return reset && owner ? { reset, owner } : null
}

/**
 * 读取 5h 窗口；若其 resetsAt 已过去（窗口已重置、尚无新请求开计时），
 * 且没有会话为这次重置触发过，则抢占并发一条测试请求。
 * 返回是否真正发出了请求。
 */
export async function checkKickoff($: EngineInterface): Promise<boolean> {
  const { rateLimits } = await $.session.usage({})
  const fiveHour = rateLimits.find(l => l.kind === 'five_hour')
  const resetsAt = fiveHour?.resetsAt ?? null
  const at = resetsAt === null ? NaN : Date.parse(resetsAt)

  // 没有已知的重置时间，或窗口仍未到期：不处理
  if (resetsAt === null || Number.isNaN(at) || at > (await $.clock.now())) {
    return false
  }
  // 这次重置已被某个会话处理过
  if (parseClaim(await $.store.get(CLAIM_KEY))?.reset === resetsAt) {
    return false
  }
  const me = await $.session.id()
  await $.store.set(CLAIM_KEY, `${resetsAt}|${me}`)
  await $.clock.sleep(CLAIM_SETTLE_MS)

  // 多个会话同时抢占时，以最后写入者为准，其余放弃
  if (parseClaim(await $.store.get(CLAIM_KEY))?.owner !== me) {
    return false
  }
  const r = await $.model.complete({ model: 'haiku', prompt: 'ping，只回复 pong' })

  if (r.isAnswered) {
    $.ui.toast('Prism：5h 额度已重置，已发送测试请求开始新窗口计时')
  } else {
    // 失败时释放抢占，下一轮重试
    await $.store.set(CLAIM_KEY, '')
    $.ui.log(`prism-lite kickoff failed: ${r.reason}`)
  }

  return r.isAnswered
}
