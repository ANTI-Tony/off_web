import { useSyncExternalStore } from 'react'
import { pageFromLegacyHash, pageFromPath, pagePaths, type PageId } from './routes.ts'

/**
 * 一个很小的页面切换：地址栏用普通的路径（/about 这类），切换时不重新加载整页。
 * 浏览器的前进、后退照常可用；服务器把这几个地址都指到 index.html（见 vercel.json）。
 */

const CHANGE_EVENT = 'damox:navigate'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

/** 打开页面时地址的归一：旧锚点转到对应页面，不认识的地址回到首页。 */
export function normalizeLocation(): void {
  const legacy = pageFromPath(window.location.pathname) === 'home' ? pageFromLegacyHash(window.location.hash) : null
  if (legacy) {
    window.history.replaceState(null, '', pagePaths[legacy])
  } else if (pageFromPath(window.location.pathname) === null) {
    window.history.replaceState(null, '', pagePaths.home)
  }
}

/** 页面开着的时候地址栏被改成旧锚点（比如点了一个旧书签），同样转过去。 */
export function watchLegacyAnchors(): void {
  window.addEventListener('hashchange', () => {
    normalizeLocation()
    window.dispatchEvent(new Event(CHANGE_EVENT))
  })
}

/** 当前显示的是哪个页面。 */
export function usePage(): PageId {
  const pathname = useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => '/',
  )
  return pageFromPath(pathname) ?? 'home'
}

export function navigate(page: PageId): void {
  if (pageFromPath(window.location.pathname) !== page) {
    window.history.pushState(null, '', pagePaths[page])
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
  // 换页之后从页面顶端看起；已经在这个页面上再点一次，也回到顶端。
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}
