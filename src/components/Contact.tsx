import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { siteConfig } from '../config/site.ts'
import { contact } from '../content/copy.ts'
import { copyText, selectContents } from '../lib/clipboard.ts'
import { buildMailto, buildSummary } from '../lib/pilotRequest.ts'
import { IconCheck, IconCopy, IconMail } from './icons.tsx'
import './Contact.css'

type CopyState = 'idle' | 'copied' | 'failed'

/** 「已复制」在按钮上停留的时间。下方的文字提示会一直保留。 */
const COPIED_LABEL_MS = 2400

/**
 * 复制一段文字，并记住结果：成功时按钮短暂显示「已复制」，
 * 失败时由调用方选中全文，让访客手动复制。
 */
function useCopy() {
  const [state, setState] = useState<CopyState>('idle')
  const [labelCopied, setLabelCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async (text: string, onFail: () => void) => {
    const ok = await copyText(text)
    window.clearTimeout(timer.current)
    if (ok) {
      setState('copied')
      setLabelCopied(true)
      timer.current = window.setTimeout(() => setLabelCopied(false), COPIED_LABEL_MS)
    } else {
      setState('failed')
      setLabelCopied(false)
      onFail()
    }
  }

  const reset = () => {
    window.clearTimeout(timer.current)
    setState('idle')
    setLabelCopied(false)
  }

  return { state, labelCopied, copy, reset }
}

export function Contact() {
  const { form, summary: summaryLabels, email: emailText } = contact
  const email = siteConfig.contactEmail.trim()

  // 行业默认不选：访客来自哪个行业不替他猜，没选时摘要里写「尚未选择」。
  const [industry, setIndustry] = useState('')
  const [environments, setEnvironments] = useState<string[]>([])
  const [goal, setGoal] = useState('')

  const summaryCopy = useCopy()
  const emailCopy = useCopy()
  const summaryRef = useRef<HTMLPreElement>(null)
  const emailRef = useRef<HTMLAnchorElement>(null)
  const ids = useId()

  const summary = buildSummary(
    { industry, environments, goal },
    { ...summaryLabels, footer: summaryLabels.footer(siteConfig.brandName) },
  )

  // 表单内容一变，之前的「已复制」就不再成立。
  const edit = <T,>(setter: (value: T) => void) => {
    return (value: T) => {
      setter(value)
      summaryCopy.reset()
    }
  }
  const changeIndustry = edit(setIndustry)
  const changeEnvironments = edit(setEnvironments)
  const changeGoal = edit(setGoal)

  const toggleEnvironment = (option: string, checked: boolean) => {
    // 按选项的固定顺序排列，摘要不随勾选先后变化。
    const next = form.environments.options.filter((item) =>
      item === option ? checked : environments.includes(item),
    )
    changeEnvironments(next)
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void summaryCopy.copy(summary, () => {
      if (!summaryRef.current) return
      // 自动复制不成功：把摘要全文选中并聚焦，访客按一下复制即可。
      selectContents(summaryRef.current)
      summaryRef.current.focus({ preventScroll: true })
    })
  }

  const onCopyEmail = () => {
    void emailCopy.copy(email, () => {
      if (emailRef.current) selectContents(emailRef.current)
    })
  }

  return (
    <section className="section contact" id="contact" aria-labelledby="contact-title">
      <div className="container split">
        <header className="section__head split__head" data-reveal>
          <p className="eyebrow">{contact.eyebrow}</p>
          <h2 className="section__title" id="contact-title">
            {contact.title}
          </h2>
          <p className="section__lead">{contact.lead}</p>

          {email && (
            <div className="mail" data-contact-mode="email">
              <p className="mail__title">{emailText.title}</p>
              <a className="mail__address" ref={emailRef} href={`mailto:${email}`}>
                {email}
              </a>
              <div className="mail__actions">
                <button type="button" className="btn btn--secondary btn--sm" onClick={onCopyEmail}>
                  {emailCopy.labelCopied ? <IconCheck /> : <IconCopy />}
                  {emailCopy.labelCopied ? emailText.copied : emailText.copy}
                </button>
                <a
                  className="btn btn--primary btn--sm"
                  href={buildMailto(email, emailText.subject(industry), summary)}
                >
                  <IconMail />
                  {emailText.openDraft}
                </a>
              </div>
              <p className="mail__status" role="status" aria-live="polite">
                {emailCopy.state === 'copied' && emailText.copied}
                {emailCopy.state === 'failed' && emailText.copyFailed}
              </p>
              <p className="mail__note">{emailText.draftNote}</p>
            </div>
          )}
        </header>

        <form className="pilot" onSubmit={onSubmit} data-contact-mode={email ? 'email' : 'summary'} data-reveal>
          <h3 className="pilot__title">{form.title}</h3>

          <fieldset className="pilot__group">
            <legend className="pilot__legend">{form.industry.legend}</legend>
            <div className="choices choices--grid">
              {form.industry.options.map((option) => (
                <label className="choice" key={option}>
                  <input
                    type="radio"
                    name={`${ids}-industry`}
                    value={option}
                    checked={industry === option}
                    onChange={() => changeIndustry(option)}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="pilot__group" aria-describedby={`${ids}-env-hint`}>
            <legend className="pilot__legend">{form.environments.legend}</legend>
            <p className="pilot__hint" id={`${ids}-env-hint`}>
              {form.environments.hint}
            </p>
            <div className="choices">
              {form.environments.options.map((option) => (
                <label className="choice" key={option}>
                  <input
                    type="checkbox"
                    name={`${ids}-environment`}
                    value={option}
                    checked={environments.includes(option)}
                    onChange={(event) => toggleEnvironment(option, event.target.checked)}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="pilot__group">
            <label className="pilot__legend" htmlFor={`${ids}-goal`}>
              {form.goal.label}
            </label>
            <textarea
              className="pilot__input"
              id={`${ids}-goal`}
              name="goal"
              rows={2}
              maxLength={form.goal.maxLength}
              placeholder={form.goal.placeholder}
              value={goal}
              onChange={(event) => changeGoal(event.target.value)}
            />
          </div>

          <div className="pilot__group">
            <p className="pilot__legend" id={`${ids}-preview`}>
              {form.preview}
            </p>
            {/* 摘要全文始终可见、可选中。自动复制不可用时，访客可以直接手动复制。 */}
            <pre
              className="pilot__summary"
              ref={summaryRef}
              tabIndex={-1}
              aria-labelledby={`${ids}-preview`}
              data-summary
            >
              {summary}
            </pre>
          </div>

          <div className="pilot__actions">
            <button type="submit" className="btn btn--primary pilot__copy">
              {summaryCopy.labelCopied ? <IconCheck /> : <IconCopy />}
              {summaryCopy.labelCopied ? form.copied : form.copy}
            </button>
            <p className="pilot__status" role="status" aria-live="polite" data-copy-state={summaryCopy.state}>
              {summaryCopy.state === 'copied' &&
                (email ? form.copiedDetailWithEmail : form.copiedDetail(siteConfig.brandName))}
              {summaryCopy.state === 'failed' && form.copyFailed}
            </p>
          </div>

          <p className="pilot__note">
            {contact.privacyNote}
            {!email && form.channelNote(siteConfig.brandName)}
          </p>
        </form>
      </div>
    </section>
  )
}
