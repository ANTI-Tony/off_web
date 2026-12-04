import { useReducer } from 'react'
import { siteConfig } from '../../config/site.ts'
import { demoText, type DocId } from '../../content/demo.ts'
import { demoReducer, initialDemoState, selectDocuments, selectView } from '../../demo/state.ts'
import { focusElement, revealElement } from '../../lib/dom.ts'
import { Facts } from '../Facts.tsx'
import { IconReset } from '../icons.tsx'
import { DraftPanel } from './DraftPanel.tsx'
import { DRAFT_DOM_ID, materialDomId } from './ids.ts'
import { IssueList } from './IssueList.tsx'
import { MaterialList } from './MaterialList.tsx'
import './CaseDemo.css'

/**
 * 材料核对演示：核对事项 / 原始材料 / 结论草稿。
 *
 * 数据全部内置在 src/content/demo.ts，状态逻辑在 src/demo/state.ts。
 * 不需要账号、文件上传、推理接口或后端。
 */
export function CaseDemo() {
  const [state, dispatch] = useReducer(demoReducer, initialDemoState)
  const view = selectView(state)
  const visibleDocuments = selectDocuments(state)

  const locate = (docId: DocId) => {
    dispatch({ type: 'locate', docId })
    // 被引用的材料一定已经在页面上，可以直接滚动过去。
    revealElement(document.getElementById(materialDomId(docId)))
  }

  const backToDraft = () => {
    focusElement(document.getElementById(DRAFT_DOM_ID))
  }

  return (
    <div className="demo" role="group" aria-label={`${demoText.frameLabel}（${siteConfig.demoLabel}）`}>
      <div className="demo__bar">
        <span className="tag tag--demo demo__label">{siteConfig.demoLabel}</span>
        <p className="demo__case-title">{demoText.caseTitle}</p>
        <button
          type="button"
          className="btn btn--secondary btn--sm demo__reset"
          onClick={() => dispatch({ type: 'reset' })}
        >
          <IconReset />
          {demoText.reset}
        </button>
      </div>

      <div className="demo__grid">
        <section className="demo__col demo__col--issues" aria-labelledby="demo-col-issues">
          <h3 className="demo__col-title" id="demo-col-issues">
            <span className="demo__step" aria-hidden="true">
              1
            </span>
            {demoText.columns.issues}
          </h3>
          <IssueList
            issueId={state.issueId}
            acceptanceAdded={state.acceptanceAdded}
            onSelect={(issueId) => dispatch({ type: 'selectIssue', issueId })}
          />
        </section>

        <section className="demo__col demo__col--materials" aria-labelledby="demo-col-materials">
          <h3 className="demo__col-title" id="demo-col-materials">
            <span className="demo__step" aria-hidden="true">
              2
            </span>
            {demoText.columns.materials}
            <span className="demo__count">{demoText.materialCount(visibleDocuments.length)}</span>
          </h3>
          <MaterialList
            documents={visibleDocuments}
            state={state}
            onAddAcceptance={() => dispatch({ type: 'addAcceptance' })}
            onBackToDraft={backToDraft}
          />
        </section>

        <section
          className="demo__col demo__col--draft"
          id={DRAFT_DOM_ID}
          tabIndex={-1}
          aria-labelledby="demo-col-draft"
        >
          <h3 className="demo__col-title" id="demo-col-draft">
            <span className="demo__step" aria-hidden="true">
              3
            </span>
            {demoText.columns.draft}
          </h3>
          <DraftPanel view={view} locatedDocId={state.locatedDocId} onLocate={locate} />
        </section>
      </div>

      {/* 每次操作的结果都用文字说出来，读屏软件也会播报。 */}
      <p className="demo__notice" role="status" aria-live="polite">
        <Facts text={state.notice.text || demoText.hint} />
      </p>
    </div>
  )
}
