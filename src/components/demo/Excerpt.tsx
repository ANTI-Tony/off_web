import { splitByHighlights } from '../../lib/highlight.ts'
import { Facts } from '../Facts.tsx'

interface ExcerptProps {
  text: string
  highlights: readonly string[]
}

/** 一段原文摘录，其中被当前事项引用的片段用 <mark> 标出。 */
export function Excerpt({ text, highlights }: ExcerptProps) {
  return (
    <>
      {splitByHighlights(text, highlights).map((part, index) =>
        part.marked ? (
          <mark key={index}>
            <Facts text={part.text} />
          </mark>
        ) : (
          <span key={index}>
            <Facts text={part.text} />
          </span>
        ),
      )}
    </>
  )
}
