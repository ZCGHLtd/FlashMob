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

/** 设置窗格的挂载参数 */
const SETTINGS = {
  plugin: 'prism-lite',
  component: 'Pane',
  requestId: 'prism-settings',
  props: {
    title: 'Prism 设置',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

test('容量瓶一行、详情卡与设置窗格都能画出，并且能切换', async ($, on) => {
  let opened = ''
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'prism-theme' } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: { isSet: true, version: 1 } }))
  on('command.register', () => ({ value: { command: 'prism' } }))
  on('session.usage', () => ({ value: USAGE }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: Date.parse('2098-12-31T20:00:00Z') }))
  on('ui.open', (_, e) => {
    opened = e.id
    return { value: { isPlaced: true } }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })

    // 一行里的百分比与短写的 token 数
    expect((await ui.find({ type: 'Text', text: /^19%$/ }))?.text).toBe('19%')
    expect((await ui.find({ type: 'Text', text: /191k\/1M/ }))?.text).toContain('191k/1M')

    // 卡片：循环切换的阈值按钮、轻量重开、⚙ 与两个图标按钮；五格阈值与设置项不在卡片里
    for (const key of ['threshold', 'compact-now', 'gear', 'pin', 'hide']) {
      expect(await ui.find({ key })).toBeTruthy()
    }
    for (const key of ['t-80', 's-warm']) {
      expect(await ui.find({ key })).toBeFalsy()
    }
    // 试管 / 长条切换只在能画 Svg 的界面出现
    expect(Boolean(await ui.find({ key: 'tube' }))).toBe(surface === 'desktop')

    // 阈值按钮循环：关闭 → 75% → 80% → 85% → 90% → 关闭
    expect((await ui.find({ key: 'threshold' }))?.props?.label).toBe('关闭 ⇄')
    for (const label of ['75% ⇄', '80% ⇄', '85% ⇄', '90% ⇄', '关闭 ⇄']) {
      await ui.press({ key: 'threshold' })
      expect((await ui.find({ key: 'threshold' }))?.props?.label).toBe(label)
    }

    if (surface === 'desktop') {
      expect((await ui.find({ key: 'tube' }))?.props?.label).toBe('● 实体试管')
      await ui.press({ key: 'tube' })
      expect((await ui.find({ key: 'tube' }))?.props?.label).toBe('● 极简长条')
      await ui.press({ key: 'tube' })
      // 横排三列：试管 + 两列区块里的概览、统计格、配额
      expect(await ui.findAll({ type: 'Svg' })).toHaveLength(5)
    }

    // ⚙ 打开设置窗格
    opened = ''
    await ui.press({ key: 'gear' })
    expect(opened).toBe('prism-settings')
    await ui.unmount()
  }

  for (const surface of ['terminal', 'desktop'] as const) {
    const pane = await $.ui.mount({ ...SETTINGS, surface })

    for (const key of ['t-0', 't-80', 't-90', 'm-capsule', 'm-rate', 'o-up-speed', 'o-down-context', 'q-compact', 'q-full', 'tube-on', 'tube-off', 'mode-hover', 'mode-click', 's-auto', 's-warm', 's-alabaster']) {
      expect(await pane.find({ key })).toBeTruthy()
    }

    // 选中阈值 80：该项不再变暗
    expect((await pane.find({ key: 't-80' }))?.props?.dimColor).toBe(true)
    await pane.press({ key: 't-80' })
    expect((await pane.find({ key: 't-80' }))?.props?.dimColor).toBe(false)
    await pane.press({ key: 't-0' })

    // 勾选「生成速率」后点亮，再取消
    expect((await pane.find({ key: 'm-rate' }))?.props?.dimColor).toBe(true)
    await pane.press({ key: 'm-rate' })
    expect((await pane.find({ key: 'm-rate' }))?.props?.dimColor).toBe(false)
    await pane.press({ key: 'm-rate' })

    // 「速率与性能」上移到第一位：此时它的上移按钮变暗
    await pane.press({ key: 'o-up-speed' })
    expect((await pane.find({ key: 'o-up-speed' }))?.props?.dimColor).toBe(true)
    await pane.press({ key: 'o-down-speed' })

    // 配额切到紧凑再切回
    await pane.press({ key: 'q-compact' })
    expect((await pane.find({ key: 'q-compact' }))?.props?.dimColor).toBe(false)
    await pane.press({ key: 'q-full' })

    // 取消一行里的所有指标时至少保留 1 项
    for (const id of ['capsule', 'percent', 'tokens', 'five_hour', 'seven_day']) {
      await pane.press({ key: `m-${id}` })
    }
    expect((await pane.find({ key: 'm-seven_day' }))?.props?.dimColor).toBe(false)
    for (const id of ['capsule', 'percent', 'tokens', 'five_hour']) {
      await pane.press({ key: `m-${id}` })
    }
    await pane.unmount()
  }
})
