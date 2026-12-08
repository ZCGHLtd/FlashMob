/** 上下文分组：系统 / 工具 / 消息 */
export type VialGroup = { name: string; tokens: number; color: string }

/** 配额窗口 */
export type VialLimit = { kind: string; percentUsed: number; resetsAt: string | null }

/** 容量瓶读数 */
export type Vial = {
  /** 上下文占用百分比，未知时为 null */
  percent: number | null
  /** 已用 token 数，未知时为 null */
  tokens: number | null
  /** 上下文窗口大小 */
  window: number
  /** 模型名，未取到明细时为 null */
  model: string | null
  /** 已用 token 的分组明细 */
  groups: VialGroup[]
  /** 缓存命中率 0~100，未知时为 null */
  cacheHit: number | null
  /** 提示缓存是否仍热 */
  isCacheWarm: boolean | null
  /** 会话估算费用（美元），未知时为 null */
  usd: number | null
  /** 配额窗口 */
  limits: VialLimit[]
}

declare module 'claude-code' {
  interface PluginState {
    'prism-lite': {
      vial: Shaped<Vial | null>
      isHidden: boolean
      /** 固定展开（不依赖悬停） */
      isOpen: boolean
      /** 当前样式预设：auto / obsidian / warm / crystal / alabaster */
      style: string
      /** 展开方式：hover 悬停 / click 点击 */
      mode: string
      /** 自动压缩阈值（百分比），0 表示关闭 */
      autoCompact: number
    }
  }
}
