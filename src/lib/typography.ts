/** 中文排版里用到的两个小工具。 */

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
