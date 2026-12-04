import { scenarios } from '../content/copy.ts'
import './Scenarios.css'

/**
 * 适用场景：按行业举例说明哪些工作适合共建。
 * 这里列的是例子，不是客户或案例，区块末尾有一句话写明。
 */
export function Scenarios() {
  return (
    <section className="section section--tint" id="scenarios" aria-labelledby="scenarios-title">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow">{scenarios.eyebrow}</p>
          <h2 className="section__title" id="scenarios-title">
            {scenarios.title}
          </h2>
          <p className="section__lead">{scenarios.lead}</p>
        </header>

        <ul className="scenarios">
          {scenarios.items.map((item) => (
            <li className="scenario" key={item.name}>
              <h3 className="scenario__name">{item.name}</h3>
              <p className="scenario__examples">
                <span className="scenario__label">{scenarios.exampleLabel}</span>
                <span>{item.examples}</span>
              </p>
            </li>
          ))}
        </ul>

        <p className="scenarios__note">{scenarios.note}</p>
      </div>
    </section>
  )
}
