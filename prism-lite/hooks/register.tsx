import { atom, read, update } from 'claude-code'
import type { ContextCategoryId, EngineInterface, Register, RenderChildren, ThemeSetArgs } from 'claude-code'

import type { Vial, VialGroup, VialLimit } from '../types'
import { makeColors } from './make-colors.js'
import { bar, capsuleSvg, COLS, k, left, levelColor, OVERVIEW_H, overviewSvg, quotaSvg, STATS_H, statsSvg, TUBE_SIZE, tubeSvg } from './panel'
import type { Panel, Preset } from './panel'
import { checkKickoff, KICKOFF_INTERVAL_MS } from './kickoff'

/**
 * Prism Lite：参考 obsidian-prism 的四套主题（Obsidian Dark / Warm Charcoal /
 * Daylight Crystal / Warm Alabaster），在提示框上方放一个上下文容量瓶；
 * 鼠标悬停时展开面板（试管 + 上下文窗口 + 配额 + 自动压缩），移开后收起，
 * 也可以点 📌 固定，或切到点击展开。
 */

/** 不能绘制时收集的问题，启动时提示 */
const unpainted: string[] = []

/** 生成主题颜色，并记下会导致桌面端不绘制的问题 */
function colors(definition: Parameters<typeof makeColors>[0]): ThemeSetArgs {
  const { theme, problems } = makeColors(definition)
  unpainted.push(...problems.filter(line => line.startsWith("Desktop won't paint")).map(line => `${definition.label}: ${line}`))

  return { colors: theme }
}

const OBSIDIAN_DARK = {
  gray: {
    anchors: {
      'surface-0': '#09090b',
      'surface-1': '#0e0e11',
      'surface-2': '#141418',
      'surface-3': '#1a1a1f',
      'text-primary': '#ececf1',
      'text-secondary': '#b9b9c4',
      'text-muted': '#8e8e9a',
    },
  },
}
const CRYSTAL_LIGHT = {
  gray: {
    anchors: {
      'surface-0': '#e8eef6',
      'surface-1': '#eef3f9',
      'surface-2': '#f4f7fb',
      'text-primary': '#141a24',
      'text-secondary': '#384252',
      'text-muted': '#556173',
    },
  },
}
const COOL_ROLES = { accent: '#7c9cff', danger: '#e5484d', success: '#3fb67a', warning: '#e0a43a', pro: '#b18cff' }
const WARM_ROLES = { accent: '#d08a4a', danger: '#d9534f', success: '#6a9f4b', warning: '#d4a03a', pro: '#a77fc4' }

/** 面板配色 */
const OBSIDIAN_PANEL: Panel = { bg: '#0d0f15', cell: '#121621', border: '#252a37', text: '#e9ebf1', muted: '#8a91a2', selBg: '#14234a' }
const CRYSTAL_PANEL: Panel = { bg: '#f7f9fc', cell: '#eef2f8', border: '#d3dbe7', text: '#172033', muted: '#5b677b', selBg: '#dde8ff' }

const OBSIDIAN_TUBE = { bg: '#0b0e16', stroke: '#9aa7c2', shine: 0.18 }
const COOL_LIQUID: [string, string] = ['#7fc4ff', '#1f4fd1']
const COOL_GROUPS: [string, string, string] = ['#2f5fd0', '#5cc8f0', '#4f8dff']

