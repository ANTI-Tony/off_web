export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 页眉是吸顶的，判断可见范围时要把它的高度扣掉。 */
function headerOffset(): number {
  const header = document.querySelector<HTMLElement>('[data-site-header]')
  return header ? header.getBoundingClientRect().height : 0
}

/**
 * 让一个元素出现在视口里。已经完整可见时不滚动，避免页面无谓地跳动。
 */
export function revealElement(element: HTMLElement | null): void {
  if (!element) return
  const rect = element.getBoundingClientRect()
  const top = headerOffset() + 8
  const fullyVisible = rect.top >= top && rect.bottom <= window.innerHeight - 8
  if (fullyVisible) return
  element.scrollIntoView({
    block: 'center',
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
}

/** 滚动到一个元素并把键盘焦点交给它。 */
export function focusElement(element: HTMLElement | null): void {
  if (!element) return
  element.focus({ preventScroll: true })
  element.scrollIntoView({
    block: 'start',
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
}

/** 拼出 public/ 目录下资源的地址，兼容站点部署在子路径的情况。 */
export function publicUrl(path: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

export function cx(...names: Array<string | false | null | undefined>): string {
  return names.filter(Boolean).join(' ')
}
