import { describe, expect, it } from 'vitest'
import { documents, notices, type DocId } from '../content/demo.ts'
import {
  demoReducer,
  draftPlainText,
  initialDemoState,
  isInitialState,
  selectDocuments,
  selectEvidenceUse,
  selectIssueStatus,
  selectView,
  type DemoAction,
  type DemoState,
} from './state.ts'

function run(actions: DemoAction[], from: DemoState = initialDemoState): DemoState {
  return actions.reduce(demoReducer, from)
}

const citedIds = (state: DemoState): DocId[] => selectView(state).evidence.map((use) => use.docId)
const visibleIds = (state: DemoState): DocId[] => selectDocuments(state).map((doc) => doc.id)

describe('初始状态', () => {
  it('默认选中事项 A，共有三份材料', () => {
    expect(initialDemoState.issueId).toBe('A')
    expect(visibleIds(initialDemoState)).toEqual(['contract', 'bank', 'email'])
    expect(isInitialState(initialDemoState)).toBe(true)
  })

  it('事项 A 的草稿与预期一字不差', () => {
    expect(draftPlainText(selectView(initialDemoState))).toBe(
      '合同约定系统实施咨询服务，流水记载支付 80,000 元。现有材料中，交付情况仅见经办人陈述，待补验收记录。',
    )
  })

  it('事项 A 以合同和流水为支持材料，经办人邮件只算陈述', () => {
    const view = selectView(initialDemoState)
    const supporting = view.evidence.filter((use) => use.role === 'support').map((use) => use.docId)
    expect(supporting).toEqual(['contract', 'bank'])
    expect(selectEvidenceUse(initialDemoState, 'email')?.role).toBe('statement')
    expect(view.status.label).toBe('待补验收记录')
    expect(view.gaps).toHaveLength(1)
  })
})

describe('切换事项', () => {
  it('事项 B 引用邮件和流水，并列两个日期，标记日期待核对', () => {
    const state = run([{ type: 'selectIssue', issueId: 'B' }])
    const view = selectView(state)
    expect(citedIds(state)).toEqual(['email', 'bank'])
    expect(selectEvidenceUse(state, 'contract')).toBeUndefined()
    expect(draftPlainText(view)).toContain('4 月 10 日')
    expect(draftPlainText(view)).toContain('4 月 12 日')
    expect(view.status.label).toBe('日期待核对')
    expect(view.comparison?.rows.map((row) => row.value)).toEqual(['4 月 10 日', '4 月 12 日'])
  })

  it('同一份流水在两个事项里高亮的片段不同', () => {
    const inA = selectEvidenceUse(initialDemoState, 'bank')?.highlights
    const inB = selectEvidenceUse({ issueId: 'B', acceptanceAdded: false }, 'bank')?.highlights
    expect(inA).toContain('支付 80,000 元')
    expect(inB).toEqual(['4 月 12 日'])
  })

  it('切换事项会取消之前的定位', () => {
    const state = run([
      { type: 'locate', docId: 'bank' },
      { type: 'selectIssue', issueId: 'B' },
    ])
    expect(state.locatedDocId).toBeNull()
  })

  it('再次点击当前事项不改变状态，但仍给出文字提示', () => {
    const state = run([{ type: 'selectIssue', issueId: 'A' }])
    expect(isInitialState(state)).toBe(true)
    expect(state.notice.text).not.toBe('')
  })
})

describe('引用定位', () => {
  it('定位到被引用的材料', () => {
    const state = run([{ type: 'locate', docId: 'contract' }])
    expect(state.locatedDocId).toBe('contract')
    expect(state.notice.text).toBe(notices.located(documents.contract))
  })

  it('本事项没有引用的材料不能被定位', () => {
    const state = run([
      { type: 'selectIssue', issueId: 'B' },
      { type: 'locate', docId: 'contract' },
    ])
    expect(state.locatedDocId).toBeNull()
  })
})

describe('加入示例验收单', () => {
  const added = run([{ type: 'addAcceptance' }])

  it('出现第 4 份材料', () => {
    expect(visibleIds(added)).toEqual(['contract', 'bank', 'email', 'acceptance'])
  })

  it('事项 A 的交付情况和引用更新，状态变为待人工复核', () => {
    const view = selectView(added)
    expect(citedIds(added)).toEqual(['contract', 'bank', 'acceptance'])
    expect(view.status.label).toBe('待人工复核')
    expect(view.gaps).toEqual([])
    expect(draftPlainText(view)).toBe(
      '合同约定系统实施咨询服务，流水记载支付 80,000 元。验收单记载项目于 4 月 18 日完成交付，双方代表已签收。',
    )
  })

  it('只影响交付证据：合同和流水的部分一字未动', () => {
    const before = selectView(initialDemoState)
    const after = selectView(added)
    expect(after.draft.slice(0, 2)).toEqual(before.draft.slice(0, 2))
    expect(after.evidence.slice(0, 2)).toEqual(before.evidence.slice(0, 2))
  })

  it('再次点击不会重复添加', () => {
    const twice = run([{ type: 'addAcceptance' }, { type: 'addAcceptance' }], added)
    expect(visibleIds(twice)).toEqual(['contract', 'bank', 'email', 'acceptance'])
    expect(twice.acceptanceAdded).toBe(true)
    expect(twice.notice.text).toBe(notices.acceptanceAlreadyAdded)
  })

  it('事项 B 的冲突保留：引用、草稿、对照和状态都不变', () => {
    const before = selectView({ issueId: 'B', acceptanceAdded: false })
    const after = selectView({ issueId: 'B', acceptanceAdded: true })
    expect(after.draft).toEqual(before.draft)
    expect(after.evidence).toEqual(before.evidence)
    expect(after.comparison).toEqual(before.comparison)
    expect(after.status).toEqual(before.status)
    expect(after.gaps).toEqual(before.gaps)
    expect(selectIssueStatus('B', true).label).toBe('日期待核对')
  })

  it('在事项 B 里加入验收单，验收单显示为本事项未引用', () => {
    const state = run([{ type: 'selectIssue', issueId: 'B' }, { type: 'addAcceptance' }])
    expect(visibleIds(state)).toContain('acceptance')
    expect(selectEvidenceUse(state, 'acceptance')).toBeUndefined()
    expect(state.notice.text).toBe(notices.acceptanceAddedB)
  })

  it('定位在经办人邮件上时加入验收单，定位随引用一起取消', () => {
    const state = run([{ type: 'locate', docId: 'email' }, { type: 'addAcceptance' }])
    expect(state.locatedDocId).toBeNull()
  })

  it('定位在合同上时加入验收单，定位保留', () => {
    const state = run([{ type: 'locate', docId: 'contract' }, { type: 'addAcceptance' }])
    expect(state.locatedDocId).toBe('contract')
  })
})

describe('重置演示', () => {
  it('从任意状态恢复到初始状态', () => {
    const state = run([
      { type: 'selectIssue', issueId: 'B' },
      { type: 'addAcceptance' },
      { type: 'locate', docId: 'bank' },
      { type: 'reset' },
    ])
    expect(isInitialState(state)).toBe(true)
    expect(visibleIds(state)).toEqual(['contract', 'bank', 'email'])
    expect(selectView(state)).toEqual(selectView(initialDemoState))
    expect(state.notice.text).toBe(notices.reset)
  })

  it('已经在初始状态时点击重置，也会给出提示', () => {
    const state = run([{ type: 'reset' }])
    expect(isInitialState(state)).toBe(true)
    expect(state.notice.id).toBeGreaterThan(initialDemoState.notice.id)
  })
})