const PRESETS: Record<string, Preset> = {
  auto: {
    name: '跟随系统',
    look: colors({ label: 'Prism Auto', roles: COOL_ROLES, light: CRYSTAL_LIGHT, dark: OBSIDIAN_DARK }),
    panel: OBSIDIAN_PANEL,
    light: CRYSTAL_PANEL,
    tube: OBSIDIAN_TUBE,
    liquid: COOL_LIQUID,
    groups: COOL_GROUPS,
    accent: '#5b8cff',
  },
  obsidian: {
    name: 'Obsidian',
    look: colors({ label: 'Prism Obsidian Dark', roles: COOL_ROLES, dark: OBSIDIAN_DARK, only: 'dark' }),
    panel: OBSIDIAN_PANEL,
    tube: OBSIDIAN_TUBE,
    liquid: COOL_LIQUID,
    groups: COOL_GROUPS,
    accent: '#5b8cff',
  },
  warm: {
    name: 'Warm Charcoal',
    look: colors({
      label: 'Prism Warm Charcoal',
      roles: WARM_ROLES,
      dark: {
        gray: {
          anchors: {
            'surface-0': '#10100f',
            'surface-1': '#141413',
            'surface-2': '#1a1a18',
            'surface-3': '#20201d',
            'text-primary': '#ede9e1',
            'text-secondary': '#c2bcb0',
            'text-muted': '#979084',
          },
        },
      },
      only: 'dark',
    }),
    panel: { bg: '#14120f', cell: '#1b1814', border: '#342f28', text: '#efe9df', muted: '#9d9486', selBg: '#3a2a18' },
    tube: { bg: '#14110d', stroke: '#b9a58a', shine: 0.16 },
    liquid: ['#ffd29a', '#c2661d'],
    groups: ['#b5652a', '#e8b46a', '#d98a3d'],
    accent: '#e0a466',
  },
  crystal: {
    name: 'Daylight Crystal',
    look: colors({ label: 'Prism Daylight Crystal', roles: COOL_ROLES, light: CRYSTAL_LIGHT, only: 'light' }),
    panel: CRYSTAL_PANEL,
    tube: { bg: '#dce5f1', stroke: '#7d8fae', shine: 0.7 },
    liquid: ['#8fd0ff', '#2a6fe0'],
    groups: ['#2a5bc8', '#3fb3e6', '#5a8ff5'],
    accent: '#3a63d6',
  },
  alabaster: {
    name: 'Warm Alabaster',
    look: colors({
      label: 'Prism Warm Alabaster',
      roles: WARM_ROLES,
      light: {
        gray: {
          anchors: {
            'surface-0': '#ebe6dc',
            'surface-1': '#f1ede5',
            'surface-2': '#f6f4ee',
            'text-primary': '#221e17',
            'text-secondary': '#4a4338',
            'text-muted': '#655d50',
          },
        },
      },
      only: 'light',
    }),
    panel: { bg: '#f9f7f2', cell: '#f1ede4', border: '#ddd4c4', text: '#2a241b', muted: '#6f6656', selBg: '#f3e3cc' },
    tube: { bg: '#e6dfd1', stroke: '#a8957a', shine: 0.65 },
    liquid: ['#f4c890', '#b0651f'],
    groups: ['#9a5a22', '#d9a35a', '#c47a34'],
    accent: '#a5662a',
  },
}

const STYLE_IDS = Object.keys(PRESETS)

/** 样式短名，用于分段控件 */
const SHORT_NAMES: Record<string, string> = { auto: '自动', obsidian: '黑曜', warm: '暖炭', crystal: '晨晶', alabaster: '米白' }

/** 取预设，未知 id 回退到 auto */
function preset(id: string): Preset {
  return PRESETS[id] ?? (PRESETS.auto as Preset)
}

// 字段变化时改 shape，丢弃旧版本存下的值
const vial = atom({ plugin: 'prism-lite', key: 'vial' } as const, null, { shape: 'vial-2' })
const isHidden = atom({ plugin: 'prism-lite', key: 'isHidden' } as const, false)
const isOpen = atom({ plugin: 'prism-lite', key: 'isOpen' } as const, false)
const autoCompact = atom({ plugin: 'prism-lite', key: 'autoCompact' } as const, 0)
const style = atom({ plugin: 'prism-lite', key: 'style' } as const, 'auto')
const mode = atom({ plugin: 'prism-lite', key: 'mode' } as const, 'hover')
const speed = atom({ plugin: 'prism-lite', key: 'speed' } as const, { rate: null, ttft: null, cacheRead: 0, cacheTotal: 0 })
const showTube = atom({ plugin: 'prism-lite', key: 'showTube' } as const, true)

/** 提示框上方一行可选的指标，按此顺序显示 */
const METRICS: Record<string, string> = {
  capsule: '容量条',
  percent: '上下文占比',
  tokens: 'Token 用量',
  five_hour: '5h 额度',
  seven_day: '每周额度',
  rate: '生成速率',
  ttft: '首字延迟',
  cache: '缓存命中',
}
const METRIC_IDS = Object.keys(METRICS)
const DEFAULT_METRICS = ['capsule', 'percent', 'tokens', 'five_hour', 'seven_day']

