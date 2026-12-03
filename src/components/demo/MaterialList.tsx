import { demoText, roleLabels, sourceLabel, type DemoDocument } from '../../content/demo.ts'
import { selectEvidenceUse, type DemoState } from '../../demo/state.ts'
import { cx } from '../../lib/dom.ts'
import { Facts } from '../Facts.tsx'
import { IconCheck, IconLocate, IconPlus } from '../icons.tsx'
import { materialDomId } from './ids.ts'
import { Excerpt } from './Excerpt.tsx'

interface MaterialListProps {
  documents: DemoDocument[]
  state: DemoState
  onAddAcceptance: () => void
  onBackToDraft: () => void
}

/**
 * 第二栏：案卷里的原始材料。
 * 所有材料都列出来；被当前事项引用的标出角色和高亮片段，其余标为「本事项未引用」。
 */
export function MaterialList({ documents, state, onAddAcceptance, onBackToDraft }: MaterialListProps) {
  const { supplement } = demoText
  const added = state.acceptanceAdded

  return (
    <>
      <ol className="materials">
        {documents.map((doc) => {
          const use = selectEvidenceUse(state, doc.id)
          const role = use?.role ?? 'unused'
          const located = state.locatedDocId === doc.id
          return (
            <li key={doc.id}>
              <article
                className={cx(
                  'material',
                  `material--${role}`,
                  located && 'is-located',
                  doc.supplemental && 'material--new',
                )}
                id={materialDomId(doc.id)}
                data-doc={doc.id}
                data-role={role}
                data-located={located}
              >
                <header className="material__head">
                  <span className="material__no">{demoText.materialNo(doc.no)}</span>
                  <h4 className="material__title">
                    <Facts text={sourceLabel(doc)} />
                  </h4>
                  {doc.supplemental && <span className="material__extra">{demoText.supplementalTag}</span>}
                  <span className="material__role">{roleLabels[role]}</span>
                </header>
                <blockquote className="material__excerpt">
                  <Excerpt text={doc.excerpt} highlights={use?.highlights ?? []} />
                </blockquote>
                {use && (
                  <p className="material__purpose">
                    {demoText.purposePrefix}
                    {use.purpose}
                  </p>
                )}
                {located && (
                  <p className="material__located">
                    <span className="material__located-label">
                      <IconLocate />
                      {demoText.located}
                    </span>
                    <button type="button" className="link-btn material__back" onClick={onBackToDraft}>
                      {demoText.backToDraft}
                    </button>
                  </p>
                )}
              </article>
            </li>
          )
        })}
      </ol>

      {/* 补充材料的入口始终留在原处：加入后按钮不消失，键盘焦点不会丢。 */}
      <div className="supplement" data-added={added}>
        <p className="supplement__text">
          <strong>
            <Facts text={added ? supplement.addedTitle : supplement.pendingTitle} />
          </strong>
          <span>
            <Facts text={added ? supplement.addedBody : supplement.pendingBody} />
          </span>
        </p>
        <button
          type="button"
          className="btn btn--secondary btn--sm supplement__button"
          aria-disabled={added}
          data-action="add-acceptance"
          onClick={onAddAcceptance}
        >
          {added ? <IconCheck /> : <IconPlus />}
          {added ? supplement.added : supplement.add}
        </button>
      </div>
    </>
  )
}
