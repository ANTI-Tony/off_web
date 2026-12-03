import { team } from '../content/copy.ts'
import './Team.css'

/**
 * 团队。只展示已确认的成员信息。
 * 其他成员、照片、合作机构和客户标志，拿到负责人确认的素材后在 src/content/copy.ts 里补充。
 */
export function Team() {
  return (
    <section className="section section--tint" id="team" aria-labelledby="team-title">
      <div className="container split">
        <header className="split__head">
          <p className="eyebrow">{team.eyebrow}</p>
          <h2 className="section__title" id="team-title">
            {team.title}
          </h2>
        </header>

        <ul className="members">
          {team.members.map((member) => (
            <li className="member" key={member.name}>
              <span className="member__avatar" aria-hidden="true">
                {member.initials}
              </span>
              <div className="member__body">
                <h3 className="member__name" lang="en">
                  {member.name}
                </h3>
                <p className="member__role">{member.role}</p>
                <dl className="member__facts">
                  {member.facts.map((fact) => (
                    <div className="member__fact" key={fact.label}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
