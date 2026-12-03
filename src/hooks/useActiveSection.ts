import { useEffect, useState } from 'react'

/**
 * 返回当前读到的区块 id，用来在导航里标出所在位置。
 * 判断标准：视口中部偏上的一条窄带落在哪个区块里。
 *
 * ids 需要是稳定的引用（模块级常量）。
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const inBand = new Map<string, boolean>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inBand.set(entry.target.id, entry.isIntersecting)
        }
        setActive(ids.find((id) => inBand.get(id)) ?? null)
      },
      { rootMargin: '-38% 0px -58% 0px' },
    )
    for (const id of ids) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [ids])

  return active
}
