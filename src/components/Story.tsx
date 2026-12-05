import { useEffect, useRef, useState } from 'react'
import { siteConfig } from '../config/site.ts'
import { hero, story } from '../content/copy.ts'
import { useMediaQuery } from '../hooks/useMediaQuery.ts'
import { PageLink } from './PageLink.tsx'
import { latinLang, phrases } from '../lib/typography.ts'
import type { StoryLayout, SwordScene } from '../three/SwordScene.ts'
import { IconArrowRight } from './icons.tsx'
import { SwordFallback } from './SwordFallback.tsx'
import './Story.css'

/**
 * 首页：首屏和它下面的三段叙事。
 *
 * 画面（three.js 画的那把剑）固定在视口里，文字照常随页面滚动；
 * 滚到哪一段，画面就演到哪一步。文字都在正常的文档流里，不劫持滚动，
 * 键盘和读屏软件读到的顺序与看到的一致。
 *
 * 下面几种情况不做滚动动画，画面只留在首屏，后面三段收成普通的文字段落：
 * 系统开启了「减少动态效果」；浏览器拿不到 WebGL、或 three.js 没有加载成功（这时画面换成一张线稿）；
 * 视口太矮，一屏里放不下「剑和文字」（横着拿的手机、压得很扁的窗口）。
 */

type Visual = 'loading' | 'webgl' | 'fallback'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** 视口矮于这个高度时不做滚动动画。 */
const SHORT_QUERY = '(max-height: 529.98px)'

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

function headerHeight(): number {
  return document.querySelector<HTMLElement>('[data-site-header]')?.getBoundingClientRect().height ?? 0
}

/** 文字块顶端在它所在那一屏里的位置。 */
function contentTop(panel: HTMLElement): number {
  return panel.querySelector<HTMLElement>('[data-story-content]')?.offsetTop ?? panel.offsetHeight
}

/** 量出画面里留给剑和网络的位置：都在文字的上方，不和文字重叠。 */
function measureLayout(stage: HTMLElement, panels: HTMLElement[]): StoryLayout {
  const width = stage.clientWidth
  const height = stage.clientHeight
  const header = headerHeight()
  const gap = Math.max(22, height * 0.04)
  const tops = panels.map((panel) => Math.min(contentTop(panel), height * 0.78))

  // 剑：柄顶在页眉下方，剑尖停在首屏文字的上方；滚到第 1 段时再垂长一些，停在那段文字的上方。
  // 柄顶和页眉之间留一段，给悬线看得见的长度。悬线往上渐渐淡出，到页眉的文字那一行之前就看不见了：
  // 导航在不少宽度下正好有字落在画面正中，线不能从字中间穿过去。
  const swordTop = header + Math.min(80, Math.max(32, height * 0.075))
  const threadTop = header * 0.8
  const tipAbove = (top: number | undefined) =>
    Math.max(swordTop + 110, Math.min((top ?? height) - gap, swordTop + 620))
  const swordTip = tipAbove(tops[0])
  const swordTipNear = Math.max(swordTip, tipAbove(tops[1]))

  // 网络：占页眉以下、后两段文字以上的区域。
  const netTop = header + gap
  const netLimit = Math.min(...tops.slice(2), height * 0.78) - gap
  const netBottom = Math.max(netTop + 150, netLimit)
  const netHalfWidth = Math.max(120, Math.min(width / 2 - 24, height * 0.6, 500))

  return { width, height, swordTop, swordTip, threadTop, swordTipNear, netTop, netBottom, netHalfWidth }
}

