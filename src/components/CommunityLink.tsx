import type { ReactNode } from 'react'
import { siteConfig } from '../config/site.ts'
import { community } from '../content/copy.ts'
import { IconExternal } from './icons.tsx'

/** 去模型社区的链接。社区是另一个站点，在新标签页打开，并用箭头和读屏文字说明这一点。 */
export function CommunityLink({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <a className={className} href={siteConfig.communityUrl} target="_blank" rel="noopener" data-community-link onClick={onClick}>
      {children}
      <IconExternal />
      <span className="sr-only">{community.newTab}</span>
    </a>
  )
}
