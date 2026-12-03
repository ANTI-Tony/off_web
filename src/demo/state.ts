import {
  documentOrder,
  documents,
  issues,
  notices,
  type DemoDocument,
  type DocId,
  type EvidenceUse,
  type IssueId,
  type IssueView,
} from '../content/demo.ts'

/**
 * 演示的全部状态。逻辑是纯函数，方便单独测试。
 *
 * 验收单是否加入用一个布尔值表示，所以无论点多少次都只会有一份。
 */
export interface DemoState {
  issueId: IssueId
  acceptanceAdded: boolean
  /** 点击引用后被定位的材料。 */
  locatedDocId: DocId | null
  /** 最近一次操作的文字提示。id 每次递增，相同文字也能重新播报。 */
  notice: { id: number; text: string }
}

export type DemoAction =
  | { type: 'selectIssue'; issueId: IssueId }
  | { type: 'addAcceptance' }
  | { type: 'locate'; docId: DocId }
  | { type: 'reset' }

export const initialDemoState: DemoState = {
  issueId: 'A',
  acceptanceAdded: false,
  locatedDocId: null,
  notice: { id: 0, text: '' },
}

function withNotice(state: DemoState, text: string): DemoState {
  return { ...state, notice: { id: state.notice.id + 1, text } }
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case 'selectIssue': {
      const issue = issues[action.issueId]
      if (action.issueId === state.issueId) {
        return withNotice(state, notices.issueAlreadySelected(issue))
      }
      return withNotice(
        { ...state, issueId: action.issueId, locatedDocId: null },
        notices.issueSelected(issue),
      )
    }
    case 'addAcceptance': {
      if (state.acceptanceAdded) {
        return withNotice(state, notices.acceptanceAlreadyAdded)
      }
      const next = { ...state, acceptanceAdded: true }
      // 加入验收单后，事项 A 不再引用客户邮件；如果此前定位在一份不再被引用的材料上，取消定位。
      const stillCited = selectView(next).evidence.some((use) => use.docId === state.locatedDocId)
      return withNotice(
        { ...next, locatedDocId: stillCited ? state.locatedDocId : null },
        state.issueId === 'A' ? notices.acceptanceAddedA : notices.acceptanceAddedB,
      )
    }
    case 'locate': {
      if (!isCited(state, action.docId)) return state
      return withNotice(
        { ...state, locatedDocId: action.docId },
        notices.located(documents[action.docId]),
      )
    }
    case 'reset':
      // 提示编号接着往上数，这样连续两次重置也会各播报一次。
      return withNotice({ ...initialDemoState, notice: state.notice }, notices.reset)
  }
}

/** 当前事项在当前案卷状态下的视图。 */
export function selectView(state: Pick<DemoState, 'issueId' | 'acceptanceAdded'>): IssueView {
  const issue = issues[state.issueId]
  return state.acceptanceAdded ? issue.withAcceptance : issue.base
}

/** 某个事项在当前案卷状态下的状态文字，用在事项列表里。 */
export function selectIssueStatus(issueId: IssueId, acceptanceAdded: boolean): IssueView['status'] {
  return selectView({ issueId, acceptanceAdded }).status
}

/** 案卷里当前可见的材料：前三份固定，验收单加入后才出现。 */
export function selectDocuments(state: Pick<DemoState, 'acceptanceAdded'>): DemoDocument[] {
  return documentOrder
    .map((id) => documents[id])
    .filter((doc) => !doc.supplemental || state.acceptanceAdded)
}

/** 一份材料在当前事项里的用途；未被引用时返回 undefined。 */
export function selectEvidenceUse(
  state: Pick<DemoState, 'issueId' | 'acceptanceAdded'>,
  docId: DocId,
): EvidenceUse | undefined {
  return selectView(state).evidence.find((use) => use.docId === docId)
}

function isCited(state: DemoState, docId: DocId): boolean {
  return selectEvidenceUse(state, docId) !== undefined
}

/** 是否处在初始状态（不比较提示文字）。 */
export function isInitialState(state: DemoState): boolean {
  return (
    state.issueId === initialDemoState.issueId &&
    state.acceptanceAdded === initialDemoState.acceptanceAdded &&
    state.locatedDocId === initialDemoState.locatedDocId
  )
}

/** 草稿的纯文字（不含引用编号）。 */
export function draftPlainText(view: IssueView): string {
  return view.draft.map((segment) => segment.text).join('')
}
