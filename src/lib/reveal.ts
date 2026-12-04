import type { CSSProperties } from 'react'

/**
 * 一组卡片依次入场：第 order 个晚 order × 90 毫秒出现（样式见 base.css 的「入场」一节）。
 * 用法：<li data-reveal style={revealOrder(index)}>
 */
export function revealOrder(order: number): CSSProperties {
  return { '--reveal-order': order } as CSSProperties
}
