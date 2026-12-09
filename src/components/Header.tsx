import { useEffect, useRef, useState } from 'react'
import { siteConfig } from '../config/site.ts'
import { community, nav } from '../content/copy.ts'
import { useMediaQuery } from '../hooks/useMediaQuery.ts'
import { usePage } from '../lib/router.ts'
import { CommunityLink } from './CommunityLink.tsx'
import { PageLink } from './PageLink.tsx'
import { IconClose, IconMenu } from './icons.tsx'
import { Logo } from './Logo.tsx'
import './Header.css'

/** 与 Header.css 里收起导航的断点保持一致。 */
const WIDE_QUERY = '(min-width: 900px)'

export function Header() {
  const [open, setOpen] = useState(false)
  const isWide = useMediaQuery(WIDE_QUERY)
  const page = usePage()
  const headerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  // 首页上，页眉压在首屏画面上时是透明的，滚过首屏那几段之后才加上半透明的底；其余页面一直有底。
  const [overStory, setOverStory] = useState(() => page === 'home' && typeof IntersectionObserver !== 'undefined')

  // 屏幕变宽后导航直接横排显示，把展开状态清掉，免得再变窄时菜单自己弹出来。
  if (isWide && open) setOpen(false)

  useEffect(() => {
    const story = document.querySelector('[data-story]')
    if (typeof IntersectionObserver === 'undefined') return
    if (!story) {
      // 这一页没有首屏那几段：页眉直接用实底。
      const frame = requestAnimationFrame(() => setOverStory(false))
      return () => cancelAnimationFrame(frame)
    }
    // 只看视口最上面的一窄条（大致是页眉的位置）有没有落在首屏那几段里。
    const observer = new IntersectionObserver(([entry]) => setOverStory(entry?.isIntersecting ?? false), {
      rootMargin: '0px 0px -92% 0px',
    })
    observer.observe(story)
    return () => observer.disconnect()
  }, [page])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <header className="site-header" ref={headerRef} data-site-header data-solid={!overStory || open}>
      <div className="container site-header__bar">
        <PageLink
          className="site-header__brand"
          to="home"
          aria-label={`${siteConfig.brandName}，${nav.homeLabel}`}
          onClick={close}
        >
          <Logo />
        </PageLink>

        {/* 手机上的「洽谈试点」和菜单按钮。排在导航前面，展开后按 Tab 能直接进入菜单。 */}
        <div className="site-header__mobile">
          <PageLink className="btn btn--secondary btn--sm" to={nav.cta.page} onClick={close}>
            {nav.cta.label}
          </PageLink>
          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <IconClose /> : <IconMenu />}
            <span className="sr-only">{open ? nav.menuClose : nav.menuOpen}</span>
          </button>
        </div>

        <nav id="site-nav" className="site-nav" aria-label={nav.ariaLabel} data-open={open}>
          <ul className="site-nav__list">
            {nav.links.map((link) => (
              <li key={link.page}>
                <PageLink
                  className="site-nav__link"
                  to={link.page}
                  aria-current={page === link.page ? 'page' : undefined}
                  onClick={close}
                >
                  {link.label}
                </PageLink>
              </li>
            ))}
            <li>
              <CommunityLink className="site-nav__link site-nav__link--external" onClick={close}>
                {community.label}
              </CommunityLink>
            </li>
            <li className="site-nav__cta">
              <PageLink
                className="btn btn--secondary btn--sm"
                to={nav.cta.page}
                aria-current={page === nav.cta.page ? 'page' : undefined}
                onClick={close}
              >
                {nav.cta.label}
              </PageLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
