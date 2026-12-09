/**
 * 页面上的展示文案。改字只改这里，不需要动组件。
 *
 * 文案面向各行各业，不针对某一个行业；只写已经确认的事实：
 * 不出现成员名单、虚构的成员、客户评价、新闻、融资数字或价格；
 * 试点周期、节时目标这类数字如果将来要写，必须标注为拟议方案。
 */

import type { PageId } from '../lib/routes.ts'

export interface NavLink {
  /** 指向哪个页面，地址见 src/lib/routes.ts。 */
  page: PageId
  label: string
}

export const nav = {
  links: [
    { page: 'scenarios', label: '适用场景' },
    { page: 'services', label: '共建服务' },
    { page: 'research', label: '技术与研究' },
    { page: 'about', label: '关于我们' },
  ] satisfies NavLink[],
  cta: { page: 'contact', label: '洽谈试点' } satisfies NavLink,
  ariaLabel: '主导航',
  homeLabel: '回到首页',
  skipToContent: '跳到主要内容',
  menuOpen: '菜单',
  menuClose: '收起',
}

/** 模型社区是另一个站点，入口都在新标签页打开；地址在 src/config/site.ts 的 communityUrl。 */
export const community = {
  label: '模型社区',
  enter: '进入模型社区',
  /** 读屏软件在链接名后面读出来，提示会打开新标签页。 */
  newTab: '（在新标签页打开）',
  eyebrow: '模型社区',
  title: (brandName: string) => `${brandName} 小模型社区`,
  body: '公开的小模型仓库，可以按任务、格式和许可证查找。每个仓库都有许可证、模型卡和经过校验的权重文件。',
}

/** 各页在浏览器标签上的名字；首页用 src/config/site.ts 里的 pageTitle。 */
export const pageNames: Record<Exclude<PageId, 'home'>, string> = {
  scenarios: '适用场景',
  services: '共建服务',
  research: '技术与研究',
  about: '关于我们',
  contact: '洽谈试点',
}

export const hero = {
  /** 标题按词组分成两段，窄屏只会在两段之间换行。 */
  titleParts: ['把智能，', '握在自己手里。'],
  lead: '为各行各业的专业团队，开发在本地运行的行业小模型。',
  primary: { label: '了解 Damox', page: 'about' } satisfies NavLink,
  /** 首屏画面（一把悬着的剑）的文字说明，给读屏软件和无法显示动画的情况用。 */
  visualLabel: '一把用细线悬着的剑，剑尖朝下。',
}

/**
 * 首页首屏往下的三段叙事，配合画面：剑悬着 → 拆成几个小模型 → 小模型连成网络。
 * 事实部分只用已经确认的内容；「规划」二字不要去掉，这部分能力还没有做出来。
 */
export const story = {
  beats: (brandName: string) => [
    {
      eyebrow: '名字的由来',
      title: '达摩克利斯之剑',
      body: `${brandName} 的名字取自这把剑。传说里，它用一根马鬃悬在王座上方，坐在下面的人只能仰头看着。我们想把它取下来，交到使用者自己手里。`,
    },
    {
      eyebrow: '行业小模型',
      title: '把一把剑，拆成许多个小模型',
      body: '我们为一类具体的工作训练一个专用的小模型，让它熟悉这个行业的材料和判断依据，并且能在你自己的设备上运行。',
    },
    {
      eyebrow: '本地协作',
      title: '从悬在头顶，到握在手里',
      body: '规划由电脑或内部服务器处理整批材料，手机负责查看与确认。资料不必离开本地，每个结论都能回到原始材料，最后由人确认。',
    },
  ],
}

export const scenarios = {
  eyebrow: '适用场景',
  title: '不限行业，看的是工作本身',
  lead: '一类工作只要材料多、结论要有出处、资料又不便外传，就适合共建。下面是几个行业里的例子。',
  exampleLabel: '例如',
  items: [
    { name: '法律与财税', examples: '合同审查、问询答复、尽职调查' },
    { name: '金融与保险', examples: '授信资料审核、理赔材料核对' },
    { name: '制造与供应链', examples: '质检记录核对、供应商资质审核' },
    { name: '零售与电商', examples: '售后工单处理、订单与物流核对' },
    { name: '医疗与健康', examples: '病历文书质控、医保材料核对' },
    { name: '各行业的内部职能', examples: '付款核对、报销审核、合同台账' },
  ],
  note: '以上为举例，用来说明哪些工作适合共建，不代表已有客户或已上线的产品。没有列出的行业同样可以聊。',
}

export const services = {
  eyebrow: '共建服务',
  title: '与你的团队共同完成一个试点',
  lead: '三项服务，每一项都有明确的交付物。',
  proposalTag: '拟议方案',
  proposalNote: '以上为拟议方案，具体安排在共建前与合作团队共同确定。',
  deliverableLabel: '交付',
  items: [
    {
      title: '梳理业务与验收标准',
      body: '与业务负责人回看一类高频工作，明确材料、复核步骤及基线耗时。',
      deliverable: '业务清单和验收表',
    },
    {
      title: '部署本地工作台',
      body: '在约定设备上接通文档解析、出处定位与草稿审阅。',
      deliverable: '可试用版本，使用者可以从草稿跳回原文',
    },
    {
      title: '用独立样本验证效果',
      body: '对比现有流程与工作台，记录包含返工在内的人工时间、关键遗漏和单件成本。',
      deliverable: '试点评估报告',
    },
  ],
}

