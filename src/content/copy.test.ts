import { describe, expect, it } from 'vitest'
import { siteConfig } from '../config/site.ts'
import * as copy from './copy.ts'
import { pagePaths } from '../lib/routes.ts'

/** 把一个模块里的全部文案（包括带参数的那些）拼成一段文字。 */
function allText(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'function') {
    // 文案里的函数只接收品牌名、状态这类字符串。
    try {
      return allText((value as (...args: unknown[]) => unknown)(siteConfig.brandName))
    } catch {
      return ''
    }
  }
  if (Array.isArray(value)) return value.map(allText).join('\n')
  if (value && typeof value === 'object') return Object.values(value).map(allText).join('\n')
  return ''
}

const siteText = [allText(siteConfig), allText(copy)].join('\n')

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

  it('首屏标题分成两个词组，主按钮指向关于我们；次按钮去模型社区，地址是 https 开头的外部站点', () => {
    expect(copy.hero.titleParts).toHaveLength(2)
    expect(copy.hero.titleParts.every((part) => part.length > 0)).toBe(true)
    expect(pagePaths[copy.hero.primary.page]).toBe('/about')
    expect(siteConfig.communityUrl).toMatch(/^https:\/\/damox\.dev\//)
    expect(copy.community.enter).toContain(copy.community.label)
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

describe('导航与分页', () => {
  it('导航四项加一个「洽谈试点」，没有产品演示', () => {
    expect(copy.nav.links.map((link) => link.label)).toEqual(['适用场景', '共建服务', '技术与研究', '关于我们'])
    expect(copy.nav.cta.page).toBe('contact')
    expect(siteText).not.toMatch(/演示|虚构/)
  })

  it('首页以外的每个页面都有标签页上的名字', () => {
    const others = Object.keys(pagePaths).filter((id) => id !== 'home')
    expect(Object.keys(copy.pageNames).sort()).toEqual(others.sort())
  })
})

describe('关于我们', () => {
  const paragraphs = copy.about.paragraphs(siteConfig.brandName)
  const text = paragraphs.map((runs) => runs.map((run) => run.text).join('')).join('\n')

  it('是公司自己写的三段话，原样使用', () => {
    expect(paragraphs).toHaveLength(3)
    expect(text).toBe(
      [
        'Damox 的名字源于达摩克利斯之剑。AGI 的达摩克利斯之剑始终悬在我们头顶。我们选择这个名字，是因为我们希望，模型的能力最终能握在每个人手里。',
        '我们的第一性原则很简单：让每个人都能拥有自己的 AI 模型。它能在你的设备上运行，按你的方式做事。你决定它可以读取哪些资料、替你完成哪些工作，也决定什么时候让它停下。',
        '模型跑分衡量的是表现，商业竞赛关心的是输赢。我们更在意一个朴素的问题：当一个人真正需要这项能力时，他能不能把模型带走，用在自己的事情上？Damox 从一个个具体的任务做起，把专业能力做进足够小的模型，让更多人用得起、用得好，也握得住。',
      ].join('\n'),
    )
  })

  it('加重显示的只有「让每个人都能拥有自己的 AI 模型。」这一句，落款是「智能在你手中。」', () => {
    const strong = paragraphs.flat().filter((run) => run.strong).map((run) => run.text)
    expect(strong).toEqual(['让每个人都能拥有自己的 AI 模型。'])
    expect(copy.about.sign).toBe('智能在你手中。')
  })

  it('没有成员名单或职务', () => {
    expect(Object.keys(copy.about).sort()).toEqual(['paragraphs', 'sign', 'title'])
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

  it('适用场景和关于我们里没有数字（不写客户数、节时比例这类数据）', () => {
    expect(allText(copy.scenarios)).not.toMatch(/\d/)
    expect(allText(copy.about)).not.toMatch(/\d/)
  })
})
