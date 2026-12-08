import type { ThemeSetArgs } from 'claude-code'

import type { Speed, Vial, VialLimit } from '../types'

/**
 * Prism Lite 面板绘制：容量瓶的 SVG 画面（试管、上下文窗口、配额），
 * 与 register.tsx 的交互控件分开，均为纯函数。
 */

/** 面板配色：底色、格子、描边、正文、次要文字、选中格底色 */
export type Panel = { bg: string; cell: string; border: string; text: string; muted: string; selBg: string }

/** 一套样式预设：桌面主题 + 面板与试管的配色 */
export type Preset = {
  name: string
  look: ThemeSetArgs
  /** 面板配色；auto 预设另带浅色模式配色，并且不给卡片设底色 */
  panel: Panel
  light?: Panel
  /** 试管：管底色、玻璃描边、高光不透明度 */
  tube: { bg: string; stroke: string; shine: number }
  /** 正常水位时的液体渐变（浅 → 深） */
  liquid: [string, string]
  /** 系统 / 工具 / 消息 三色 */
  groups: [string, string, string]
  /** 强调色：模型名、配额条、选中格描边 */
  accent: string
}

/** 绿 / 琥珀 / 红 三档水位色 */
const LEVEL = { ok: '#3fb67a', warn: '#e0a43a', bad: '#e5484d' }

/** 按占用率返回水位色 */
export function levelHex(percent: number): string {
  return percent >= 85 ? LEVEL.bad : percent >= 60 ? LEVEL.warn : LEVEL.ok
}

/** 按占用率返回 Text 的主题色名 */
export function levelColor(percent: number): string {
  return percent >= 85 ? 'error' : percent >= 60 ? 'warning' : 'success'
}

/** token 数格式化为 286.7k / 1M */
export function k(tokens: number): string {
  if (tokens >= 1000000) {
    return `${Number((tokens / 1000000).toFixed(1))}M`
  }
  return tokens >= 1000 ? `${(tokens / 1000).toFixed(tokens >= 100000 ? 0 : 1)}k` : String(tokens)
}

/** 距重置的剩余时间，如 4h5m、5d20h、35m、<1m */
export function left(resetsAt: string | null, now: number): string {
  const at = resetsAt === null ? NaN : Date.parse(resetsAt)

  if (Number.isNaN(at) || at <= now) {
    return ''
  }
  const minutes = Math.floor((at - now) / 60000)

  if (minutes < 1) {
    return '<1m'
  }
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60

  return d > 0 ? `${d}d${h}h` : h > 0 ? `${h}h${m}m` : `${m}m`
}

/** 把百分比画成 10 格的瓶身（终端用） */
export function bar(percent: number): string {
  const filled = Math.max(0, Math.min(10, Math.round(percent / 10)))
  return '▰'.repeat(filled) + '▱'.repeat(10 - filled)
}

/** 转义 SVG 文本 */
function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 按占用率选液体颜色：预设色 / 琥珀 / 红 */
function liquid(p: Preset, percent: number): [string, string] {
  if (percent >= 85) {
    return ['#ff8a8a', '#b3262d']
  }
  if (percent >= 60) {
    return ['#ffd27a', '#c27a12']
  }
  return p.liquid
}

/** 面板文字与线条的样式表；auto 预设在浅色模式下换一套 */
function css(p: Preset): string {
  const rules = (c: Panel) =>
    `.t{fill:${c.text}}.m{fill:${c.muted}}.c{fill:${c.cell}}.s{stroke:${c.border}}.k{fill:${c.border}}`
  const light = p.light === undefined ? '' : `@media (prefers-color-scheme: light){${rules(p.light)}}`

  return `text{font-family:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif}.n{font-family:ui-monospace,Consolas,monospace}${rules(p.panel)}${light}`
}

