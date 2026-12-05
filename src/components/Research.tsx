import { research } from '../content/copy.ts'
import { revealOrder } from '../lib/reveal.ts'
import './Research.css'

export function Research() {
  return (
    <section className="section" id="research" aria-labelledby="research-title">
      <div className="container split">
        <header className="section__head split__head" data-reveal>
          <p className="eyebrow">{research.eyebrow}</p>
          <h1 className="section__title" id="research-title">
            {research.title}
          </h1>
          <p className="section__lead">{research.lead}</p>
        </header>

        <ol className="topics">
          {research.items.map((item, index) => (
            <li className="topic" key={item.title} data-reveal style={revealOrder(index)}>
              <span className="topic__no" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h2 className="topic__title">{item.title}</h2>
                <p className="topic__body">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
