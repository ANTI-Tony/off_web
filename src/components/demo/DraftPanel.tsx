import type { JSX } from 'react'
import {
  demoText,
  documents,
  roleLabels,
  sourceLabel,
  type DocId,
  type IssueView,
  type StatusKind,
} from '../../content/demo.ts'
import { layoutDraft } from '../../demo/draftLayout.ts'
import { cx } from '../../lib/dom.ts'
import { Facts } from '../Facts.tsx'
import { IconAlert, IconClock, IconScale } from '../icons.tsx'

interface DraftPanelProps {
  view: IssueView
  locatedDocId: DocId | null
  onLocate: (docId: DocId) => void
}

const statusIcons: Record<StatusKind, () => JSX.Element> = {
  gap: IconClock,
  review: IconScale,
  conflict: IconAlert,
}

/** 第三栏：结论草稿、引用列表和尚缺的信息。 */
export function DraftPanel({ view, locatedDocId, onLocate }: DraftPanelProps) {
  const StatusIcon = statusIcons[view.status.kind]

  return (
    <div className="draft">
      <p className="draft__status" data-kind={view.status.kind}>
        <span className="draft__status-label">
          <StatusIcon />
          {view.status.label}
        </span>
        <span className="draft__status-detail">{view.status.detail}</span>
      </p>

      <p className="draft__text" data-draft-text>
        {layoutDraft(view.draft).map((token, index) => {
          if (token.kind === 'text') return <Facts key={index} text={token.text} />
          const doc = documents[token.docId]
          return (
            // 被标注文字的结尾、引用编号和后面的标点捆在一起，不在中间断行。
            <span className="nowrap" key={index}>
              {token.before}
              <button
                type="button"
                className={cx('cite', locatedDocId === doc.id && 'is-active')}
                data-cite={doc.id}
                aria-label={demoText.citeAria(doc.no, sourceLabel(doc))}
                onClick={() => onLocate(doc.id)}
              >
                {doc.no}
              </button>
              {token.after}
            </span>
          )
        })}
      </p>

      {view.comparison && (
        // 宽屏是一张表；窄屏每一行变成一张卡片（见 CaseDemo.css）。
        // 显式写出 role，避免表格改成卡片布局后丢掉表格语义。
        <table className="compare" role="table">
          <caption>
            {view.comparison.caption}
            <span className="compare__flag">{view.status.label}</span>
          </caption>
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                {demoText.comparisonHeaders.source}
              </th>
              <th role="columnheader" scope="col">
                {demoText.comparisonHeaders.nature}
              </th>
              <th role="columnheader" scope="col">
                {demoText.comparisonHeaders.value}
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {view.comparison.rows.map((row) => (
              <tr role="row" key={row.docId}>
                <td role="cell" data-label={demoText.comparisonHeaders.source}>
                  <span>
                    <Facts text={sourceLabel(documents[row.docId])} />
                  </span>
                </td>
                <td role="cell" data-label={demoText.comparisonHeaders.nature}>
                  <span>{row.nature}</span>
                </td>
                <td role="cell" data-label={demoText.comparisonHeaders.value}>
                  <strong>{row.value}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="draft__block">
        <h4 className="draft__block-title">{demoText.references}</h4>
        <ol className="refs">
          {view.evidence.map((use) => {
            const doc = documents[use.docId]
            const active = locatedDocId === doc.id
            return (
              <li key={doc.id}>
                <button
                  type="button"
                  className={cx('ref', active && 'is-active')}
                  data-ref={doc.id}
                  onClick={() => onLocate(doc.id)}
                >
                  <span className="ref__no">{doc.no}</span>
                  <span className="ref__body">
                    <span className="ref__source">
                      <Facts text={sourceLabel(doc)} />
                    </span>
                    <span className="ref__role">{roleLabels[use.role]}</span>
                  </span>
                  <span className="ref__action">{active ? demoText.located : demoText.locateAction}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="draft__block">
        <h4 className="draft__block-title">{demoText.gaps}</h4>
        {view.gaps.length > 0 ? (
          <ul className="gaps">
            {view.gaps.map((gap) => (
              <li key={gap}>
                <Facts text={gap} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="gaps gaps--none">{demoText.noGaps}</p>
        )}
        {view.note && (
          <p className="draft__note">
            <Facts text={view.note} />
          </p>
        )}
      </div>

      <p className="draft__disclaimer">{demoText.disclaimer}</p>
    </div>
  )
}
