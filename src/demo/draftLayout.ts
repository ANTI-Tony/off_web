import type { DocId, DraftSegment } from '../content/demo.ts'
import { leadingPunctuation, trailingUnit } from '../lib/typography.ts'

/**
 * 草稿排版用的片段。
 * cite 片段把「被标注文字的结尾 + 引用编号 + 紧随的标点」捆在一起，整体不断行，
 * 这样引用编号不会单独落到下一行开头，标点也不会跑到行首。
 */
export type DraftToken =
  | { kind: 'text'; text: string }
  | { kind: 'cite'; before: string; docId: DocId; after: string }

export function layoutDraft(segments: readonly DraftSegment[]): DraftToken[] {
  const tokens: DraftToken[] = []
  // 上一段的引用已经带走了这一段开头的几个标点。
  let consumed = 0

  segments.forEach((segment, index) => {
    const text = segment.text.slice(consumed)
    consumed = 0

    if (!segment.cite) {
      if (text) tokens.push({ kind: 'text', text })
      return
    }

    const before = trailingUnit(text)
    const head = text.slice(0, text.length - before.length)
    const after = leadingPunctuation(segments[index + 1]?.text ?? '')
    consumed = after.length

    if (head) tokens.push({ kind: 'text', text: head })
    tokens.push({ kind: 'cite', before, docId: segment.cite, after })
  })

  return tokens
}

/** 片段拼回纯文字，用来核对排版没有改动草稿内容。 */
export function tokensPlainText(tokens: readonly DraftToken[]): string {
  return tokens.map((token) => (token.kind === 'text' ? token.text : token.before + token.after)).join('')
}
