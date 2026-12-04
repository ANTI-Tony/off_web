import { describe, expect, it } from 'vitest'
import tokens from './tokens.css?raw'

/** 读出 tokens.css 里的颜色变量。 */
const colors = new Map<string, string>(
  [...tokens.matchAll(/--(c-[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((match) => [match[1]!, match[2]!.toLowerCase()]),
)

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

/** 页面底色和一层层抬高的面板。 */
const surfaces = ['c-bg', 'c-surface', 'c-surface-2', 'c-surface-3']

/** 页面上实际出现的「文字色 / 背景色」搭配。 */
const textPairs: Array<[string, string]> = [
  // 正文、标题、次要文字：在每一层背景上都会出现
  ...surfaces.flatMap((surface): Array<[string, string]> => [
    ['c-ink', surface],
    ['c-white', surface],
    ['c-ink-2', surface],
  ]),
  // 说明、占位、编号这类最淡的文字：只用在页面底色和前两层面板上
  ['c-ink-3', 'c-bg'],
  ['c-ink-3', 'c-surface'],
  ['c-ink-3', 'c-surface-2'],
  // 原文里被引用的片段：抬亮的底色上是白字
  ['c-white', 'c-mark'],
  ['c-white', 'c-mark-strong'],
  // 白底的按钮和标签：黑字，悬停时底色略暗
  ['c-on-white', 'c-white'],
  ['c-on-white', 'c-white-dim'],
  // 提示色
  ['c-amber-ink', 'c-amber-bg'],
  ['c-amber-ink', 'c-surface'],
  ['c-amber-ink', 'c-surface-2'],
]

/** 非文字的界面元素：焦点线、可操作控件的边框、选中状态的边框，要求 3:1。 */
const uiPairs: Array<[string, string]> = [
  ...surfaces.flatMap((surface): Array<[string, string]> => [
    ['c-focus', surface],
    ['c-control', surface],
    ['c-white', surface],
  ]),
]

describe('配色', () => {
  it('页面底色是纯黑', () => {
    expect(colors.get('c-bg')).toBe('#000000')
  })

  it('除了提示用的琥珀色，其余颜色全是黑、白、灰', () => {
    const tinted = [...colors]
      .filter(([name]) => !name.startsWith('c-amber'))
      .filter(([, hex]) => !(hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7)))
      .map(([name, hex]) => `${name}: ${hex}`)
    expect(tinted).toEqual([])
    expect([...colors.keys()].filter((name) => name.startsWith('c-amber'))).toHaveLength(3)
  })

  it('面板一层比一层亮，分隔线比它所在的面板亮', () => {
    for (let level = 1; level < surfaces.length; level++) {
      expect(luminance(colors.get(surfaces[level]!)!)).toBeGreaterThan(luminance(colors.get(surfaces[level - 1]!)!))
    }
    expect(luminance(colors.get('c-line')!)).toBeGreaterThan(luminance(colors.get('c-surface-2')!))
    expect(luminance(colors.get('c-line-strong')!)).toBeGreaterThan(luminance(colors.get('c-line')!))
  })
})

describe('颜色对比度（WCAG AA）', () => {
  it.each(textPairs)('文字 %s 在 %s 上不低于 4.5:1', (foreground, background) => {
    expect(colors.has(foreground) && colors.has(background)).toBe(true)
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(uiPairs)('界面元素 %s 在 %s 上不低于 3:1', (foreground, background) => {
    expect(colors.has(foreground) && colors.has(background)).toBe(true)
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(3)
  })
})
