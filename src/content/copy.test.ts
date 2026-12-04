import { describe, expect, it } from 'vitest'
import { siteConfig } from '../config/site.ts'
import * as copy from './copy.ts'
import * as demo from './demo.ts'

/** 把一个模块里的全部文案（包括带参数的那些）拼成一段文字。 */
function allText(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'function') {
    // 文案里的函数只接收品牌名、状态这类字符串，或演示里的材料、事项。
    try {
      return allText((value as (...args: unknown[]) => unknown)(siteConfig.brandName, siteConfig.projectStatus))
    } catch {
      return ''
    }
  }
  if (Array.isArray(value)) return value.map(allText).join('\n')
  if (value && typeof value === 'object') return Object.values(value).map(allText).join('\n')
  return ''
}

const siteText = [allText(siteConfig), allText(copy), allText(demo)].join('\n')

describe('品牌', () => {
  it('品牌名是 Damox，口号是 Intelligent in your hand', () => {
    expect(siteConfig.brandName).toBe('Damox')
    expect(siteConfig.slogan).toBe('Intelligent in your hand')
    expect(siteConfig.pageTitle).toBe('Damox｜Intelligent in your hand')
  })

  it('文案里不再出现旧品牌名', () => {
    expect(siteText).not.toMatch(/知序/)
  })
})

describe('首屏与名字的由来', () => {
  const beats = copy.story.beats(siteConfig.brandName)

  it('首屏标题分成两个词组，按钮各自指向页面上存在的区块', () => {
    expect(copy.hero.titleParts).toHaveLength(2)
    expect(copy.hero.titleParts.every((part) => part.length > 0)).toBe(true)
    expect(copy.sectionIds).toContain(copy.hero.primary.target)
    expect(copy.sectionIds).toContain(copy.hero.secondary.target)
    expect(copy.hero.primary.target).toBe('demo')
  })

  it('首屏的画面有文字说明（给读屏软件和没有动画的情况）', () => {
    expect(copy.hero.visualLabel).toContain('剑')
  })

  it('首屏下面是三段：名字的由来、拆成小模型、连成本地协作', () => {
    expect(beats).toHaveLength(3)
    expect(beats[0]!.title).toBe('达摩克利斯之剑')
    expect(beats[0]!.body).toContain(siteConfig.brandName)
    expect(beats[1]!.body).toContain('小模型')
    expect(new Set(beats.map((beat) => beat.title)).size).toBe(3)
  })

  it('讲到还没做出来的能力时保留「规划」二字，三段里都没有数字', () => {
    expect(beats[2]!.body).toContain('规划')
    expect(allText(beats)).not.toMatch(/\d/)
    expect(copy.hero.lead).not.toMatch(/\d/)
  })

  it('演示区写明用的是虚构材料、不上传文件', () => {
    expect(copy.demoSection.note).toContain('虚构材料')
    expect(copy.demoSection.note).toContain('不上传')
  })
})

describe('通用定位', () => {
  it('文案不针对律所：没有律所、律师、贵所、所内、案件这些说法', () => {
    for (const word of ['律所', '律师', '贵所', '所内', '案件', '案卷', '税务案件', '问询函']) {
      expect(siteText, `不应出现「${word}」`).not.toContain(word)
    }
  })

  it('「税」只出现在适用场景的「法律与财税」这一个行业名里', () => {
    const withoutIndustryName = siteText.replaceAll('法律与财税', '')
    expect(withoutIndustryName).not.toContain('税')
  })

  it('适用场景覆盖多个行业，合作表单可选的行业与之对应，并留有「其他行业」', () => {
    const names = copy.scenarios.items.map((item) => item.name)
    expect(names.length).toBeGreaterThanOrEqual(5)
    expect(new Set(names).size).toBe(names.length)
    const options = copy.contact.form.industry.options
    expect(options.at(-1)).toBe('其他行业')
    for (const option of options.slice(0, -1)) {
      expect(names, `表单里的「${option}」应出现在适用场景里`).toContain(option)
    }
  })

  it('适用场景写明是举例，不是客户或案例', () => {
    expect(copy.scenarios.note).toContain('举例')
    expect(copy.scenarios.note).toContain('不代表已有客户')
  })
})

describe('团队介绍', () => {
  const intro = copy.team.origin + copy.team.purpose(siteConfig.brandName)

  it('是一段话：先说来自哪里，再说目的', () => {
    expect(copy.team.origin.startsWith('我们是来自')).toBe(true)
    expect(copy.team.purpose(siteConfig.brandName)).toContain('目的')
    expect(intro).toContain('Damox')
  })

  it('只有这一段介绍，没有成员名单、职务或头像缩写', () => {
    expect(Object.keys(copy.team).sort()).toEqual(['eyebrow', 'origin', 'purpose', 'title'])
    expect(siteText).not.toMatch(/项目发起人|创始人/)
  })
})

describe('内容边界', () => {
  it('共建服务标注为拟议方案，没有写周期、节时数字或价格', () => {
    expect(copy.services.proposalTag).toBe('拟议方案')
    const text = allText(copy.services)
    expect(text).not.toMatch(/\d/)
    expect(text).not.toMatch(/元|折|免费|报价/)
  })

  it('适用场景和团队介绍里没有数字（不写客户数、节时比例这类数据）', () => {
    expect(allText(copy.scenarios)).not.toMatch(/\d/)
    expect(copy.team.origin + copy.team.purpose('X')).not.toMatch(/\d/)
  })
})
