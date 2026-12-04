import { siteConfig } from '../config/site.ts'
import { footer, nav } from '../content/copy.ts'
import { latinLang } from '../lib/typography.ts'
import './Footer.css'

export function Footer() {
  const { brandName, slogan, tagline, projectStatus, legal } = siteConfig
  const links = [...nav.links, nav.cta]

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <p className="site-footer__name" lang={latinLang(brandName)}>
            {brandName}
          </p>
          <p className="site-footer__tagline" lang={latinLang(slogan)}>
            {slogan}
          </p>
        </div>

        <nav aria-label={footer.navLabel}>
          <ul className="site-footer__links">
            {links.map((link) => (
              <li key={link.id}>
                <a href={`#${link.id}`}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="container site-footer__meta">
        <p>{footer.projectLine(tagline, projectStatus)}</p>
        <p>{footer.demoDisclaimer}</p>
        {/* 注册主体和备案号：在 src/config/site.ts 里填入真实信息后才显示。 */}
        {(legal.entityName || legal.icpNumber) && (
          <p className="site-footer__legal">
            {legal.entityName && <span>{legal.entityName}</span>}
            {legal.icpNumber && (
              <a href={footer.icpLink} target="_blank" rel="noreferrer noopener">
                {legal.icpNumber}
              </a>
            )}
          </p>
        )}
      </div>
    </footer>
  )
}
