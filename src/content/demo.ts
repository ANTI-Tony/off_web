/**
 * 产品演示的全部数据：虚构材料、核对事项、结论草稿。
 *
 * 示例选的是各行业都会遇到的一件事：核对一笔服务费付款。
 *
 * 演示只在浏览器里运行，不读文件、不调用任何接口。
 * 草稿里的页码不手写，统一从材料的 page 字段生成；
 * 草稿里出现的金额和日期必须能在所引用材料的摘录里找到（见 demo.test.ts）。
 */

export type DocId = 'contract' | 'bank' | 'email' | 'acceptance'
export type IssueId = 'A' | 'B'

export interface DemoDocument {
  id: DocId
  /** 材料编号。材料卡和草稿里的引用编号共用这一个数字。 */
  no: number
  title: string
  page: number
  /** 固定摘录。 */
  excerpt: string
  /** 只在点击「加入示例验收单」后才出现在材料清单里。 */
  supplemental?: boolean
}

export const documents: Record<DocId, DemoDocument> = {
  contract: {
    id: 'contract',
    no: 1,
    title: '服务合同',
    page: 4,
    excerpt: '乙方提供系统实施咨询服务，服务费 80,000 元。',
  },
  bank: {
    id: 'bank',
    no: 2,
    title: '银行流水',
    page: 2,
    excerpt: '4 月 12 日向乙方支付 80,000 元，摘要为咨询服务费。',
  },
  email: {
    id: 'email',
    no: 3,
    title: '经办人说明邮件',
    page: 1,
    excerpt: '经办人称款项于 4 月 10 日付出，项目已经交付。',
  },
  acceptance: {
    id: 'acceptance',
    no: 4,
    title: '验收单',
    page: 1,
    excerpt: '项目于 4 月 18 日完成交付，双方代表已签收。',
    supplemental: true,
  },
}

/** 材料在清单里的固定顺序。 */
export const documentOrder: readonly DocId[] = ['contract', 'bank', 'email', 'acceptance']

/** 「服务合同 · 第 4 页」这样的出处写法，页码始终取自材料数据。 */
export function sourceLabel(doc: DemoDocument): string {
  return `${doc.title} · 第 ${doc.page} 页`
}

/**
 * 一份材料在某个事项里的角色。
 * support：支持结论的材料；statement：只是经办人的陈述，还需要其他材料佐证。
 * 没有出现在事项 evidence 里的材料，一律显示为「本事项未引用」。
 */
export type EvidenceRole = 'support' | 'statement'

export const roleLabels: Record<EvidenceRole | 'unused', string> = {
  support: '支持材料',
  statement: '经办人陈述',
  unused: '本事项未引用',
}

export interface EvidenceUse {
  docId: DocId
  role: EvidenceRole
  /** 这份材料在本事项里说明什么。 */
  purpose: string
  /** 摘录里要高亮的原文片段，必须是摘录的子串。 */
  highlights: string[]
}

/** 草稿的一段文字。带 cite 时，这段文字后面跟一个可点击的引用编号。 */
export interface DraftSegment {
  text: string
  cite?: DocId
}

export type StatusKind = 'gap' | 'review' | 'conflict'

export interface ComparisonRow {
  docId: DocId
  /** 这个日期的性质，例如「经办人陈述」。 */
  nature: string
  value: string
}

export interface IssueView {
  status: {
    kind: StatusKind
    /** 状态一律用文字表达，颜色只是辅助。 */
    label: string
    detail: string
  }
  /** 本事项引用的材料，按在草稿里出现的先后排列。 */
  evidence: EvidenceUse[]
  draft: DraftSegment[]
  /** 尚缺的信息。 */
  gaps: string[]
  /** 需要并列对照的数据（事项 B 的两个日期）。 */
  comparison?: {
    caption: string
    rows: ComparisonRow[]
  }
  /** 对当前状态的补充说明。 */
  note?: string
}

export interface DemoIssue {
  id: IssueId
  label: string
  question: string
  /** 只有前三份材料时的视图。 */
  base: IssueView
  /** 加入示例验收单之后的视图。 */
  withAcceptance: IssueView
}

const contractForService: EvidenceUse = {
  docId: 'contract',
  role: 'support',
  purpose: '服务内容与金额',
  highlights: ['系统实施咨询服务', '服务费 80,000 元'],
}

const bankForAmount: EvidenceUse = {
  docId: 'bank',
  role: 'support',
  purpose: '付款金额与摘要',
  highlights: ['支付 80,000 元', '咨询服务费'],
}