/** 卡片的三个区块 */
const SECTIONS: Record<string, string> = { context: '上下文用量', speed: '速率与性能', quota: '配额与额度' }
const DEFAULT_ORDER = ['context', 'speed', 'quota']

/** 配额展示方式 */
const QUOTA_MODES: Record<string, string> = { compact: '紧凑', full: '5h + 每周' }

const metrics = atom({ plugin: 'prism-lite', key: 'metrics' } as const, DEFAULT_METRICS)
const order = atom({ plugin: 'prism-lite', key: 'order' } as const, DEFAULT_ORDER)
const quotaMode = atom({ plugin: 'prism-lite', key: 'quotaMode' } as const, 'full')

/** 展开方式：悬停 / 点击 */
const MODES: Record<string, string> = { hover: '悬停', click: '点击' }

/** 自动压缩可选阈值，0 为关闭 */
const THRESHOLDS = [0, 75, 80, 85, 90]

/** 完整面板大约需要的行数（含边框与内边距），不足时用紧凑面板，避免提示框上方出现滚动条 */
const FULL_ROWS = 15


/** 上下文分类到分组（系统 / 工具 / 消息）的映射 */
const GROUP_OF: Partial<Record<ContextCategoryId, number>> = {
  system_prompt: 0,
  memory_files: 0,
  skills: 0,
  custom_agents: 0,
  mcp_instructions: 0,
  system_tools: 1,
  mcp_tools: 1,
  messages: 2,
}
const GROUP_NAMES = ['系统', '工具', '消息']

/** 读取当前用量写入容量瓶，附带本地估算的分类明细（不额外调用接口） */
async function refresh($: EngineInterface): Promise<void> {
  const { context, rateLimits, cost, promptCache } = await $.session.usage({ breakdown: 'summary' })
  const breakdown = context.breakdown
  const groups: VialGroup[] = GROUP_NAMES.map(name => ({ name, tokens: 0, color: '' }))

  for (const c of breakdown?.categories ?? []) {
    const index = c.id === undefined ? undefined : GROUP_OF[c.id]
    const group = index === undefined ? undefined : groups[index]

    if (c.kind === 'used' && group !== undefined) {
      group.tokens += c.tokens
    }
  }
  const api = breakdown?.apiUsage ?? null
  const totalIn = api === null ? 0 : api.input_tokens + api.cache_read_input_tokens + api.cache_creation_input_tokens
  const previous = await read($, vial)
  const next: Vial = {
    percent: context.percent ?? null,
    tokens: context.tokens ?? null,
    window: context.window,
    model: breakdown?.modelLabel ?? breakdown?.model ?? previous?.model ?? null,
    groups: breakdown === undefined ? (previous?.groups ?? []) : groups,
    cacheHit: totalIn > 0 && api !== null ? (api.cache_read_input_tokens / totalIn) * 100 : (previous?.cacheHit ?? null),
    isCacheWarm: promptCache?.isWarm ?? null,
    usd: cost?.usd ?? null,
    limits: rateLimits.map(l => ({ kind: l.kind, percentUsed: l.percentUsed, resetsAt: l.resetsAt ?? null })),
  }
  await update($, vial, () => next)
}

/** 应用样式：设主题并记住选择（跨会话） */
async function applyStyle($: EngineInterface, id: string): Promise<void> {
  const chosen = STYLE_IDS.includes(id) ? id : 'auto'
  await update($, style, () => chosen)
  await $.store.set('style', chosen)
  const set = await $.theme.set(preset(chosen).look)

  if (!set.isDrawn) {
    $.ui.log(`prism-lite theme not drawn: ${set.reason}`)
  }
}

/** 切换展开方式并记住（跨会话） */
async function applyMode($: EngineInterface, id: string): Promise<void> {
  const chosen = id === 'click' ? 'click' : 'hover'
  await update($, mode, () => chosen)
  await update($, isOpen, () => false)
  await $.store.set('mode', chosen)
}

/** 开关面板里的试管列并记住（跨会话） */
async function applyTube($: EngineInterface, isOn: boolean): Promise<void> {
  await update($, showTube, () => isOn)
  await $.store.set('tube', isOn ? 'on' : 'off')
}

