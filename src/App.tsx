import { useEffect, useRef } from 'react'
import { About } from './components/About.tsx'
import { Contact } from './components/Contact.tsx'
import { Cursor } from './components/Cursor.tsx'
import { Footer } from './components/Footer.tsx'
import { Header } from './components/Header.tsx'
import { Research } from './components/Research.tsx'
import { Scenarios } from './components/Scenarios.tsx'
import { Services } from './components/Services.tsx'
import { Story } from './components/Story.tsx'
import { siteConfig } from './config/site.ts'
import { nav, pageNames } from './content/copy.ts'
import { useMediaQuery } from './hooks/useMediaQuery.ts'
import { useReveal } from './hooks/useReveal.ts'
import { usePage } from './lib/router.ts'
import type { PageId } from './lib/routes.ts'

/** 每个页面显示什么。首页是首屏和它下面的三段叙事，其余每页一个区块。 */
const pages: Record<PageId, () => React.JSX.Element> = {
  home: Story,
  scenarios: Scenarios,
  services: Services,
  research: Research,
  about: About,
  contact: Contact,
}

export default function App() {
  const page = usePage()
  const Page = pages[page]
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // 系统开启「减少动态效果」时，各区块直接显示，不做入场动效。
  useReveal(!useMediaQuery('(prefers-reduced-motion: reduce)'), page)

  useEffect(() => {
    document.title = page === 'home' ? siteConfig.pageTitle : `${pageNames[page]}｜${siteConfig.brandName}`
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    // 换页之后把键盘焦点交给正文，读屏软件会从新页面的开头读起。
    mainRef.current?.focus({ preventScroll: true })
  }, [page])

  return (
    <>
      <a className="skip-link" href="#main">
        {nav.skipToContent}
      </a>
      <Header />
      <main id="main" tabIndex={-1} ref={mainRef} data-page={page}>
        <Page key={page} />
      </main>
      <Footer />
      <Cursor />
    </>
  )
}
