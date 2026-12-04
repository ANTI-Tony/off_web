import { describe, expect, it } from 'vitest'
import { documentOrder, documents, issueOrder, issues, sourceLabel, type IssueView } from './demo.ts'

/** 演示用的四份虚构材料：出处与固定摘录。这里单独写一份，和数据文件互相核对。 */
const specified = [
  ['服务合同 · 第 4 页', '乙方提供系统实施咨询服务，服务费 80,000 元。'],
  ['银行流水 · 第 2 页', '4 月 12 日向乙方支付 80,000 元，摘要为咨询服务费。'],
  ['经办人说明邮件 · 第 1 页', '经办人称款项于 4 月 10 日付出，项目已经交付。'],
  ['验收单 · 第 1 页', '项目于 4 月 18 日完成交付，双方代表已签收。'],
]

const allViews: Array<[string, IssueView]> = issueOrder.flatMap((id) => [
  [`事项 ${id}（三份材料）`, issues[id].base] as [string, IssueView],
  [`事项 ${id}（加入验收单后）`, issues[id].withAcceptance] as [string, IssueView],
])

/** 文字里出现的金额和日期，例如「80,000 元」「4 月 12 日」。 */
function factsIn(text: string): string[] {
  return text.match(/\d[\d,]*\s*元|\d+\s*月\s*\d+\s*日/g) ?? []
}

describe('模拟文件', () => {
  it('出处、页码和摘录与预期一致', () => {
    const actual = documentOrder.map((id) => [sourceLabel(documents[id]), documents[id].excerpt])
    expect(actual).toEqual(specified)
  })

  it('材料编号从 1 连续排到 4，只有验收单是补充材料', () => {
    expect(documentOrder.map((id) => documents[id].no)).toEqual([1, 2, 3, 4])
    expect(documentOrder.filter((id) => documents[id].supplemental)).toEqual(['acceptance'])
  })
})

describe.each(allViews)('%s', (_name, view) => {
  it('高亮片段都能在对应摘录里找到', () => {
    for (const use of view.evidence) {
      expect(use.highlights.length).toBeGreaterThan(0)
      for (const phrase of use.highlights) {
        expect(documents[use.docId].excerpt).toContain(phrase)
      }
    }
  })

  it('草稿里的引用都列在本事项的引用材料中', () => {
    const cited = view.draft.flatMap((segment) => (segment.cite ? [segment.cite] : []))
    expect(cited).toEqual(view.evidence.map((use) => use.docId))
  })

  it('草稿每一段里的金额和日期，都出自这一段所引用的摘录', () => {
    for (const segment of view.draft) {
      const facts = factsIn(segment.text)
      if (facts.length === 0) continue
      expect(segment.cite, `「${segment.text}」里有数字，必须带引用`).toBeDefined()
      const excerpt = documents[segment.cite!].excerpt
      for (const fact of facts) {
        expect(excerpt, `「${fact}」应出现在${sourceLabel(documents[segment.cite!])}的摘录里`).toContain(fact)
      }
    }
  })

  it('对照表和补充说明里的日期，也都出自材料摘录', () => {
    for (const row of view.comparison?.rows ?? []) {
      expect(documents[row.docId].excerpt).toContain(row.value)
    }
    const everyExcerpt = documentOrder.map((id) => documents[id].excerpt).join('')
    for (const fact of factsIn([view.note ?? '', ...view.gaps, view.status.detail].join(''))) {
      expect(everyExcerpt).toContain(fact)
    }
  })
})

describe('未加入验收单时', () => {
  it('任何事项都不引用验收单', () => {
    for (const id of issueOrder) {
      expect(issues[id].base.evidence.map((use) => use.docId)).not.toContain('acceptance')
    }
  })
})
