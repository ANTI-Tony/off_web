import { useEffect, useRef, useState } from 'react'
import { siteConfig } from '../config/site.ts'
import { nav, sectionIds } from '../content/copy.ts'
import { useActiveSection } from '../hooks/useActiveSection.ts'
import { useMediaQuery } from '../hooks/useMediaQuery.ts'
import { IconClose, IconMenu } from './icons.tsx'
import { Logo } from './Logo.tsx'
import './Header.css'

/** 与 Header.css 里收起导航的断点保持一致。 */
const WIDE_QUERY = '(min-width: 900px)'

export function Header() {
  const [open, setOpen] = useState(false)
  const isWide = useMediaQuery(WIDE_QUERY)
  const activeId = useActiveSection(sectionIds)
  const headerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  // 页眉压在首屏画面上时是透明的，滚过首屏那几段之后才加上半透明的底。
  const [overStory, setOverStory] = useState(() => typeof IntersectionObserver !== 'undefined')

  // 屏幕变宽后导航直接横排显示，把展开状态清掉，免得再变窄时菜单自己弹出来。
  if (isWide && open) setOpen(false)

  useEffect(() => {
    const story = document.querySelector('[data-story]')
    if (typeof IntersectionObserver === 'undefined') return
    if (!story) {
      // 页面上没有首屏那几段（正常不会发生）：页眉直接用实底。
      const frame = requestAnimationFrame(() => setOverStory(false))
      return () => cancelAnimationFrame(frame)
    }
    // 只看视口最上面的一窄条（大致是页眉的位置）有没有落在首屏那几段里。
    const observer = new IntersectionObserver(([entry]) => setOverStory(entry?.isIntersecting ?? false), {
      rootMargin: '0px 0px -92% 0px',
    })
    observer.observe(story)
    return () => observer.disconnect()
  }, [])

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
        <a
          className="site-header__brand"
          href="#top"
          aria-label={`${siteConfig.brandName}，${nav.homeLabel}`}
          onClick={close}
        >
          <Logo />
        </a>

        {/* 手机上的「洽谈试点」和菜单按钮。排在导航前面，展开后按 Tab 能直接进入菜单。 */}
        <div className="site-header__mobile">
          <a className="btn btn--secondary btn--sm" href={`#${nav.cta.id}`} onClick={close}>
            {nav.cta.label}
          </a>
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
              <li key={link.id}>
                <a
                  className="site-nav__link"
                  href={`#${link.id}`}
                  aria-current={activeId === link.id ? 'true' : undefined}
                  onClick={close}
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="site-nav__cta">
              <a className="btn btn--secondary btn--sm" href={`#${nav.cta.id}`} onClick={close}>
                {nav.cta.label}
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
