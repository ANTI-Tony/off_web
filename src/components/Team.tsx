import { siteConfig } from '../config/site.ts'
import { team } from '../content/copy.ts'
import { latinLang } from '../lib/typography.ts'
import './Team.css'

/**
 * 团队：一段介绍，先说我们来自哪里，再说做这件事的目的。
 * 不列成员，也不放照片；成员、合作机构等素材确认后再在 src/content/copy.ts 里补充。
 */
export function Team() {
  const { brandName, slogan } = siteConfig

  return (
    <section className="section team" id="team" aria-labelledby="team-title">
      <div className="container">
        <header className="section__head section__head--center" data-reveal>
          <p className="eyebrow">{team.eyebrow}</p>
          <h2 className="section__title" id="team-title">
            {team.title}
          </h2>
        </header>

        <div className="about" data-reveal>
          <p className="about__text" data-team-intro>
            {team.origin}
            {team.purpose(brandName)}
          </p>
          <p className="about__sign">
            <span className="about__brand" lang={latinLang(brandName)}>
              {brandName}
            </span>
            <span className="about__slogan" lang={latinLang(slogan)}>
              {slogan}
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}
