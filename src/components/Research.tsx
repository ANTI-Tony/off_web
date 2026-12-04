import { research } from '../content/copy.ts'
import './Research.css'

export function Research() {
  return (
    <section className="section section--tint" id="research" aria-labelledby="research-title">
      <div className="container split">
        <header className="split__head">
          <p className="eyebrow">{research.eyebrow}</p>
          <h2 className="section__title" id="research-title">
            {research.title}
          </h2>
          <p className="section__lead">{research.lead}</p>
        </header>

        <ol className="topics">
          {research.items.map((item, index) => (
            <li className="topic" key={item.title}>
              <span className="topic__no" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3 className="topic__title">{item.title}</h3>
                <p className="topic__body">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