/** 竖向玻璃试管，放在 (x, top) 起、宽 40 的位置 */
function tubeMarkup(p: Preset, percent: number, window: number, x: number, top: number, bottom: number): string {
  const span = bottom - top - 6
  const level = bottom - (span * Math.max(0, Math.min(100, percent))) / 100
  const [light, deep] = liquid(p, percent)
  const cx = x + 20
  const rise = Math.max(16, bottom - level - 4)
  const ticks = [0.25, 0.5, 0.75]
    .map(f => {
      const y = bottom - span * f

      return `<line x1="${x + 46}" y1="${y}" x2="${x + 51}" y2="${y}" class="s" stroke-width="1.2"/><text x="${x + 55}" y="${y + 4}" font-size="11" class="m n">${k(window * f)}</text>`
    })
    .join('')
  const bubbles = [
    [cx - 9, 4.2, 0, 1.6],
    [cx, 6.1, 1.4, 1.2],
    [cx + 8, 5.0, 2.6, 1.9],
    [cx - 4, 7.3, 3.5, 1.0],
    [cx + 4, 4.6, 0.8, 1.4],
  ]
    .map(([bx, dur, delay, r]) => `<circle class="bb" cx="${bx}" cy="${bottom - 5}" r="${r}" style="animation-duration:${dur}s;animation-delay:${delay}s"/>`)
    .join('')
  const dots = Array.from({ length: 18 }, (_, i) => {
    const dx = x + 8 + ((i * 37) % 24)
    const dy = level + 8 + ((i * 53) % Math.max(10, bottom - level - 12))

    return dy < bottom - 4 ? `<circle cx="${dx}" cy="${dy}" r="0.8" fill="#ffffff" opacity="0.35"/>` : ''
  }).join('')

  return `<defs>
<clipPath id="tube"><rect x="${x}" y="${top}" width="40" height="${bottom - top}" rx="20"/></clipPath>
<clipPath id="liq"><rect x="${x - 4}" y="${level}" width="48" height="${bottom - level + 4}"/></clipPath>
<linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0.20"/><stop offset="0.45" stop-color="#ffffff" stop-opacity="0.03"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.14"/></linearGradient>
<radialGradient id="halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${light}" stop-opacity="0.45"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="g" cx="${cx}" cy="${Math.min(bottom - 12, level + 24)}" rx="38" ry="34" fill="url(#halo)"/>
<rect x="${x}" y="${top}" width="40" height="${bottom - top}" rx="20" fill="${p.tube.bg}"/>
<g clip-path="url(#tube)">
<rect x="${x - 4}" y="${level}" width="48" height="${bottom - level + 4}" fill="url(#lg)"/>
<ellipse class="w" cx="${cx}" cy="${level}" rx="20" ry="3.4" fill="${light}" opacity="0.95"/>
<g clip-path="url(#liq)">${dots}${bubbles}</g>
</g>
<rect x="${x}" y="${top}" width="40" height="${bottom - top}" rx="20" fill="url(#glass)" stroke="${p.tube.stroke}" stroke-opacity="0.6" stroke-width="1.5"/>
<rect x="${x + 6}" y="${top + 14}" width="4" height="${bottom - top - 36}" rx="2" fill="#ffffff" opacity="${p.tube.shine}"/>
${ticks}`
}

/** 动画：气泡上升、液面晃动、光晕呼吸 */
const MOTION = `.bb{fill:#fff;opacity:.5;animation-name:rise;animation-timing-function:ease-in;animation-iteration-count:infinite}
.w{animation:wave 3.2s ease-in-out infinite alternate}.g{animation:glow 4s ease-in-out infinite alternate}
@keyframes wave{from{transform:translateX(-2px)}to{transform:translateX(2px)}}
@keyframes glow{from{opacity:.35}to{opacity:.65}}`

/** 上下文画面的尺寸 */
export const CONTEXT_SIZE = { full: { w: 440, h: 244 }, slim: { w: 320, h: 244 }, compact: { w: 320, h: 140 } }

/**
 * 上下文画面：左侧试管列（CTX 百分比 + 试管 + token 数），右侧窗口概览、
 * 模型与估算费用、分组条、图例与统计格（速率 / 首字 / 缓存与累计命中）。
 */
