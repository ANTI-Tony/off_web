import { useEffect, useRef } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery.ts'
import './Cursor.css'

/**
 * 自定义光标：一个跟手的小圆点，外面一个稍慢半拍的圆环。移到可点的东西上，圆环放大。
 *
 * 只在用鼠标、且系统没有开启「减少动态效果」时启用；触屏和键盘操作不受影响。
 * 文本输入框里仍然显示系统的文字光标。鼠标第一次移动之前，系统光标不会被隐藏。
 * 不想要这个效果：从 src/App.tsx 里去掉 <Cursor /> 即可。
 */

const MOUSE_QUERY = '(hover: hover) and (pointer: fine)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

const TEXT_FIELD = 'textarea, select, input:not([type="radio"]):not([type="checkbox"])'
const ACTION = 'a[href], button, label, [role="button"], input[type="radio"], input[type="checkbox"]'

/** 圆环每一帧追上圆点的比例。 */
const FOLLOW = 0.2

export function Cursor() {
  const mouse = useMediaQuery(MOUSE_QUERY)
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)
  const active = mouse && !reducedMotion
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ring = ringRef.current
    const dot = dotRef.current
    if (!active || !ring || !dot) return

    const root = document.documentElement
    let x = 0
    let y = 0
    let ringX = 0
    let ringY = 0
    let frame = 0
    let started = false

    const follow = () => {
      frame = 0
      ringX += (x - ringX) * FOLLOW
      ringY += (y - ringY) * FOLLOW
      ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`
      if (Math.abs(x - ringX) + Math.abs(y - ringY) > 0.2) frame = requestAnimationFrame(follow)
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      x = event.clientX
      y = event.clientY
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`
      if (!started) {
        started = true
        ringX = x
        ringY = y
        root.classList.add('cursor-on')
      }
      const target = event.target instanceof Element ? event.target : null
      root.dataset.cursor = target?.closest(TEXT_FIELD) ? 'text' : target?.closest(ACTION) ? 'action' : 'idle'
      if (!frame) frame = requestAnimationFrame(follow)
    }
    const onLeave = () => {
      root.dataset.cursor = 'away'
    }
    const onDown = () => root.classList.add('cursor-down')
    const onUp = () => root.classList.remove('cursor-down')

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    root.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      root.removeEventListener('pointerleave', onLeave)
      root.classList.remove('cursor-on', 'cursor-down')
      delete root.dataset.cursor
    }
  }, [active])

  if (!active) return null

  return (
    <div className="cursor" aria-hidden="true" data-cursor-layer>
      <div className="cursor__ring" ref={ringRef}>
        <span />
      </div>
      <div className="cursor__dot" ref={dotRef}>
        <span />
      </div>
    </div>
  )
}
