/**
 * 页面上的展示文案。改字只改这里，不需要动组件。
 *
 * 文案面向各行各业，不针对某一个行业；只写已经确认的事实：
 * 不出现个人姓名、虚构的成员、客户评价、新闻、融资数字或价格；
 * 试点周期、节时目标这类数字如果将来要写，必须标注为拟议方案。
 */

export interface NavLink {
  id: string
  label: string
}

export const nav = {
  links: [
    { id: 'demo', label: '产品演示' },
    { id: 'scenarios', label: '适用场景' },
    { id: 'services', label: '共建服务' },
    { id: 'research', label: '技术与研究' },
    { id: 'team', label: '团队' },
  ] satisfies NavLink[],
  cta: { id: 'contact', label: '洽谈试点' } satisfies NavLink,
  ariaLabel: '主导航',
  homeLabel: '回到首页',
  skipToContent: '跳到主要内容',
  menuOpen: '菜单',
  menuClose: '收起',
}

/** 导航高亮用到的区块顺序。 */
export const sectionIds: readonly string[] = ['demo', 'scenarios', 'services', 'research', 'team', 'contact']

export const hero = {
  /** 标题按词组分成两段，窄屏只会在两段之间换行。 */
  titleParts: ['让专业 AI', '在你的设备上工作。'],
  lead: '我们为各行各业的专业团队开发在本地运行的行业小模型。从你们的一类重复工作开始，帮团队找到支持结论的材料，并看清还缺哪一份依据。',
  primary: { label: '体验材料核对', target: 'demo' },
  secondary: { label: '查看共建方案', target: 'services' },
  note: '演示使用虚构材料，在浏览器内运行，无需账号，也不上传文件。',
  preview: {
    stateLabel: '初始状态',
    draftLabel: '结论草稿',
    annotationLabel: '批注',
    annotation: '交付情况仅见经办人陈述，待补验收记录。',
    enter: '进入完整演示',
    ariaLabel: '演示预览（初始状态）',
  },
}

export const demoSection = {
  eyebrow: '产品演示',
  title: '一个问题，对应哪些材料？',
  lead: '选择一个事项，查看支持材料、尚缺的信息和待人工确认的结论。',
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

export const team = {
  eyebrow: '关于我们',
  title: '团队',
  /**
   * 团队介绍：一段话，先说我们来自哪里，再说做这件事的目的。不写个人姓名。
   * 「来自」只用了已经确认的背景；要补充学校、城市或人数，直接改这里。
   */
  origin: '我们是来自大模型研究与工程领域的团队，研究方向是大模型推理效率与计算分配，项目经历涵盖 OCR 文档处理和移动端开发。',
  purpose: (brandName: string) =>
    `创办 ${brandName} 的目的，是把智能交到使用者自己手里：让各行各业的团队在自己的设备上用上懂本行业的小模型，资料不必离开本地，每个结论都能回到原始材料，最后由人确认。`,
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
  demoDisclaimer: '官网演示使用虚构材料，不处理任何真实业务材料。',
  projectLine: (tagline: string, status: string) => `${tagline} · ${status}`,
  icpLink: 'https://beian.miit.gov.cn/',
}
