import { atom, read, update } from 'claude-code'
import type { ContextCategoryId, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Vial, VialGroup } from '../types'
import { makeColors } from './make-colors.js'
import { bar, capsuleSvg, CONTEXT_SIZE, contextSvg, k, left, levelColor, QUOTA_W, quotaSvg } from './panel'
import type { Panel, Preset } from './panel'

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

/** 展开方式：悬停 / 点击 */
const MODES: Record<string, string> = { hover: '悬停', click: '点击' }

/** 自动压缩可选阈值，0 为关闭 */
const THRESHOLDS = [0, 75, 80, 85, 90]

/** 完整面板大约需要的行数（含边框与内边距），不足时用紧凑面板，避免提示框上方出现滚动条 */
const FULL_ROWS = 15

/** 桌面端一列大约的像素宽度，用来判断放不放得下试管列 */
const COL_PX = 8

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
    await applyStyle($, typeof saved === 'string' ? saved : 'auto')
    await $.command.register({
      name: 'prism',
      description: '切换 Prism 样式：auto / obsidian / warm / crystal / alabaster；hover / click 切换展开方式；tube 开关试管；show 重新显示',
    })
    await refresh($)

    return next(e)
  })

  on('command.run', { command: 'prism' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()

    if (arg === 'show' || arg === '') {
      await update($, isHidden, () => false)
      const current = await read($, style)

      return { text: `容量瓶已显示。当前样式：${preset(current).name}。可选：${STYLE_IDS.join(' / ')}` }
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

    const { Box, Button, Text } = $.ui.resolve(e)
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
    const percent = v.percent
    const pct = Math.round(percent)
    const color = levelColor(percent)
    const used = v.tokens ?? Math.round((v.window * percent) / 100)
    const short = v.limits
      .map(l => `${l.kind === 'five_hour' ? '5h' : l.kind === 'seven_day' ? '7d' : l.kind} ${Math.round(l.percentUsed)}%`)
      .join(' · ')

    // 面板尺寸：行数不够用紧凑面板；宽度不够去掉试管列，再不够就上下排
    const budget = Math.max(0, e.props.scroll.bodyRows - 2)
    const isCompact = budget < FULL_ROWS
    const px = e.props.bodyColumns * COL_PX
    const tubeOn = await read($, showTube)
    const hasTube = tubeOn && !isCompact && px >= CONTEXT_SIZE.full.w + QUOTA_W + 64
    const s = await read($, speed)
    const isStacked = px < CONTEXT_SIZE.slim.w + QUOTA_W + 64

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

    // 提示框上方常驻的一行
    const row = (
      <Box flexDirection="row" alignItems="center" gap="sm" paddingX="sm">
        <Text color={p.accent}>◆</Text>
        {Svg !== null ? (
          <Svg source={capsuleSvg(p, percent)} alt={`上下文 ${pct}%`} width={72} height={12} />
        ) : (
          <Text color={color}>{bar(percent)}</Text>
        )}
        <Text weight="semibold" color={color} tabular wrap="truncate">
          {pct}%
        </Text>
        <Text dimColor tabular wrap="truncate">
          {k(used)}/{k(v.window)}
        </Text>
        {short !== '' && (
          <Text dimColor tabular wrap="truncate">
            {short}
          </Text>
        )}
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

    // 左半：上下文画面（试管 + 窗口概览 + 统计格）
    const ctxSize = hasTube ? CONTEXT_SIZE.full : isCompact ? CONTEXT_SIZE.compact : CONTEXT_SIZE.slim
    const contextPart =
      Svg !== null ? (
        <Svg
          source={contextSvg(p, v, s, { hasTube, hasStats: !isCompact })}
          alt={`上下文窗口 ${pct}%，${k(used)} / ${k(v.window)}${v.model === null ? '' : `，${v.model}`}`}
          width={ctxSize.w}
          height={ctxSize.h}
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

    // 右半：配额画面 + 自动压缩 + 样式
    const quota = quotaSvg(p, v.limits, now)
    const controlPart = (
      <Box flexDirection="column" gap="sm" width={Svg !== null ? QUOTA_W : undefined}>
        {Svg !== null ? (
          <Svg source={quota.source} alt={`配额：${short === '' ? '暂无读数' : short}`} width={QUOTA_W} height={quota.height} />
        ) : (
          v.limits.map(l => (
            <Text dimColor>
              {l.kind} {Math.round(l.percentUsed)}% {left(l.resetsAt, now)}
            </Text>
          ))
        )}
        <Box flexDirection="row" alignItems="center">
          <Text weight="semibold">自动压缩</Text>
          <Box flexGrow={1} />
          <Box borderStyle="round" borderColor={panel.border} backgroundColor={panel.cell} paddingX="xs">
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
        </Box>
        {segmented('t', THRESHOLDS, threshold, t => (t === 0 ? '关闭' : `${t}%`), t => update($, autoCompact, () => t))}
        {!isCompact && (
          <Box flexDirection="row" alignItems="center">
            <Text weight="semibold">样式</Text>
            <Box flexGrow={1} />
            <Button key="tube" plain dimColor={!tubeOn} label={tubeOn ? '● 试管' : '○ 试管'} onPress={() => applyTube($, !tubeOn)} />
            <Button
              key="mode"
              plain
              dimColor
              label={`${MODES[isClick ? 'click' : 'hover']}展开 ⇄`}
              onPress={() => applyMode($, isClick ? 'hover' : 'click')}
            />
          </Box>
        )}
        {!isCompact && segmented('s', STYLE_IDS, styleId, id => SHORT_NAMES[id] ?? id, id => applyStyle($, id))}
      </Box>
    )

    return (
      <Box key="prism" flexDirection="column">
        <Box
          display={pinned ? 'flex' : 'none'}
          hover={pinned || isClick ? undefined : { display: 'flex' }}
          overflow="hidden"
          flexDirection={isStacked ? 'column' : 'row'}
          gap="lg"
          padding="md"
          marginBottom="xs"
          borderStyle="round"
          borderColor={panel.border}
          backgroundColor={panel.bg}
        >
          {contextPart}
          {controlPart}
        </Box>
        {row}
      </Box>
    )
  })
}