export function Story() {
  const { brandName, slogan, projectStatus } = siteConfig
  const beats = story.beats(brandName)
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const short = useMediaQuery(SHORT_QUERY)
  const [visual, setVisual] = useState<Visual>('loading')

  const storyRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const panelRefs = useRef<Array<HTMLElement | null>>([])

  // 画面会不会随滚动变化。不会的话，后三段按普通段落排。
  const animated = visual !== 'fallback' && !reducedMotion && !short

  useEffect(() => {
    const storyElement = storyRef.current
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!storyElement || !stage || !canvas) return

    const panels = panelRefs.current.filter((panel): panel is HTMLElement => panel !== null)
    let scene: SwordScene | null = null
    let disposed = false
    let inView = true
    let scheduled = 0
    let failed = false
    // 视口高度变了（比如手机横过来）不需要重建三维场景，所以在这里单独订阅，不放进依赖里。
    const shortQuery = window.matchMedia(SHORT_QUERY)
    /** 画面这时是不是不随滚动变化。是的话，文字也不做淡入淡出。 */
    const isStill = () => reducedMotion || failed || shortQuery.matches

    /** 根据滚动位置，算出演到第几段，并让每段文字在画面前淡入淡出。 */
    const sync = () => {
      scheduled = 0
      const viewport = stage.clientHeight || window.innerHeight
      const scrolled = -storyElement.getBoundingClientRect().top
      let beat = 0
      for (let index = 0; index < panels.length - 1; index++) {
        const from = panels[index]!.offsetTop
        const to = panels[index + 1]!.offsetTop
        if (scrolled >= to) {
          beat = index + 1
        } else {
          if (scrolled > from) beat = index + (scrolled - from) / Math.max(1, to - from)
          break
        }
      }
      const still = isStill()
      storyElement.dataset.beat = beat.toFixed(2)
      scene?.setBeat(still ? 0 : beat)

      panels.forEach((panel, index) => {
        const content = panel.querySelector<HTMLElement>('[data-story-content]')
        if (!content) return
        if (still) {
          content.style.opacity = ''
          return
        }
        const offset = panel.getBoundingClientRect().top / viewport
        const fadeIn = 1 - smoothstep(0.1, 0.55, offset)
        // 往上滚走时淡得快一些，文字不会从画面中间那把剑上压过去。最后一段和画面一起滚走，不用淡出。
        const fadeOut = index === panels.length - 1 ? 1 : 1 - smoothstep(0.02, 0.26, -offset)
        content.style.opacity = Math.min(fadeIn, fadeOut).toFixed(3)
      })
    }
    const requestSync = () => {
      if (!scheduled) scheduled = requestAnimationFrame(sync)
    }

    const applyLayout = () => {
      const layout = measureLayout(stage, panels)
      // 没有 WebGL 时的那张线稿也用同一个位置：从画面顶端垂到剑尖。
      stage.style.setProperty('--sword-tip', `${Math.round(layout.swordTip)}px`)
      scene?.setLayout(layout)
      requestSync()
    }

    const updateRunning = () => {
      if (!scene) return
      if (inView && !document.hidden) scene.start()
      else scene.stop()
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      scene?.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1)
    }

    const resizeObserver = new ResizeObserver(applyLayout)
    resizeObserver.observe(stage)
    for (const panel of panels) resizeObserver.observe(panel)

    const viewObserver = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true
      updateRunning()
    })
    viewObserver.observe(stage)

    window.addEventListener('scroll', requestSync, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('visibilitychange', updateRunning)
    shortQuery.addEventListener('change', requestSync)
    sync()

    // three.js 单独打包，首屏文字先出来，画面随后淡入。
    import('../three/SwordScene.ts')
      .then(({ SwordScene: Scene }) => {
        if (disposed) return
        const narrow = window.innerWidth < 720
        const modest = (navigator.hardwareConcurrency ?? 8) <= 4
        scene = new Scene(canvas, { reducedMotion, density: narrow ? 0.55 : modest ? 0.75 : 1 })
        applyLayout()
        updateRunning()
        setVisual('webgl')
      })
      .catch(() => {
        if (disposed) return
        failed = true
        sync()
        setVisual('fallback')
      })

    return () => {
      disposed = true
      cancelAnimationFrame(scheduled)
      resizeObserver.disconnect()
      viewObserver.disconnect()
      window.removeEventListener('scroll', requestSync)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('visibilitychange', updateRunning)
      shortQuery.removeEventListener('change', requestSync)
      scene?.dispose()
    }
  }, [reducedMotion])

  return (
    <section
      className="story"
      ref={storyRef}
      aria-labelledby="hero-title"
      data-story
      data-visual={visual}
      data-animated={animated}
    >
      <div className="story__stage" ref={stageRef} role="img" aria-label={hero.visualLabel}>
        <canvas className="story__canvas" ref={canvasRef} />
        {visual === 'fallback' && <SwordFallback />}
      </div>

      <div className="story__panels">
        <div
          className="story__panel story__panel--hero"
          ref={(element) => {
            panelRefs.current[0] = element
          }}
        >
          <div className="container story__content" data-story-content>
            <p className="story__status">
              <span className="tag tag--status">{projectStatus}</span>
            </p>
            <h1 className="story__title" id="hero-title">
              {hero.titleParts.map((part) => (
                <span key={part}>{part}</span>
              ))}
            </h1>
            <p className="story__slogan" lang={latinLang(slogan)}>
              {slogan}
            </p>
            <p className="story__lead">{hero.lead}</p>
            <div className="story__actions">
              <PageLink className="btn btn--primary" to={hero.primary.page}>
                {hero.primary.label}
                <IconArrowRight />
              </PageLink>
              <PageLink className="btn btn--secondary" to={hero.secondary.page}>
                {hero.secondary.label}
              </PageLink>
            </div>
          </div>
        </div>

        {beats.map((beat, index) => (
          <article
            className="story__panel"
            key={beat.title}
            ref={(element) => {
              panelRefs.current[index + 1] = element
            }}
            data-story-beat={index + 1}
          >
            <div className="container story__content" data-story-content>
              <p className="eyebrow story__eyebrow">
                <span className="story__no" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {beat.eyebrow}
              </p>
              <h2 className="story__heading">
                {/* 标题只在逗号后面换行，不会把一个词拆到两行。 */}
                {phrases(beat.title).map((part) => (
                  <span key={part}>{part}</span>
                ))}
              </h2>
              <p className="story__body">{beat.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