export const research = {
  eyebrow: '技术与研究',
  title: '我们研究什么',
  lead: '长期方向包括专业任务训练、本地推理与智能体协作。',
  items: [
    {
      title: '专业小模型训练',
      body: '从业务专家确认的“事项、依据、缺失材料”关系中构造样本，比较专项训练前后的表现。',
    },
    {
      title: '本地推理与设备协作',
      body: '规划由电脑或内部服务器处理整批材料，手机提供授权范围内的导入、查看与确认。',
    },
    {
      title: '从复核中持续学习',
      body: '事实修改写回对应任务，写作偏好更新模板。获授权且经过审核的共性错误进入候选训练集，新模型通过独立评测后发布。',
    },
  ],
}

/**
 * 关于我们：公司自己写的一段话，原样使用，不要改写。
 * 每一段由若干片段组成，strong 的片段在页面上加重显示。
 */
export const about = {
  title: '关于我们',
  paragraphs: (brandName: string): Array<Array<{ text: string; strong?: boolean }>> => [
    [
      {
        text: `${brandName} 的名字源于达摩克利斯之剑。AGI 的达摩克利斯之剑始终悬在我们头顶。我们选择这个名字，是因为我们希望，模型的能力最终能握在每个人手里。`,
      },
    ],
    [
      { text: '我们的第一性原则很简单：' },
      { text: '让每个人都能拥有自己的 AI 模型。', strong: true },
      { text: '它能在你的设备上运行，按你的方式做事。你决定它可以读取哪些资料、替你完成哪些工作，也决定什么时候让它停下。' },
    ],
    [
      {
        text: `模型跑分衡量的是表现，商业竞赛关心的是输赢。我们更在意一个朴素的问题：当一个人真正需要这项能力时，他能不能把模型带走，用在自己的事情上？${brandName} 从一个个具体的任务做起，把专业能力做进足够小的模型，让更多人用得起、用得好，也握得住。`,
      },
    ],
  ],
  /** 落款：品牌名后面跟的那句话。 */
  sign: '智能在你手中。',
}

export const contact = {
  eyebrow: '合作',
  title: '从你们的一类重复工作开始',
  lead: '告诉我们哪类工作最费时间，以及资料需要在哪些设备上处理。',
  privacyNote: '摘要只在你的浏览器里生成，不会上传到任何服务器。',
  form: {
    title: '准备试点需求',
    industry: {
      legend: '所在行业',
      options: ['法律与财税', '金融与保险', '制造与供应链', '零售与电商', '医疗与健康', '其他行业'],
    },
    environments: {
      legend: '部署环境',
      hint: '资料需要在哪些设备上处理，可多选；还没确定可以不选。',
      options: ['办公电脑', '内部服务器', '手机查看与确认'],
    },
    goal: {
      label: '一句目标',
      placeholder: '例如：核对材料时，不用再来回翻找原文',
      maxLength: 80,
    },
    preview: '摘要预览',
    previewAria: '需求摘要全文',
    copy: '复制需求摘要',
    copied: '已复制',
    copiedDetail: (brandName: string) => `已复制。发给与你对接的 ${brandName} 成员即可。`,
    copiedDetailWithEmail: '已复制。可以粘贴到邮件或其他聊天工具里发送。',
    copyFailed: '浏览器没有允许自动复制。上面的摘要已全部选中，请手动复制。',
    channelNote: (brandName: string) => `官网暂未开放在线提交。复制后，发给与你对接的 ${brandName} 成员。`,
  },
  summary: {
    heading: '【试点需求摘要】',
    industry: '所在行业',
    environments: '部署环境',
    goal: '一句目标',
    emptyIndustry: '尚未选择',
    emptyEnvironments: '尚未确定',
    emptyGoal: '（未填写）',
    footer: (brandName: string) => `—— 在 ${brandName} 官网生成，内容未经网络提交`,
  },
  email: {
    title: '联系邮箱',
    copy: '复制邮箱',
    copied: '已复制',
    copyFailed: '浏览器没有允许自动复制。邮箱地址已选中，请手动复制。',
    openDraft: '打开邮件草稿',
    draftNote: '邮件草稿会带上你填写的需求摘要，由你确认后发送。如果没有弹出邮件客户端，请复制邮箱地址手动发送。',
    /** 还没选行业时，主题只写「试点需求」。 */
    subject: (industry: string) => (industry ? `试点需求：${industry}` : '试点需求'),
  },
}

export const footer = {
  navLabel: '页脚导航',
  icpLink: 'https://beian.miit.gov.cn/',
}
