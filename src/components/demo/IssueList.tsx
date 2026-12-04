import { demoText, issueOrder, issues, type IssueId } from '../../content/demo.ts'
import { selectIssueStatus } from '../../demo/state.ts'

interface IssueListProps {
  issueId: IssueId
  acceptanceAdded: boolean
  onSelect: (issueId: IssueId) => void
}

/** 第一栏：核对事项。当前事项除了底色，还有「当前查看」四个字。 */
export function IssueList({ issueId, acceptanceAdded, onSelect }: IssueListProps) {
  return (
    <ul className="issues">
      {issueOrder.map((id) => {
        const issue = issues[id]
        const selected = id === issueId
        const status = selectIssueStatus(id, acceptanceAdded)
        return (
          <li key={id}>
            <button
              type="button"
              className="issue"
              aria-pressed={selected}
              data-issue={id}
              onClick={() => onSelect(id)}
            >
              <span className="issue__top">
                <span className="issue__label">{issue.label}</span>
                {selected && <span className="issue__current">{demoText.currentIssue}</span>}
              </span>
              <span className="issue__question">{issue.question}</span>
              <span className="issue__status" data-kind={status.kind}>
                {demoText.statusPrefix}
                {status.label}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
