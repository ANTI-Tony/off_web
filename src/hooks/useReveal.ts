import { useEffect } from 'react'

/**
 * 区块滚进视口时淡入上移（样式见 src/styles/base.css 的「入场」一节）。
 *
 * 页面上带 data-reveal 的元素默认就是可见的；只有这里确认可以做动效，才给 <html> 加上 reveal-on，
 * 让它们先藏起来、进入视口时再显示。换到另一个页面（page 变了）会重新登记一遍。所以脚本没有运行、或系统开启了「减少动态效果」时，内容不会缺。
 */
export function useReveal(enabled: boolean, page: string): void {
  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === 'undefined') return

    const root = document.documentElement
    const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      },
      // 露出一小截就开始，免得很高的区块要滚很久才出现。
      { rootMargin: '0px 0px -6% 0px', threshold: 0.04 },
    )

    root.classList.add('reveal-on')
    for (const target of targets) observer.observe(target)

    return () => {
      observer.disconnect()
      root.classList.remove('reveal-on')
      for (const target of targets) target.classList.remove('is-visible')
    }
  }, [enabled, page])
}
