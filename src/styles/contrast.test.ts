import { describe, expect, it } from 'vitest'
import tokens from './tokens.css?raw'

/** 读出 tokens.css 里的颜色变量。 */
const colors = new Map<string, string>(
  [...tokens.matchAll(/--(c-[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((match) => [match[1]!, match[2]!]),
)
colors.set('white', '#ffffff')
// 页脚里的焦点线颜色，写在 Footer.css 里。
colors.set('focus-on-footer', '#9ed2cc')

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
}

function contrast(foreground: string, background: string): number {
  const a = luminance(colors.get(foreground) ?? foreground)
  const b = luminance(colors.get(background) ?? background)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

/** 页面上实际出现的「文字色 / 背景色」搭配。 */
const textPairs: Array<[string, string]> = [
  // 正文
  ['c-ink', 'c-paper'],
  ['c-ink', 'c-paper-2'],
  ['c-ink', 'c-surface'],
  ['c-ink', 'c-teal-wash'],
  ['c-ink', 'c-teal-soft'],
  // 次要文字
  ['c-ink-2', 'c-paper'],
  ['c-ink-2', 'c-paper-2'],
  ['c-ink-2', 'c-surface'],
  ['c-ink-2', 'c-teal-wash'],
  // 说明、占位文字
  ['c-ink-3', 'c-paper'],
  ['c-ink-3', 'c-surface'],
  // 深青文字与标签
  ['c-teal', 'c-paper'],
  ['c-teal', 'c-paper-2'],
  ['c-teal', 'c-surface'],
  ['c-teal', 'c-teal-wash'],
  // 按钮：深青底白字，以及悬停时的深色
  ['white', 'c-teal'],
  ['white', 'c-teal-deep'],
  ['white', 'c-ink'],
  // 提示色
  ['c-amber-ink', 'c-amber-bg'],
  ['c-amber-ink', 'c-surface'],
  ['c-amber-ink', 'c-teal-wash'],
  // 页脚
  ['c-footer-ink', 'c-footer'],
  ['c-footer-ink-2', 'c-footer'],
]

/** 非文字的界面元素：焦点线、可操作控件的边框，要求 3:1。 */
const uiPairs: Array<[string, string]> = [
  ['c-focus', 'c-paper'],
  ['c-focus', 'c-surface'],
  ['c-focus', 'c-paper-2'],
  ['focus-on-footer', 'c-footer'],
  ['c-control', 'c-surface'],
  ['c-control', 'c-paper'],
  ['c-control', 'c-paper-2'],
  ['c-teal', 'c-teal-wash'],
]

describe('颜色对比度（WCAG AA）', () => {
  it('规格建议的三个主色没有被改动', () => {
    expect(colors.get('c-teal')).toBe('#104b50')
    expect(colors.get('c-ink')).toBe('#102740')
    expect(colors.get('c-paper')).toBe('#fafaf7')
  })

  it.each(textPairs)('文字 %s 在 %s 上不低于 4.5:1', (foreground, background) => {
    expect(colors.has(foreground) && colors.has(background)).toBe(true)
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(uiPairs)('界面元素 %s 在 %s 上不低于 3:1', (foreground, background) => {
    expect(colors.has(foreground) && colors.has(background)).toBe(true)
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(3)
  })
})
