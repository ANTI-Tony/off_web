/**
 * 页面上的展示文案。改字只改这里，不需要动组件。
 *
 * 文案只写已经确认的事实：不出现虚构的成员、客户评价、新闻、融资数字或价格；
 * 试点周期、节时目标这类数字如果将来要写，必须标注为拟议方案。
 */

export interface NavLink {
  id: string
  label: string
}

export const nav = {
  links: [
    { id: 'demo', label: '产品演示' },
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
export const sectionIds: readonly string[] = ['demo', 'services', 'research', 'team', 'contact']

export const hero = {
  eyebrow: '首个拟共建项目 · 税务案件工作台',
  /** 标题按词组分成两段，窄屏只会在两段之间换行。 */
  titleParts: ['让专业 AI', '在你的设备上工作。'],
  lead: '我们为专业团队开发本地运行的行业小模型。首个税务案件工作台从一封问询函开始，帮律师找到支持答复的材料，并看清还缺哪一份证据。',
  primary: { label: '体验案件核对', target: 'demo' },
  secondary: { label: '查看共建方案', target: 'services' },
  note: '演示使用虚构材料，在浏览器内运行，无需账号，也不上传文件。',
  preview: {
    stateLabel: '初始状态',
    draftLabel: '答复草稿',
    annotationLabel: '批注',
    annotation: '交付情况仅见客户陈述，待补验收记录。',
    enter: '进入完整演示',
    ariaLabel: '演示预览（初始状态）',
  },
}

export const demoSection = {
  eyebrow: '产品演示',
  title: '一项税务问询，对应哪些证据？',
  lead: '选择一个事项，查看支持材料、尚缺的信息和待律师确认的答复。',
}

export const services = {
  eyebrow: '共建服务',
  title: '与律所共同完成一个试点',
  lead: '三项服务，每一项都有明确的交付物。',
  proposalTag: '拟议方案',
  proposalNote: '以上为拟议方案，具体安排在共建前与律所共同确定。',
  deliverableLabel: '交付',
  items: [
    {
      title: '梳理业务与验收标准',
      body: '与律师回看一类高频案件，明确材料、复核步骤及基线耗时。',
      deliverable: '业务清单和验收表',
    },
    {
      title: '部署本地工作台',
      body: '在约定设备上接通文档解析、证据定位与草稿审阅。',
      deliverable: '可试用版本，律师可以从草稿跳回原文',
    },
    {
      title: '用独立案件验证效果',
      body: '对比现有流程与工作台，记录包含返工在内的人工时间、关键遗漏和每案成本。',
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
      body: '从律师确认的“问询事项、证据、缺失材料”关系中构造样本，比较专项训练前后的表现。',
    },
    {
      title: '本地推理与设备协作',
      body: '规划由电脑或所内服务器处理整案材料，手机提供授权范围内的导入、查看与确认。',
    },
    {
      title: '从复核中持续学习',
      body: '案件事实修改写回案件，写作偏好更新模板。获授权且经过审核的共性错误进入候选训练集，新模型通过独立评测后发布。',
    },
  ],
}

export const team = {
  eyebrow: '背景与分工',
  title: '团队',
  members: [
    {
      name: 'Jingbo Wen',
      initials: 'JW',
      role: '项目发起人',
      facts: [
        { label: '分工', value: '负责模型与工程。' },
        { label: '研究方向', value: '大模型推理效率与计算分配。' },
        { label: '项目经历', value: '涵盖 OCR 文档处理和移动端开发。' },
      ],
    },
  ],
}

export const contact = {
  eyebrow: '合作',
  title: '从贵所的一类重复工作开始',
  lead: '告诉我们哪类问询最费时间，以及案件资料需要在哪些设备上处理。',
  privacyNote: '摘要只在你的浏览器里生成，不会上传到任何服务器。',
  form: {
    title: '准备试点需求',
    businessType: {
      legend: '业务类型',
      options: ['税务问询答复', '税务稽查应对', '税务尽职调查', '其他'],
    },
    environments: {
      legend: '部署环境',
      hint: '案件资料需要在哪些设备上处理，可多选；还没确定可以不选。',
      options: ['律师电脑', '所内服务器', '手机查看与确认'],
    },
    goal: {
      label: '一句目标',
      placeholder: '例如：答复问询时，不用再来回翻找材料',
      maxLength: 80,
    },
    preview: '摘要预览',
    previewAria: '需求摘要全文',
    copy: '复制需求摘要',
    copied: '已复制',
    copiedDetail: '已复制。发给与你对接的知序科技成员即可。',
    copiedDetailWithEmail: '已复制。可以粘贴到邮件或其他聊天工具里发送。',
    copyFailed: '浏览器没有允许自动复制。上面的摘要已全部选中，请手动复制。',
    channelNote: '官网暂未开放在线提交。复制后，发给与你对接的知序科技成员。',
  },
  summary: {
    heading: '【试点需求摘要】',
    businessType: '业务类型',
    environments: '部署环境',
    goal: '一句目标',
    emptyEnvironments: '尚未确定',
    emptyGoal: '（未填写）',
    footer: (brandName: string) => `—— 在${brandName}官网生成，内容未经网络提交`,
  },
  email: {
    title: '联系邮箱',
    copy: '复制邮箱',
    copied: '已复制',
    copyFailed: '浏览器没有允许自动复制。邮箱地址已选中，请手动复制。',
    openDraft: '打开邮件草稿',
    draftNote: '邮件草稿会带上你填写的需求摘要，由你确认后发送。如果没有弹出邮件客户端，请复制邮箱地址手动发送。',
    subject: (businessType: string) => `试点需求：${businessType}`,
  },
}

export const footer = {
  navLabel: '页脚导航',
  demoDisclaimer: '官网演示使用虚构材料，不处理真实案件材料。',
  projectLine: (status: string) => `税务案件工作台 · ${status}`,
  icpLink: 'https://beian.miit.gov.cn/',
}