/** 设置一行显示的指标并记住；全部取消时保持原样（至少留 1 项） */
async function applyMetrics($: EngineInterface, ids: string[]): Promise<void> {
  const chosen = METRIC_IDS.filter(id => ids.includes(id))

  if (chosen.length === 0) {
    return
  }
  await update($, metrics, () => chosen)
  await $.store.set('metrics', chosen.join(','))
}

/** 设置卡片区块顺序并记住 */
async function applyOrder($: EngineInterface, ids: string[]): Promise<void> {
  await update($, order, () => ids)
  await $.store.set('order', ids.join(','))
}

/** 设置配额展示方式并记住 */
async function applyQuotaMode($: EngineInterface, id: string): Promise<void> {
  const chosen = id === 'compact' ? 'compact' : 'full'
  await update($, quotaMode, () => chosen)
  await $.store.set('quota', chosen)
}

/** 把存下的逗号串还原成合法 id 列表，不是字符串时返回空列表 */
function parseList(saved: unknown, valid: string[]): string[] {
  return typeof saved === 'string' ? saved.split(',').filter(id => valid.includes(id)) : []
}

/** ⚙ 设置窗格的 id */
const SETTINGS_PANE = 'prism-settings'

/** 打开设置窗格；界面放不下窗格时提示 */
async function openSettings($: EngineInterface): Promise<void> {
  const opened = await $.ui.open({ id: SETTINGS_PANE, title: 'Prism 设置' })

  if (!opened.isPlaced) {
    $.ui.toast('当前界面放不下设置窗格')
  }
}

/** 阈值文字：0 为「关闭」 */
function thresholdLabel(t: number): string {
  return t === 0 ? '关闭' : `${t}%`
}

/** 下一个阈值：关闭 → 75% → … → 90% → 关闭 */
function nextThreshold(t: number): number {
  return THRESHOLDS[(THRESHOLDS.indexOf(t) + 1) % THRESHOLDS.length] ?? 0
}

/** 配额短写：5h 39% / 周 19% */
function limitText(l: VialLimit): string {
  return `${l.kind === 'five_hour' ? '5h' : l.kind === 'seven_day' ? '周' : l.kind} ${Math.round(l.percentUsed)}%`
}

/** 卡片与设置窗格共用的控件：等宽分段控件与圆角小按钮 */
function controlsOf({ Box, Button }: ReturnType<EngineInterface['ui']['resolve']>, p: Preset, panel: Partial<Panel>) {
  /** 等宽分段控件：每项一个圆角格，选中格用强调色描边 */
  const segmented = <T extends string | number>(
    prefix: string,
    items: readonly T[],
    selected: T,
    label: (item: T) => string,
    onPick: (item: T) => unknown,
  ) => (
    <Box flexDirection="row" gap="xs">
      {items.map(item => (
        <Box
          flexGrow={1}
          justifyContent="center"
          alignItems="center"
          borderStyle="round"
          borderColor={item === selected ? p.accent : panel.border}
          backgroundColor={item === selected ? panel.selBg : panel.cell}
        >
          <Button key={`${prefix}-${String(item)}`} plain dimColor={item !== selected} label={label(item)} onPress={() => onPick(item)} />
        </Box>
      ))}
    </Box>
  )

  /** 圆角小按钮：选中时强调色描边，未选中时文字变暗 */
  const chip = (key: string, label: string, isOn: boolean, onPress: () => unknown) => (
    <Box borderStyle="round" borderColor={isOn ? p.accent : panel.border} backgroundColor={isOn ? panel.selBg : panel.cell} paddingX="xs">
      <Button key={key} plain dimColor={!isOn} label={label} onPress={onPress} />
    </Box>
  )

  return { segmented, chip }
}

