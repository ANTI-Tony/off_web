import { siteConfig } from '../config/site.ts'
import { hero } from '../content/copy.ts'
import { documents, issues, sourceLabel, demoText } from '../content/demo.ts'
import { layoutDraft } from '../demo/draftLayout.ts'
import { initialDemoState, selectView } from '../demo/state.ts'
import { Excerpt } from './demo/Excerpt.tsx'
import { Facts } from './Facts.tsx'
import { IconArrowRight } from './icons.tsx'
import './HeroPreview.css'

/**
 * 首屏右侧的演示预览：演示初始状态的一张静态快照。
 *
 * 内容直接取自演示数据，所以页码、金额和草稿永远与下方的完整演示一致。
 * 只在桌面宽度渲染。
 *
 * 卡片里真正的链接是底部的「进入完整演示」，它的点击范围用样式铺满整张卡片：
 * 整块都能点，而读屏软件念出的链接名称就是看得见的那几个字。
 */
export function HeroPreview() {
  const issue = issues[initialDemoState.issueId]
  const view = selectView(initialDemoState)
  // 预览里展示支持结论的材料；经办人陈述以批注的形式出现。
  const supporting = view.evidence.filter((use) => use.role === 'support')
  const [primary, ...others] = supporting

  return (
    <figure className="preview" aria-label={hero.preview.ariaLabel}>
      <div className="preview__meta">
        <span className="tag tag--demo">{siteConfig.demoLabel}</span>
        <span className="preview__state">{hero.preview.stateLabel}</span>
      </div>

      <p className="preview__issue">
        <span className="preview__issue-label">{issue.label}</span>
        {issue.question}
      </p>

      {primary && (
        <div className="preview__page">
          <div className="preview__source">
            <span className="preview__no">{documents[primary.docId].no}</span>
            <Facts text={sourceLabel(documents[primary.docId])} />
          </div>
          <div className="preview__lines" aria-hidden="true">
            <i />
            <i />
          </div>
          <p className="preview__excerpt">
            <Excerpt text={documents[primary.docId].excerpt} highlights={primary.highlights} />
          </p>
          <div className="preview__lines" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        </div>
      )}

      <div className="preview__row">
        {others.map((use) => (
          <div className="preview__card" key={use.docId}>
            <div className="preview__source">
              <span className="preview__no">{documents[use.docId].no}</span>
              <Facts text={sourceLabel(documents[use.docId])} />
            </div>
            <p className="preview__excerpt preview__excerpt--sm">
              <Excerpt text={documents[use.docId].excerpt} highlights={use.highlights} />
            </p>
          </div>
        ))}
        <div className="preview__note">
          <span className="preview__note-label">{hero.preview.annotationLabel}</span>
          {hero.preview.annotation}
        </div>
      </div>

      <div className="preview__draft">
        <div className="preview__draft-head">
          <span>{hero.preview.draftLabel}</span>
          <span className="preview__status">
            {demoText.statusPrefix}
            {view.status.label}
          </span>
        </div>
        <p className="preview__draft-text">
          {layoutDraft(view.draft).map((token, index) =>
            token.kind === 'text' ? (
              <Facts key={index} text={token.text} />
            ) : (
              <span className="nowrap" key={index}>
                {token.before}
                <sup className="preview__cite">{documents[token.docId].no}</sup>
                {token.after}
              </span>
            ),
          )}
        </p>
      </div>

      <a className="preview__enter" href={`#${hero.primary.target}`}>
        {hero.preview.enter}
        <IconArrowRight />
      </a>
    </figure>
  )
}
