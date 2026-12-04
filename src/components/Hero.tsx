import { Fragment } from 'react'
import { siteConfig } from '../config/site.ts'
import { hero } from '../content/copy.ts'
import { useMediaQuery } from '../hooks/useMediaQuery.ts'
import { latinLang } from '../lib/typography.ts'
import { HeroPreview } from './HeroPreview.tsx'
import { IconArrowDown } from './icons.tsx'
import './Hero.css'

/** 与 Hero.css 里切换两栏的断点保持一致。 */
const TWO_COLUMN_QUERY = '(min-width: 960px)'

export function Hero() {
  // 桌面端右侧放演示初始状态的预览。
  // 手机端不渲染预览，完整演示紧接在首屏下方，同样的内容不出现两遍。
  const showPreview = useMediaQuery(TWO_COLUMN_QUERY)

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__text">
          <p className="hero__eyebrow">
            <span className="tag tag--status">{siteConfig.projectStatus}</span>
            <span className="hero__slogan" lang={latinLang(siteConfig.slogan)}>
              {siteConfig.slogan}
            </span>
          </p>
          <h1 className="hero__title" id="hero-title">
            {hero.titleParts.map((part, index) => (
              <Fragment key={part}>
                {index > 0 && ' '}
                <span>{part}</span>
              </Fragment>
            ))}
          </h1>
          <p className="hero__lead">{hero.lead}</p>
          <div className="hero__actions">
            <a className="btn btn--primary" href={`#${hero.primary.target}`}>
              {hero.primary.label}
              <IconArrowDown />
            </a>
            <a className="btn btn--secondary" href={`#${hero.secondary.target}`}>
              {hero.secondary.label}
            </a>
          </div>
          <p className="hero__note">{hero.note}</p>
        </div>
        {showPreview && <HeroPreview />}
      </div>
    </section>
  )
}
