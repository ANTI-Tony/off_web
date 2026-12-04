import { describe, expect, it } from 'vitest'
import { splitByHighlights } from './highlight.ts'
import { buildMailto, buildSummary, normalizeGoal, type SummaryLabels } from './pilotRequest.ts'
import { latinLang, phrases } from './typography.ts'

describe('splitByHighlights', () => {
  const text = '4 月 12 日向乙方支付 80,000 元，摘要为咨询服务费。'

  it('切开后拼回去仍是原文', () => {
    const parts = splitByHighlights(text, ['支付 80,000 元', '咨询服务费'])
    expect(parts.map((part) => part.text).join('')).toBe(text)
    expect(parts.filter((part) => part.marked).map((part) => part.text)).toEqual(['支付 80,000 元', '咨询服务费'])
  })

  it('片段顺序与原文不同也按原文位置处理', () => {
    const parts = splitByHighlights(text, ['咨询服务费', '4 月 12 日'])
    expect(parts.filter((part) => part.marked).map((part) => part.text)).toEqual(['4 月 12 日', '咨询服务费'])
  })

  it('找不到的片段和空片段被忽略', () => {
    expect(splitByHighlights(text, ['不存在', ''])).toEqual([{ text, marked: false }])
  })

  it('重叠的片段只保留先出现的', () => {
    const parts = splitByHighlights(text, ['支付 80,000 元', '80,000 元，摘要'])
    expect(parts.filter((part) => part.marked).map((part) => part.text)).toEqual(['支付 80,000 元'])
  })
})

const labels: SummaryLabels = {
  heading: '【试点需求摘要】',
  industry: '所在行业',
  environments: '部署环境',
  goal: '一句目标',
  emptyIndustry: '尚未选择',
  emptyEnvironments: '尚未确定',
  emptyGoal: '（未填写）',
  footer: '—— 结尾',
}

describe('buildSummary', () => {
  it('把三项内容拼成固定格式', () => {
    const summary = buildSummary(
      { industry: '制造与供应链', environments: ['办公电脑', '内部服务器'], goal: '少翻材料' },
      labels,
    )
    expect(summary).toBe(
      ['【试点需求摘要】', '所在行业：制造与供应链', '部署环境：办公电脑、内部服务器', '一句目标：少翻材料', '—— 结尾'].join(
        '\n',
      ),
    )
  })

  it('没选行业、没选环境、没写目标时给出明确的占位文字', () => {
    const summary = buildSummary({ industry: '', environments: [], goal: '   ' }, labels)
    expect(summary).toContain('所在行业：尚未选择')
    expect(summary).toContain('部署环境：尚未确定')
    expect(summary).toContain('一句目标：（未填写）')
  })

  it('目标里的换行压成一句话', () => {
    expect(normalizeGoal('  第一行\n第二行  ')).toBe('第一行 第二行')
  })
})

describe('buildMailto', () => {
  it('主题和正文经过编码，换行使用 CRLF', () => {
    const href = buildMailto('pilot@example.com', '试点需求：制造与供应链', '第一行\n第二行')
    expect(href.startsWith('mailto:pilot@example.com?subject=')).toBe(true)
    const params = new URLSearchParams(href.slice(href.indexOf('?') + 1))
    expect(params.get('subject')).toBe('试点需求：制造与供应链')
    expect(params.get('body')).toBe('第一行\r\n第二行')
    expect(href).not.toContain(' ')
  })
})

describe('latinLang', () => {
  it('英文品牌名和口号标为英文', () => {
    expect(latinLang('Damox')).toBe('en')
    expect(latinLang('Intelligent in your hand')).toBe('en')
  })

  it('含中文的文字不加语言标记', () => {
    expect(latinLang('行业专用小模型与本地工作台')).toBeUndefined()
    expect(latinLang('Damox 官网')).toBeUndefined()
    expect(latinLang('')).toBeUndefined()
  })
})

describe('phrases', () => {
  it('按逗号分成词组，逗号留在前一个词组末尾', () => {
    expect(phrases('把一把剑，拆成许多个小模型')).toEqual(['把一把剑，', '拆成许多个小模型'])
    expect(phrases('从悬在头顶，到握在手里')).toEqual(['从悬在头顶，', '到握在手里'])
  })

  it('没有逗号的标题是一个词组', () => {
    expect(phrases('达摩克利斯之剑')).toEqual(['达摩克利斯之剑'])
  })

  it('拼回去仍是原文，不产生空的词组', () => {
    for (const text of ['一，二，三', '结尾有逗号，', '，开头有逗号', '']) {
      expect(phrases(text).join('')).toBe(text)
      expect(phrases(text).every((part) => part.length > 0)).toBe(true)
    }
  })
})
