import { siteConfig } from '../config/site.ts'
import { about } from '../content/copy.ts'
import { latinLang } from '../lib/typography.ts'
import './About.css'

/**
 * 关于我们：公司的一段自述，最后是落款。
 * 不列成员，也不放照片；文字在 src/content/copy.ts 的 about 里。
 */
export function About() {
  const { brandName } = siteConfig

  return (
    <section className="section" id="about" aria-labelledby="about-title">
      <div className="container">
        <header className="section__head section__head--center" data-reveal>
          <h1 className="section__title" id="about-title">
            {about.title}
          </h1>
        </header>

        <div className="about" data-reveal data-about>
          {about.paragraphs(brandName).map((runs) => (
            <p className="about__text" key={runs[0]!.text}>
              {runs.map((run) => (run.strong ? <strong key={run.text}>{run.text}</strong> : run.text))}
            </p>
          ))}
          <p className="about__sign">
            <span className="about__brand" lang={latinLang(brandName)}>
              {brandName}
            </span>
            <span className="about__slogan">{about.sign}</span>
          </p>
        </div>
      </div>
    </section>
  )
}
