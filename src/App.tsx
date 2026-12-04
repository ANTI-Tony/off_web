import { useEffect } from 'react'
import { Contact } from './components/Contact.tsx'
import { DemoSection } from './components/DemoSection.tsx'
import { Footer } from './components/Footer.tsx'
import { Header } from './components/Header.tsx'
import { Hero } from './components/Hero.tsx'
import { Research } from './components/Research.tsx'
import { Scenarios } from './components/Scenarios.tsx'
import { Services } from './components/Services.tsx'
import { Team } from './components/Team.tsx'
import { nav } from './content/copy.ts'

export default function App() {
  // 带着 #contact 这类锚点直接打开页面时，浏览器滚动的那一刻内容还没渲染出来，这里补滚一次。
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' })
  }, [])

  return (
    <>
      <a className="skip-link" href="#main">
        {nav.skipToContent}
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <DemoSection />
        <Scenarios />
        <Services />
        <Research />
        <Team />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