const paymentDateView: IssueView = {
  status: {
    kind: 'conflict',
    label: '日期待核对',
    detail: '经办人陈述与流水记载的付款日期不一致',
  },
  evidence: [
    {
      docId: 'email',
      role: 'statement',
      purpose: '经办人陈述的付款日期',
      highlights: ['4 月 10 日'],
    },
    {
      docId: 'bank',
      role: 'support',
      purpose: '流水记载的付款日期',
      highlights: ['4 月 12 日'],
    },
  ],
  draft: [
    { text: '经办人说明称款项于 4 月 10 日付出', cite: 'email' },
    { text: '，银行流水记载 4 月 12 日支付', cite: 'bank' },
    { text: '。两个日期不一致，待核对后再下结论。' },
  ],
  comparison: {
    caption: '付款日期对照',
    rows: [
      { docId: 'email', nature: '经办人陈述', value: '4 月 10 日' },
      { docId: 'bank', nature: '流水记载', value: '4 月 12 日' },
    ],
  },
  gaps: ['实际付款日期：需向经办人核对以哪一个日期为准。'],
}

export const issues: Record<IssueId, DemoIssue> = {
  A: {
    id: 'A',
    label: '事项 A',
    question: '这笔付款对应什么服务？',
    base: {
      status: {
        kind: 'gap',
        label: '待补验收记录',
        detail: '交付情况目前只有经办人陈述',
      },
      evidence: [
        contractForService,
        bankForAmount,
        {
          docId: 'email',
          role: 'statement',
          purpose: '交付情况，仅为经办人陈述',
          highlights: ['项目已经交付'],
        },
      ],
      draft: [
        { text: '合同约定系统实施咨询服务', cite: 'contract' },
        { text: '，流水记载支付 80,000 元', cite: 'bank' },
        { text: '。现有材料中，交付情况仅见经办人陈述', cite: 'email' },
        { text: '，待补验收记录。' },
      ],
      gaps: ['验收记录：交付情况仅见经办人陈述，还没有双方签收的验收材料。'],
    },
    withAcceptance: {
      status: {
        kind: 'review',
        label: '待人工复核',
        detail: '交付情况已有验收单支持',
      },
      evidence: [
        contractForService,
        bankForAmount,
        {
          docId: 'acceptance',
          role: 'support',
          purpose: '交付情况',
          highlights: ['4 月 18 日完成交付', '双方代表已签收'],
        },
      ],
      draft: [
        { text: '合同约定系统实施咨询服务', cite: 'contract' },
        { text: '，流水记载支付 80,000 元', cite: 'bank' },
        { text: '。验收单记载项目于 4 月 18 日完成交付，双方代表已签收', cite: 'acceptance' },
        { text: '。' },
      ],
      gaps: [],
      note: '交付情况改由验收单支持，草稿等待人工复核。',
    },
  },
  B: {
    id: 'B',
    label: '事项 B',
    question: '实际付款日期是否一致？',
    base: paymentDateView,
    withAcceptance: {
      ...paymentDateView,
      note: '验收单记载的是交付日期（4 月 18 日），不涉及付款日期，这项冲突仍待核对。',
    },
  },
}

export const issueOrder: readonly IssueId[] = ['A', 'B']

/** 演示界面上的固定文字。 */
export const demoText = {
  frameLabel: '材料核对演示',
  caseTitle: '示例任务：核对一笔咨询服务费付款',
  columns: {
    issues: '核对事项',
    materials: '原始材料',
    draft: '结论草稿',
  },
  materialCount: (n: number) => `共 ${n} 份`,
  materialNo: (n: number) => `材料 ${n}`,
  currentIssue: '当前查看',
  statusPrefix: '状态：',
  purposePrefix: '本事项用途：',
  supplementalTag: '示例补充',
  located: '已定位',
  backToDraft: '返回草稿',
  references: '引用',
  locateAction: '定位原文',
  gaps: '尚缺的信息',
  noGaps: '本事项暂无待补材料。',
  disclaimer: '示例草稿。实际使用时，结论需经人工确认。',
  comparisonHeaders: { source: '出处', nature: '性质', value: '日期' },
  supplement: {
    pendingTitle: '可补充的验收单 · 第 1 页',
    pendingBody: '加入后，看交付情况和引用怎样更新。',
    addedTitle: '示例验收单已加入',
    addedBody: '已列为材料 4，不会重复添加。',
    add: '加入示例验收单',
    added: '已加入示例验收单',
  },
  reset: '重置演示',
  hint: '点选一个事项，或点击草稿里的引用编号，定位对应的原文摘录。',
  citeAria: (no: number, source: string) => `引用 ${no}：${source}，定位原文`,
}

/** 每次操作后的文字提示，同时提供给读屏软件。 */
export const notices = {
  issueSelected: (issue: DemoIssue) => `已切换到${issue.label}：${issue.question}`,
  issueAlreadySelected: (issue: DemoIssue) => `正在查看${issue.label}。`,
  acceptanceAddedA: '已加入示例验收单，材料增至 4 份。交付情况已更新，草稿待人工复核。',
  acceptanceAddedB: '已加入示例验收单，材料增至 4 份。付款日期的冲突不受影响，仍待核对。',
  acceptanceAlreadyAdded: '示例验收单已在材料中，没有重复添加。',
  located: (doc: DemoDocument) => `已定位到材料 ${doc.no}：${sourceLabel(doc)}。`,
  reset: '演示已重置为初始状态。',
}
