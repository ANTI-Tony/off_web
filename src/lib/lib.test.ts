import { describe, expect, it } from 'vitest'
import { latinLang, phrases } from './typography.ts'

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