export function contextSvg(p: Preset, v: Vial, s: Speed, opts: { hasTube: boolean; hasStats: boolean }): string {
  const percent = v.percent ?? 0
  const pct = Math.round(percent)
  const used = v.tokens ?? Math.round((v.window * percent) / 100)
  const size = opts.hasTube ? CONTEXT_SIZE.full : opts.hasStats ? CONTEXT_SIZE.slim : CONTEXT_SIZE.compact
  const W = size.w
  const x0 = opts.hasTube ? 134 : 4
  const w = W - x0 - 6
  const level = levelHex(percent)

  const tube = opts.hasTube
    ? `<text x="10" y="22" font-size="12" letter-spacing="1.5" font-weight="600" class="m">CTX</text>
<text x="112" y="22" font-size="15" font-weight="700" text-anchor="end" class="t">${pct}%</text>
${tubeMarkup(p, percent, v.window, 34, 38, 206)}
<text x="56" y="232" font-size="12" text-anchor="middle" class="m n">${s.rate === null ? `${k(used)} / ${k(v.window)}` : `${s.rate.toFixed(1)} tok/s`}</text>
<line x1="122" y1="6" x2="122" y2="238" class="s" stroke-width="1"/>`
    : ''

  // 分组条：按窗口比例画三段，其余为底槽
  let bx = x0
  const segs = v.groups
    .map((g, i) => {
      if (g.tokens <= 0) {
        return ''
      }
      const gw = Math.max(4, (g.tokens / v.window) * w)
      const seg = `<rect x="${bx}" y="104" width="${gw}" height="6" rx="3" fill="${p.groups[i] ?? p.accent}"/>`
      bx += gw + 3

      return seg
    })
    .join('')
  const legend = v.groups
    .map((g, i) => `<circle cx="${x0 + 5 + i * 92}" cy="129" r="4" fill="${p.groups[i] ?? p.accent}"/><text x="${x0 + 14 + i * 92}" y="133.5" font-size="12.5" class="m">${esc(g.name)} <tspan class="n">${k(g.tokens)}</tspan></text>`)
    .join('')
  // 大号百分比（34px 粗体）的大致宽度：每位数字约 21px，百分号约 30px，再留 8px 间距
  const pctWidth = String(pct).length * 21 + 38

  // 统计格：[标题, 数值, 标题旁的小字（单位或附注）]；格子窄，单位不跟在数字后面
  const cumulative = s.cacheTotal > 0 ? `累计 ${Math.round((s.cacheRead / s.cacheTotal) * 100)}%` : ''
  const cells = [
    ['速率', s.rate === null ? '—' : s.rate.toFixed(1), 'tok/s'],
    ['首字', s.ttft === null ? '—' : `${s.ttft.toFixed(2)}s`, ''],
    ['缓存', v.cacheHit === null ? '—' : `${v.cacheHit.toFixed(1)}%`, v.isCacheWarm === false ? '已冷' : cumulative],
  ]
  const cw = w / 3
  const stats = opts.hasStats
    ? `<rect x="${x0}" y="148" width="${w}" height="80" rx="10" class="c s" stroke-width="1"/>
<line x1="${x0 + cw}" y1="160" x2="${x0 + cw}" y2="216" class="s" stroke-width="1"/>
<line x1="${x0 + cw * 2}" y1="160" x2="${x0 + cw * 2}" y2="216" class="s" stroke-width="1"/>
${cells
  .map(
    ([label, value, note], i) =>
      `<text x="${x0 + 12 + cw * i}" y="174" font-size="12.5" class="m">${label}<tspan font-size="10.5" dx="4" opacity="0.8">${esc(note ?? '')}</tspan></text><text x="${x0 + 12 + cw * i}" y="206" font-size="21" font-weight="700" class="t">${esc(value ?? '')}</text>`,
  )
  .join('')}`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${size.h}" width="${W}" height="${size.h}">
<style>${css(p)}${MOTION}${opts.hasTube ? `@keyframes rise{from{transform:translateY(0);opacity:.6}to{transform:translateY(-${Math.max(16, ((206 - 38 - 6) * percent) / 100 - 4)}px);opacity:0}}` : ''}</style>
${tube}
<text x="${x0}" y="24" font-size="15.5" font-weight="700" class="t">上下文窗口</text>
<text x="${x0}" y="66" font-size="34" font-weight="700" fill="${level}">${pct}%</text>
<text x="${x0 + pctWidth}" y="64" font-size="13.5" class="m">已用 · ${Math.max(0, 100 - pct)}% 剩余</text>
<text x="${W - 6}" y="64" font-size="13.5" text-anchor="end" class="m n">${k(used)} / ${k(v.window)}</text>
${v.model === null ? '' : `<circle cx="${x0 + 4}" cy="86" r="4" fill="${p.accent}"/><text x="${x0 + 14}" y="91" font-size="14.5" font-weight="600" class="t">${esc(v.model)}</text>`}
${v.usd === null ? '' : `<text x="${W - 6}" y="91" font-size="12.5" text-anchor="end" class="m">约 $${v.usd.toFixed(2)}</text>`}
<rect x="${x0}" y="104" width="${w}" height="6" rx="3" class="k"/>
${segs}
${legend}
${stats}
</svg>`
}

/** 配额画面的宽度 */
export const QUOTA_W = 236

/** 配额进度条宽度：左边留 62 给名称，右边留 88 给「19% · 3d22h」 */
const QUOTA_BAR = QUOTA_W - 62 - 88

/** 配额徽章：充裕 / 适中 / 紧张 */
function badge(limits: VialLimit[]): { text: string; color: string } {
  const worst = Math.max(0, ...limits.map(l => l.percentUsed))

  return worst >= 85 ? { text: '紧张', color: LEVEL.bad } : worst >= 60 ? { text: '适中', color: LEVEL.warn } : { text: '充裕', color: LEVEL.ok }
}

/** 配额画面：标题 + 徽章，每个窗口一行「名称 · 进度条 · 百分比 · 剩余时间」 */
export function quotaSvg(p: Preset, limits: VialLimit[], now: number): { source: string; height: number } {
  const names: Record<string, string> = { five_hour: '5h 窗口', seven_day: '周额度' }
  const height = 38 + Math.max(1, limits.length) * 28
  const b = badge(limits)
  const rows =
    limits.length === 0
      ? `<text x="0" y="58" font-size="12.5" class="m">暂无配额读数</text>`
      : limits
          .map((l, i) => {
            const y = 56 + i * 28
            const used = Math.max(0, Math.min(100, l.percentUsed))
            const rest = left(l.resetsAt, now)
            const fill = used >= 85 ? LEVEL.bad : used >= 60 ? LEVEL.warn : p.accent

            return `<text x="0" y="${y + 4.5}" font-size="12.5" class="m">${esc(names[l.kind] ?? l.kind)}</text>
<rect x="62" y="${y - 3}" width="${QUOTA_BAR}" height="6" rx="3" class="k"/>
<rect x="62" y="${y - 3}" width="${Math.max(3, (QUOTA_BAR * used) / 100)}" height="6" rx="3" fill="url(#qa${i})"/>
<text x="${QUOTA_W}" y="${y + 4.5}" font-size="13" font-weight="700" text-anchor="end" class="t">${Math.round(used)}%<tspan font-weight="400" class="m">${rest === '' ? '' : ` · ${rest}`}</tspan></text>
<linearGradient id="qa${i}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${fill}" stop-opacity="0.75"/><stop offset="1" stop-color="${fill}"/></linearGradient>`
          })
          .join('')

  return {
    height,
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${QUOTA_W} ${height}" width="${QUOTA_W}" height="${height}">
<style>${css(p)}</style>
<text x="0" y="22" font-size="15.5" font-weight="700" class="t">配额</text>
<rect x="44" y="7" width="46" height="21" rx="10.5" fill="${b.color}" fill-opacity="0.14" stroke="${b.color}" stroke-opacity="0.45"/>
<text x="67" y="22" font-size="12" font-weight="600" text-anchor="middle" fill="${b.color}">${b.text}</text>
${rows}
</svg>`,
  }
}

/** 横向小胶囊 SVG：提示框上方那一行用 */
export function capsuleSvg(p: Preset, percent: number): string {
  const [light, deep] = liquid(p, percent)
  const w = Math.max(3, (66 * Math.max(0, Math.min(100, percent))) / 100)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 12" width="72" height="12">
<defs><linearGradient id="c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${deep}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
<rect x="1" y="1" width="70" height="10" rx="5" fill="${p.tube.bg}" stroke="${p.tube.stroke}" stroke-opacity="0.55"/>
<rect x="3" y="3" width="${w}" height="6" rx="3" fill="url(#c)"/>
<rect x="5" y="3.6" width="${Math.max(0, w - 6)}" height="1.4" rx="0.7" fill="#ffffff" opacity="0.35"/>
</svg>`
}
