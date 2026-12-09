import { siteConfig } from '../config/site.ts'
import { community, footer, nav } from '../content/copy.ts'
import { CommunityLink } from './CommunityLink.tsx'
import { PageLink } from './PageLink.tsx'
import { latinLang } from '../lib/typography.ts'
import './Footer.css'

/** 页脚上方的透视网格：一块向远处延伸的地面。纯装饰。 */
function Floor() {
  // 竖线从远处的一排点散开到近处；横线越近越疏。
  const columns = Array.from({ length: 15 }, (_, index) => index - 7)
  const rows = [0, 0.07, 0.17, 0.31, 0.5, 0.74, 1]

  return (
    <svg
      className="site-footer__floor"
      viewBox="0 0 1200 240"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {columns.map((column) => (
        <path key={column} d={`M${600 + column * 52} 0L${600 + column * 150} 240`} vectorEffect="non-scaling-stroke" />
      ))}
      {rows.map((row) => (
        <path key={row} d={`M0 ${row * 239 + 0.5}H1200`} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

export function Footer() {
  const { brandName, slogan, tagline, legal } = siteConfig
  const links = [...nav.links, nav.cta]

  return (
    <footer className="site-footer">
      <Floor />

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
              <li key={link.page}>
                <PageLink to={link.page}>{link.label}</PageLink>
              </li>
            ))}
            <li>
              <CommunityLink>{community.label}</CommunityLink>
            </li>
          </ul>
        </nav>
      </div>

      <div className="container site-footer__meta">
        <p>{tagline}</p>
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
