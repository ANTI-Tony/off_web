/**
 * 中文排版里的两个小规矩：
 * 1. 「80,000 元」「4 月 12 日」「第 4 页」这类数字和单位不在中间断行；
 * 2. 草稿里的引用编号紧跟它所标注的文字，不单独落到下一行开头。
 */

export interface TextRun {
  text: string
  nowrap: boolean
}

/** 数字 + 单位：金额、日期、页码、材料编号、份数。 */
const FACT_SOURCE = String.raw`\d[\d,]*\s*元|\d+\s*月\s*\d+\s*日|第\s*\d+\s*页|材料\s*\d+|\d+\s*份`

/** 把文字切成普通片段和「不可断行」片段。拼回去仍是原文。 */
export function splitFacts(text: string): TextRun[] {
  const runs: TextRun[] = []
  let cursor = 0
  for (const match of text.matchAll(new RegExp(FACT_SOURCE, 'g'))) {
    if (match.index > cursor) {
      runs.push({ text: text.slice(cursor, match.index), nowrap: false })
    }
    runs.push({ text: match[0], nowrap: true })
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) {
    runs.push({ text: text.slice(cursor), nowrap: false })
  }
  return runs
}

/** 文字结尾的那个「不可拆的单位」：结尾是金额或日期就取整个，否则取最后一个字。 */
export function trailingUnit(text: string): string {
  const fact = text.match(new RegExp(`(?:${FACT_SOURCE})$`))
  if (fact) return fact[0]
  return [...text].at(-1) ?? ''
}

/** 开头的标点（不能出现在行首的那些）。 */
export function leadingPunctuation(text: string): string {
  return text.match(/^[，。、；：！？）」』”’]+/)?.[0] ?? ''
}

/**
 * 把标题按逗号分成几个词组，逗号留在前一个词组的末尾。拼回去仍是原文。
 * 排版时每个词组不拆行，标题只会在词组之间换行。
 */
export function phrases(text: string): string[] {
  return text
    .split('，')
    .map((part, index, parts) => (index < parts.length - 1 ? `${part}，` : part))
    .filter((part) => part.length > 0)
}

/**
 * 纯拉丁字母的文字（英文品牌名、口号）标成英文，读屏软件才会按英文来读。
 * 用法：<span lang={latinLang(text)}>。中文内容返回 undefined，不加 lang。
 */
export function latinLang(text: string): 'en' | undefined {
  return /^[\x20-\x7e]+$/.test(text) ? 'en' : undefined
}
