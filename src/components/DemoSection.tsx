import { siteConfig } from '../config/site.ts'
import { demoSection } from '../content/copy.ts'
import { CaseDemo } from './demo/CaseDemo.tsx'

export function DemoSection() {
  return (
    <section className="section demo-section" id="demo" aria-labelledby="demo-title">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">
            {demoSection.eyebrow}
            <span className="tag tag--status">{siteConfig.projectStatus}</span>
          </p>
          <h2 className="section__title" id="demo-title">
            {demoSection.title}
          </h2>
          <p className="section__lead">{demoSection.lead}</p>
        </header>
        <CaseDemo />
      </div>
    </section>
  )
}
