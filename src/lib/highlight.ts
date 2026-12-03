export interface TextPart {
  text: string
  marked: boolean
}

/**
 * 把一段原文按要高亮的片段切开。
 * 片段按在原文里出现的位置处理，找不到的片段直接忽略，重叠的片段只保留先出现的。
 */
export function splitByHighlights(text: string, phrases: readonly string[]): TextPart[] {
  const ranges = phrases
    .filter((phrase) => phrase.length > 0)
    .map((phrase) => ({ start: text.indexOf(phrase), length: phrase.length }))
    .filter((range) => range.start >= 0)
    .sort((a, b) => a.start - b.start)

  const parts: TextPart[] = []
  let cursor = 0
  for (const range of ranges) {
    if (range.start < cursor) continue
    if (range.start > cursor) {
      parts.push({ text: text.slice(cursor, range.start), marked: false })
    }
    parts.push({ text: text.slice(range.start, range.start + range.length), marked: true })
    cursor = range.start + range.length
  }
  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), marked: false })
  }
  return parts
}
