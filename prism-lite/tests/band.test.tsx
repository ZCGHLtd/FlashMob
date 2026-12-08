import { expect, test } from 'claude-code/testing'

/** 提示框上方区域的挂载参数，空间足够画完整卡片 */
const BAND = {
  plugin: 'prism-lite',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 30,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 29 },
    view: {},
  },
} as const

/** 模拟一次用量读数 */
const USAGE = {
  startedAt: 0,
  context: { tokens: 191000, window: 1000000, percent: 19 },
  rateLimits: [
    { kind: 'five_hour', percentUsed: 5, resetsAt: '2099-01-01T00:00:00Z' },
    { kind: 'seven_day', percentUsed: 19 },
  ],
  cost: { usd: 2.45 },
}

test('容量瓶一行与详情卡的分段按钮都能画出，并且能切换', async ($, on) => {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'prism-theme' } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: { isSet: true, version: 1 } }))
  on('command.register', () => ({ value: { command: 'prism' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: Date.parse('2098-12-31T20:00:00Z') }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })

    // 一行里的百分比与短写的 token 数
    expect((await ui.find({ type: 'Text', text: /^19%$/ }))?.text).toBe('19%')
    expect((await ui.find({ type: 'Text', text: /191k\/1M/ }))?.text).toContain('191k/1M')

    // 卡片主页：压缩阈值、轻量重开、⚙ 与两个图标按钮；设置页的控件此时不在
    for (const key of ['t-0', 't-80', 't-90', 'compact-now', 'gear', 'pin', 'hide']) {
      expect(await ui.find({ key })).toBeTruthy()
    }
    expect(await ui.find({ key: 's-warm' })).toBeFalsy()
    // 试管 / 长条切换只在能画 Svg 的界面出现
    expect(Boolean(await ui.find({ key: 'tube' }))).toBe(surface === 'desktop')

    // 选中阈值 80：该项不再变暗
    expect((await ui.find({ key: 't-80' }))?.props?.dimColor).toBe(true)
    await ui.press({ key: 't-80' })
    expect((await ui.find({ key: 't-80' }))?.props?.dimColor).toBe(false)
    await ui.press({ key: 't-0' })

    if (surface === 'desktop') {
      expect((await ui.find({ key: 'tube' }))?.props?.label).toBe('● 实体试管')
      await ui.press({ key: 'tube' })
      expect((await ui.find({ key: 'tube' }))?.props?.label).toBe('● 极简长条')
      await ui.press({ key: 'tube' })
    }

    // ⚙ 进入设置页：指标、顺序、配额展示、样式与展开方式
    await ui.press({ key: 'gear' })
    for (const key of ['m-capsule', 'm-rate', 'o-up-speed', 'o-down-context', 'q-compact', 'q-full', 's-auto', 's-warm', 's-alabaster', 'mode']) {
      expect(await ui.find({ key })).toBeTruthy()
    }
    expect(await ui.find({ key: 't-80' })).toBeFalsy()

    // 勾选「生成速率」后点亮，再取消
    expect((await ui.find({ key: 'm-rate' }))?.props?.dimColor).toBe(true)
    await ui.press({ key: 'm-rate' })
    expect((await ui.find({ key: 'm-rate' }))?.props?.dimColor).toBe(false)
    await ui.press({ key: 'm-rate' })

    // 「速率与性能」上移到第一位：此时它的上移按钮变暗
    await ui.press({ key: 'o-up-speed' })
    expect((await ui.find({ key: 'o-up-speed' }))?.props?.dimColor).toBe(true)
    await ui.press({ key: 'o-down-speed' })

    // 配额切到紧凑再切回
    await ui.press({ key: 'q-compact' })
    expect((await ui.find({ key: 'q-compact' }))?.props?.dimColor).toBe(false)
    await ui.press({ key: 'q-full' })

    // 取消一行里的所有指标时至少保留 1 项
    for (const id of ['capsule', 'percent', 'tokens', 'five_hour', 'seven_day']) {
      await ui.press({ key: `m-${id}` })
    }
    expect((await ui.find({ key: 'm-seven_day' }))?.props?.dimColor).toBe(false)
    for (const id of ['capsule', 'percent', 'tokens', 'five_hour']) {
      await ui.press({ key: `m-${id}` })
    }

    // 再点 ⚙ 回到主页
    await ui.press({ key: 'gear' })
    expect(await ui.find({ key: 't-80' })).toBeTruthy()
    await ui.unmount()
  }
})
