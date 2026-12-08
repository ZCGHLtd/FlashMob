import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import type { On, TurnStepInput } from 'claude-code'

/** 测试里的引擎 */
type Engine = Parameters<TestBody>[0]

/** 提示框上方区域的挂载参数，空间足够画完整面板 */
const BAND = {
  plugin: 'prism-lite',
  component: 'AbovePrompt',
  surface: 'desktop',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 30,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 29 },
    view: {},
  },
} as const

/** 模型请求的结果：200 个输出 token，输入 1000（其中 900 来自缓存） */
function result(e: TurnStepInput) {
  return {
    turnId: e.turnId,
    index: e.index,
    answer: '你好',
    toolUses: [],
    stopReason: 'end_turn' as const,
    usage: { input_tokens: 50, output_tokens: 200, cache_read_input_tokens: 900, cache_creation_input_tokens: 50, model: 'test' },
  }
}

/** 引擎侧的桩：主题、存储、命令、用量 */
function engine(on: On): void {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'prism-theme' } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: { isSet: true, version: 1 } }))
  on('command.register', () => ({ value: { command: 'prism' } }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { tokens: 191000, window: 1000000, percent: 19 }, rateLimits: [] },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.step', async function* (_, e) {
    yield { kind: 'text' as const, index: 0, text: '你' }
    yield { kind: 'text' as const, index: 0, text: '好' }

    return result(e)
  })
}

/** 把一次模型请求的输出流读完，返回其中的文字块与结果 */
async function drain($: Engine, input: TurnStepInput) {
  const stream = $.turn.step(input)
  const texts: string[] = []

  for (;;) {
    const item = await stream.next()

    if (item.done === true) {
      return { texts, answer: item.value.answer }
    }
    if (item.value.kind === 'text') {
      texts.push(item.value.text)
    }
  }
}

/** 面板里全部 SVG 的源码（试管、概览、统计格、配额……）拼在一起 */
async function panelSvg($: Engine): Promise<string> {
  const ui = await $.ui.mount(BAND)
  const svgs = await ui.findAll({ type: 'Svg' })
  await ui.unmount()

  return svgs.map(svg => String(svg.props?.source ?? '')).join(' ')
}

test('出字速度钩子原样转发输出流，面板画出首字延迟、速率与累计缓存', async ($, on) => {
  engine(on)
  // 时钟：请求开始 0ms，首字 1000ms，结束 3000ms，之后都是 3000ms
  const times = [0, 1000, 3000]
  on('clock.now', () => ({ value: times.shift() ?? 3000 }))

  const out = await drain($, { turnId: 't1', index: 0, model: 'test', messageCount: 1 })
  // 分块与结果原样转发，顺序不变
  expect(out.texts).toEqual(['你', '好'])
  expect(out.answer).toBe('你好')

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const svg = await panelSvg($)
  // 速率 200 tok / 2s = 100.0；首字 1.00 秒；累计缓存 900 / 1000 = 90%
  expect(svg).toContain('100.0')
  expect(svg).toMatch(/>1\.00<tspan[^>]*>s</)
  expect(svg).toContain('累计 90%')
})

test('子代理的请求不计入出字速度', async ($, on) => {
  engine(on)
  on('clock.now', () => ({ value: 0 }))

  const out = await drain($, { turnId: 't2', index: 0, model: 'test', messageCount: 1, agentId: 'a1' })
  expect(out.texts).toEqual(['你', '好'])

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const svg = await panelSvg($)
  expect(svg).not.toContain('累计')
  expect(svg).not.toContain('tok/s</text>')
})
