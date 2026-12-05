/**
 * 站点的几个页面和它们的地址。导航、页脚、首屏按钮都从这里取地址。
 * 这个文件只放纯数据和纯函数，测试和验收脚本可以直接对照。
 */

export type PageId = 'home' | 'scenarios' | 'services' | 'research' | 'about' | 'contact'

export const pagePaths: Record<PageId, string> = {
  home: '/',
  scenarios: '/scenarios',
  services: '/services',
  research: '/research',
  about: '/about',
  contact: '/contact',
}

/** 站点改成分页之前用过的锚点（#contact 这类），打开时转到对应的页面。 */
const legacyAnchors: Record<string, PageId> = {
  scenarios: 'scenarios',
  services: 'services',
  research: 'research',
  team: 'about',
  about: 'about',
  contact: 'contact',
}

/** 地址对应哪个页面。末尾多一个斜杠也认；不认识的地址返回 null。 */
export function pageFromPath(pathname: string): PageId | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const match = (Object.keys(pagePaths) as PageId[]).find((id) => pagePaths[id] === (path || '/'))
  return match ?? null
}

/** 旧锚点对应的页面；不是旧锚点返回 null。 */
export function pageFromLegacyHash(hash: string): PageId | null {
  return legacyAnchors[decodeURIComponent(hash.replace(/^#/, ''))] ?? null
}