export const register: Register = on => {
  let isCompacting = false

  on('session.start', async ($, e, next) => {
    for (const line of unpainted) {
      $.ui.toast(line)
    }
    const saved = await $.store.get('style')
    const savedMode = await $.store.get('mode')
    await update($, mode, () => (savedMode === 'click' ? 'click' : 'hover'))
    const savedTube = await $.store.get('tube')
    await update($, showTube, () => savedTube !== 'off')
    const savedMetrics = parseList(await $.store.get('metrics'), METRIC_IDS)
    await update($, metrics, () => (savedMetrics.length > 0 ? savedMetrics : DEFAULT_METRICS))
    // 顺序必须恰好包含三个区块，否则用默认顺序
    const savedOrder = parseList(await $.store.get('order'), DEFAULT_ORDER)
    await update($, order, () => (new Set(savedOrder).size === DEFAULT_ORDER.length ? savedOrder : DEFAULT_ORDER))
    const savedQuota = await $.store.get('quota')
    await update($, quotaMode, () => (savedQuota === 'compact' ? 'compact' : 'full'))
    await applyStyle($, typeof saved === 'string' ? saved : 'auto')
    await $.command.register({
      name: 'prism',
      description: '切换 Prism 样式：auto / obsidian / warm / crystal / alabaster；hover / click 切换展开方式；tube 开关试管；settings 打开设置；show 重新显示',
    })
    await refresh($)

    // 5h 窗口重置后自动发测试请求开启新窗口计时（跨会话只触发一次）
    const fiveHour = (await read($, vial))?.limits.find(l => l.kind === 'five_hour')
    $.ui.toast(`Prism 重置守护已启用 · 5h 窗口剩余 ${fiveHour === undefined ? '未知' : left(fiveHour.resetsAt, await $.clock.now())}`)
    $.clock.every(KICKOFF_INTERVAL_MS, () => {
      void checkKickoff($)
        .then(isSent => (isSent ? refresh($) : undefined))
        .catch(error => $.ui.log(`prism-lite kickoff error: ${String(error)}`))
    })

    return next(e)
  })

  on('command.run', { command: 'prism' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()

    if (arg === 'show' || arg === '') {
      await update($, isHidden, () => false)
      const current = await read($, style)

      return { text: `容量瓶已显示。当前样式：${preset(current).name}。可选：${STYLE_IDS.join(' / ')}` }
    }
    if (arg === 'settings') {
      await openSettings($)

      return { text: '已打开 Prism 设置' }
    }
    if (arg === 'tube') {
      const isOn = !(await read($, showTube))
      await applyTube($, isOn)

      return { text: `面板试管：${isOn ? '显示' : '隐藏'}` }
    }
    if (arg === 'hover' || arg === 'click') {
      await applyMode($, arg)

      return { text: `展开方式：${MODES[arg]}` }
    }
    if (!STYLE_IDS.includes(arg)) {
      return { text: `未知样式「${arg}」。可选：${STYLE_IDS.join(' / ')}，hover / click，或 show` }
    }
    await applyStyle($, arg)

    return { text: `已切换到 ${preset(arg).name}` }
  })

  // 出字速度：主对话每次模型请求，记录首字延迟、输出速率与缓存读取
  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined) {
      return yield* next(e)
    }
    const startedAt = await $.clock.now()
    let firstAt = 0
    const stream = next(e)

    for (;;) {
      const item = await stream.next()

      if (item.done === true) {
        const result = item.value
        const usage = result.usage

        if (usage !== null) {
          const endedAt = await $.clock.now()
          const seconds = firstAt > 0 ? (endedAt - firstAt) / 1000 : 0
          const input = usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens
          await update($, speed, s => ({
            // 生成不足 0.2 秒时速率不可信，保留上一次的值
            rate: seconds >= 0.2 && usage.output_tokens > 0 ? usage.output_tokens / seconds : s.rate,
            ttft: firstAt > 0 ? (firstAt - startedAt) / 1000 : s.ttft,
            cacheRead: s.cacheRead + usage.cache_read_input_tokens,
            cacheTotal: s.cacheTotal + input,
          }))
        }

        return result
      }
      const chunk = item.value

      if (firstAt === 0 && (chunk.kind === 'text' || chunk.kind === 'thinking')) {
        firstAt = await $.clock.now()
      }
      yield chunk
    }
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    const threshold = await read($, autoCompact)
    const v = await read($, vial)

    if (threshold > 0 && !isCompacting && v !== null && (v.percent ?? 0) >= threshold) {
      isCompacting = true
      $.ui.toast(`上下文已达 ${Math.round(v.percent ?? 0)}%，自动压缩中…`)
      void $.session
        .compact()
        .then(() => refresh($))
        .catch(error => $.ui.log(`prism-lite compact failed: ${String(error)}`))
        .finally(() => {
          isCompacting = false
        })
    }

    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const v = await read($, vial)

    if (e.props.hasSurvey || v === null || v.percent === null || (await read($, isHidden))) {
      return next(e)
    }

    const els = $.ui.resolve(e)
    const { Box, Button, Text } = els
    // 终端没有 Svg：画面部分改用文字
    const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
    const pinned = await read($, isOpen)
    const isClick = (await read($, mode)) === 'click'
    const styleId = await read($, style)
    const p = preset(styleId)
    // auto 预设跟随 App 明暗，不给面板设固定底色
    const panel: Partial<Panel> = styleId === 'auto' ? {} : p.panel
    const now = await $.clock.now()
    const threshold = await read($, autoCompact)
    const s = await read($, speed)
    const tubeOn = await read($, showTube)
    const shown = await read($, metrics)
    const sectionOrder = await read($, order)
    const isQuotaCompact = (await read($, quotaMode)) === 'compact'
    const percent = v.percent
    const pct = Math.round(percent)
    const color = levelColor(percent)
    const used = v.tokens ?? Math.round((v.window * percent) / 100)
    const short = v.limits.map(limitText).join(' · ')

    // 终端行数不够时用紧凑卡片（不画统计格）；桌面端报的行数是固定小值（实测 maxRows=12），不按它降级
    const budget = Math.max(0, e.props.scroll.bodyRows - 2)
    const isCompact = e.surface === 'terminal' && budget < FULL_ROWS
    const hasTube = Svg !== null && tubeOn

    // 提示框上方常驻的一行：按设置里勾选的指标依次排开
    const metricNode = (id: string) => {
      const limit = v.limits.find(l => l.kind === id)

      switch (id) {
        case 'capsule':
          return Svg !== null ? (
            <Svg source={capsuleSvg(p, percent)} alt={`上下文 ${pct}%`} width={72} height={12} />
          ) : (
            <Text color={color}>{bar(percent)}</Text>
          )
        case 'percent':
          return (
            <Text weight="semibold" color={color} tabular wrap="truncate">
              {pct}%
            </Text>
          )
        case 'tokens':
          return (
            <Text dimColor tabular wrap="truncate">
              {k(used)}/{k(v.window)}
            </Text>
          )
        case 'five_hour':
        case 'seven_day':
          return limit === undefined ? null : (
            <Text dimColor tabular wrap="truncate">
              {limitText(limit)}
            </Text>
          )
        case 'rate':
          return s.rate === null ? null : (
            <Text dimColor tabular wrap="truncate">
              {s.rate.toFixed(1)} tok/s
            </Text>
          )
        case 'ttft':
          return s.ttft === null ? null : (
            <Text dimColor tabular wrap="truncate">
              首字 {s.ttft.toFixed(2)}s
            </Text>
          )
        case 'cache':
          return v.cacheHit === null ? null : (
            <Text dimColor tabular wrap="truncate">
              缓存 {Math.round(v.cacheHit)}%
            </Text>
          )
        default:
          return null
      }
    }
    const row = (
      <Box flexDirection="row" alignItems="center" gap="sm" paddingX="sm">
        <Text color={p.accent}>◆</Text>
        {METRIC_IDS.filter(id => shown.includes(id))
          .map(metricNode)
          .filter(node => node !== null)}
        <Box flexGrow={1} />
        <Button
          key="pin"
          plain
          dimColor={!pinned}
          label={isClick ? (pinned ? '收起 ▴' : '详情 ▾') : pinned ? '📌 已固定' : '📌'}
          onPress={() => update($, isOpen, o => !o)}
        />
        <Button key="hide" plain dimColor label="✕" onPress={() => update($, isHidden, () => true)} />
      </Box>
    )

    /** 按 id 画一个区块，宽度随所在的列 */
    const block = (id: string | undefined, w: number): RenderChildren => {
      switch (id) {
        case 'context':
          return Svg !== null ? (
            <Svg
              source={overviewSvg(p, v, w)}
              alt={`上下文 ${pct}%，${k(used)} / ${k(v.window)}${v.model === null ? '' : `，${v.model}`}`}
              width={w}
              height={OVERVIEW_H}
            />
          ) : (
            <Box flexDirection="column">
              <Text weight="semibold">上下文窗口</Text>
              <Text color={color}>
                {bar(percent)} {pct}% · {k(used)}/{k(v.window)}
              </Text>
              {v.model !== null && <Text dimColor>● {v.model}</Text>}
              <Text dimColor>{v.groups.map(g => `${g.name} ${k(g.tokens)}`).join(' · ')}</Text>
            </Box>
          )
        case 'speed':
          if (isCompact) {
            return null
          }
          return Svg !== null ? (
            <Svg
              source={statsSvg(p, v, s, w)}
              alt={`速率 ${s.rate === null ? '未知' : `${s.rate.toFixed(1)} tok/s`}，首字 ${s.ttft === null ? '未知' : `${s.ttft.toFixed(2)}s`}`}
              width={w}
              height={STATS_H}
            />
          ) : (
            <Text dimColor>
              速率 {s.rate === null ? '—' : s.rate.toFixed(1)} · 首字 {s.ttft === null ? '—' : `${s.ttft.toFixed(2)}s`} · 缓存{' '}
              {v.cacheHit === null ? '—' : `${Math.round(v.cacheHit)}%`}
            </Text>
          )
        case 'quota': {
          if (Svg === null) {
            return (
              <Box flexDirection="column">
                {v.limits.map(l => (
                  <Text dimColor>
                    {limitText(l)} {left(l.resetsAt, now)}
                  </Text>
                ))}
                <Text dimColor>⏱ 重置守护运行中</Text>
              </Box>
            )
          }
          // 重置守护提示：5h 窗口到期后由 kickoff 自动发测试请求开启新窗口
          const fiveHour = v.limits.find(l => l.kind === 'five_hour')
          const guard = `⏱ 重置守护 · ${fiveHour === undefined ? '5h 窗口未知' : `${left(fiveHour.resetsAt, now)} 后自动开新窗口`}`
          const quota = quotaSvg(p, v.limits, now, isQuotaCompact, w, guard)

          return <Svg source={quota.source} alt={`配额：${short === '' ? '暂无读数' : short}`} width={w} height={quota.height} />
        }
        default:
          return null
      }
    }

    // 右列顶部：⚙ 打开设置窗格，试管 / 长条切换
    const header = (
      <Box flexDirection="row" alignItems="center">
        <Box flexGrow={1} />
        <Button key="gear" plain dimColor label="⚙ 设置" onPress={() => openSettings($)} />
        {Svg !== null && <Button key="tube" plain label={tubeOn ? '● 实体试管' : '● 极简长条'} onPress={() => applyTube($, !tubeOn)} />}
      </Box>
    )

    // 自动压缩一行：桌面端的按钮是原生按钮、自带内边距，五个阈值格排不进 240px 的右列，
    // 所以卡片里只放一个循环切换的阈值按钮，完整的五格选择放在设置窗格里
    const compactBlock = (
      <Box flexDirection="row" alignItems="center" gap="xs">
        <Text weight="semibold">自动压缩</Text>
        <Box flexGrow={1} />
        <Button key="threshold" plain dimColor={threshold === 0} label={`${thresholdLabel(threshold)} ⇄`} onPress={() => update($, autoCompact, nextThreshold)} />
        <Button
          key="compact-now"
          plain
          label="轻量重开"
          onPress={async () => {
            $.ui.toast('正在压缩上下文…')
            await $.session.compact()
            await refresh($)
          }}
        />
      </Box>
    )

    // 横排：试管列 | 左列（前两个区块）| 右列（⚙ 与试管切换、第三个区块、自动压缩）。
    // 列不设 width（Box 宽度按字符格计），由画面的像素宽度撑开；不换行，
    // 换行会把右列挤到卡片下方，而提示框上方只有约 260px 高，挤下去就看不到了
    const [first, second, third] = sectionOrder

    return (
      <Box key="prism" flexDirection="column">
        <Box
          display={pinned ? 'flex' : 'none'}
          hover={pinned || isClick ? undefined : { display: 'flex' }}
          overflow="hidden"
          flexDirection="row"
          flexWrap="nowrap"
          alignItems="flex-start"
          gap="sm"
          padding="sm"
          marginBottom="xs"
          borderStyle="round"
          borderColor={panel.border}
          backgroundColor={panel.bg}
        >
          {hasTube && <Svg source={tubeSvg(p, v, s)} alt={`试管：上下文 ${pct}%`} width={TUBE_SIZE.w} height={TUBE_SIZE.h} />}
          <Box flexDirection="column" gap="sm" flexShrink={0}>
            {block(first, COLS.left)}
            {block(second, COLS.left)}
          </Box>
          <Box flexDirection="column" gap="xs" flexShrink={0}>
            {header}
            {block(third, COLS.right)}
            {compactBlock}
          </Box>
        </Box>
        {row}
      </Box>
    )
  })

  // ⚙ 设置窗格：一行指标、区块顺序、配额展示、样式与展开方式
  on('ui.render', { component: 'Pane', requestId: SETTINGS_PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Button, Text } = els
    const styleId = await read($, style)
    const p = preset(styleId)
    const panel: Partial<Panel> = styleId === 'auto' ? {} : p.panel
    const { segmented, chip } = controlsOf(els, p, panel)
    const shown = await read($, metrics)
    const sectionOrder = await read($, order)
    const isQuotaCompact = (await read($, quotaMode)) === 'compact'
    const isClick = (await read($, mode)) === 'click'
    const tubeOn = await read($, showTube)
    const threshold = await read($, autoCompact)
    const last = sectionOrder.length - 1
    const move = (from: number, to: number) => {
      if (to < 0 || to > last) {
        return
      }
      const ids = [...sectionOrder]
      const [id] = ids.splice(from, 1)
      ids.splice(to, 0, id as string)

      return applyOrder($, ids)
    }

    return (
      <Box flexDirection="column" gap="sm" padding="sm">
        <Text weight="semibold">底栏显示指标</Text>
        <Text dimColor>勾选提示框上方一行显示的指标（至少 1 项）</Text>
        <Box flexDirection="row" flexWrap="wrap" gap="xs">
          {METRIC_IDS.map(id =>
            chip(`m-${id}`, METRICS[id] ?? id, shown.includes(id), () =>
              applyMetrics($, shown.includes(id) ? shown.filter(x => x !== id) : [...shown, id]),
            ),
          )}
        </Box>
        <Text weight="semibold">卡片显示顺序</Text>
        <Text dimColor>前两个区块在左列，第三个在右列</Text>
        {sectionOrder.map((id, i) => (
          <Box flexDirection="row" alignItems="center" gap="sm" borderStyle="round" borderColor={panel.border} backgroundColor={panel.cell} paddingX="sm">
            <Text dimColor tabular>
              {i + 1}
            </Text>
            <Text>{SECTIONS[id] ?? id}</Text>
            <Box flexGrow={1} />
            <Button key={`o-up-${id}`} plain dimColor={i === 0} label="↑" onPress={() => move(i, i - 1)} />
            <Button key={`o-down-${id}`} plain dimColor={i === last} label="↓" onPress={() => move(i, i + 1)} />
          </Box>
        ))}
        <Text weight="semibold">自动压缩阈值</Text>
        <Text dimColor>每轮结束时上下文达到阈值就自动压缩</Text>
        {segmented('t', THRESHOLDS, threshold, thresholdLabel, t => update($, autoCompact, () => t))}
        <Text weight="semibold">配额展示</Text>
        {segmented('q', ['compact', 'full'], isQuotaCompact ? 'compact' : 'full', id => QUOTA_MODES[id] ?? id, id => applyQuotaMode($, id))}
        <Text weight="semibold">试管</Text>
        {segmented('tube', ['on', 'off'], tubeOn ? 'on' : 'off', id => (id === 'on' ? '实体试管' : '极简长条'), id => applyTube($, id === 'on'))}
        <Text weight="semibold">展开方式</Text>
        {segmented('mode', ['hover', 'click'], isClick ? 'click' : 'hover', id => MODES[id] ?? id, id => applyMode($, id))}
        <Text weight="semibold">样式</Text>
        {segmented('s', STYLE_IDS, styleId, id => SHORT_NAMES[id] ?? id, id => applyStyle($, id))}
      </Box>
    )
  })
}
