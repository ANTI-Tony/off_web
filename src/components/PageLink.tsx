import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { navigate } from '../lib/router.ts'
import { pagePaths, type PageId } from '../lib/routes.ts'

interface PageLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: PageId
}

/** 站内链接。是一个真正的 <a>，可以在新标签页打开、复制地址；普通点击时不重新加载整页。 */
export function PageLink({ to, onClick, children, ...rest }: PageLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(to)
  }
  return (
    <a {...rest} href={pagePaths[to]} onClick={handleClick}>
      {children}
    </a>
  )
}
