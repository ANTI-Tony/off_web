import { describe, expect, it } from 'vitest'
import { issueOrder, issues, type IssueView } from '../content/demo.ts'
import { splitFacts, trailingUnit } from '../lib/typography.ts'
import { layoutDraft, tokensPlainText } from './draftLayout.ts'
import { draftPlainText } from './state.ts'

const views: Array<[string, IssueView]> = issueOrder.flatMap((id) => [
  [`事项 ${id}（三份材料）`, issues[id].base] as [string, IssueView],
  [`事项 ${id}（加入验收单后）`, issues[id].withAcceptance] as [string, IssueView],
])

describe('splitFacts', () => {
  it('金额、日期、页码各自成为不可断行的一段', () => {
    const runs = splitFacts('4 月 12 日向乙方支付 80,000 元，见第 2 页。')
    expect(runs.filter((run) => run.nowrap).map((run) => run.text)).toEqual(['4 月 12 日', '80,000 元', '第 2 页'])
    expect(runs.map((run) => run.text).join('')).toBe('4 月 12 日向乙方支付 80,000 元，见第 2 页。')
  })

  it('没有数字的文字原样返回', () => {
    expect(splitFacts('双方代表已签收。')).toEqual([{ text: '双方代表已签收。', nowrap: false }])
  })
})

describe('trailingUnit', () => {
  it('结尾是金额时取整个金额，否则取最后一个字', () => {
    expect(trailingUnit('流水记载支付 80,000 元')).toBe('80,000 元')
    expect(trailingUnit('合同约定系统实施咨询服务')).toBe('务')
    expect(trailingUnit('')).toBe('')
  })
})

describe.each(views)('草稿排版：%s', (_name, view) => {
  const tokens = layoutDraft(view.draft)

  it('不改动草稿的任何一个字', () => {
    expect(tokensPlainText(tokens)).toBe(draftPlainText(view))
  })

  it('每个引用都保留，顺序不变', () => {
    const cited = tokens.flatMap((token) => (token.kind === 'cite' ? [token.docId] : []))
    expect(cited).toEqual(view.draft.flatMap((segment) => (segment.cite ? [segment.cite] : [])))
  })

  it('引用编号前面一定带着被标注的文字，后面的标点不会落到行首', () => {
    tokens.forEach((token, index) => {
      if (token.kind !== 'cite') return
      expect(token.before.length).toBeGreaterThan(0)
      const next = tokens[index + 1]
      if (next?.kind === 'text') expect(next.text).not.toMatch(/^[，。、；：]/)
    })
  })
})

describe('事项 A 的排版', () => {
  it('「80,000 元」和它后面的引用、句号捆在一起', () => {
    const tokens = layoutDraft(issues.A.base.draft)
    expect(tokens).toContainEqual({ kind: 'cite', before: '80,000 元', docId: 'bank', after: '。' })
  })
})
