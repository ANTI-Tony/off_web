import { services } from '../content/copy.ts'
import { revealOrder } from '../lib/reveal.ts'
import { IconFile } from './icons.tsx'
import './Services.css'

export function Services() {
  return (
    <section className="section" id="services" aria-labelledby="services-title">
      <div className="container">
        <header className="section__head section__head--center" data-reveal>
          <p className="eyebrow">
            {services.eyebrow}
            <span className="tag tag--status">{services.proposalTag}</span>
          </p>
          <h1 className="section__title" id="services-title">
            {services.title}
          </h1>
          <p className="section__lead">{services.lead}</p>
        </header>

        <ol className="services">
          {services.items.map((item, index) => (
            <li className="service" key={item.title} data-reveal style={revealOrder(index)}>
              <span className="service__no" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h2 className="service__title">{item.title}</h2>
              <p className="service__body">{item.body}</p>
              <p className="service__deliverable">
                <span className="service__deliverable-label">
                  <IconFile />
                  {services.deliverableLabel}
                </span>
                <span>{item.deliverable}</span>
              </p>
            </li>
          ))}
        </ol>

        <p className="services__note">{services.proposalNote}</p>
      </div>
    </section>
  )
}
