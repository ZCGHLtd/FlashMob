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

    // 分段控件：压缩阈值、样式，以及展开方式、轻量重开和两个图标按钮
    for (const key of ['t-0', 't-80', 't-90', 's-auto', 's-warm', 's-alabaster', 'mode', 'tube', 'pin', 'hide', 'compact-now']) {
      expect(await ui.find({ key })).toBeTruthy()
    }

    // 选中阈值 80：该项不再变暗
    expect((await ui.find({ key: 't-80' }))?.props?.dimColor).toBe(true)
    await ui.press({ key: 't-80' })
    expect((await ui.find({ key: 't-80' }))?.props?.dimColor).toBe(false)
    await ui.press({ key: 't-0' })

    // 试管开关：点一下变成关闭（变暗），再点恢复
    expect((await ui.find({ key: 'tube' }))?.props?.label).toBe('● 试管')
    await ui.press({ key: 'tube' })
    expect((await ui.find({ key: 'tube' }))?.props?.label).toBe('○ 试管')
    await ui.press({ key: 'tube' })
    await ui.unmount()
  }
})
