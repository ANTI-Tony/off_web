import { describe, expect, it } from 'vitest'
import { nav } from '../content/copy.ts'
import { pageFromLegacyHash, pageFromPath, pagePaths } from './routes.ts'

describe('页面地址', () => {
  it('每个页面一个地址，互不重复', () => {
    const paths = Object.values(pagePaths)
    expect(new Set(paths).size).toBe(paths.length)
    expect(pagePaths.home).toBe('/')
  })

  it('地址能认回页面，末尾多一个斜杠也认', () => {
    expect(pageFromPath('/')).toBe('home')
    expect(pageFromPath('/about')).toBe('about')
    expect(pageFromPath('/about/')).toBe('about')
  })

  it('不认识的地址返回 null，已经取消的洽谈试点页也是', () => {
    expect(pageFromPath('/contact')).toBeNull()
    expect(pageFromPath('/demo')).toBeNull()
    expect(pageFromPath('/about/team')).toBeNull()
  })

  it('旧锚点转到对应的页面', () => {
    expect(pageFromLegacyHash('#services')).toBe('services')
    expect(pageFromLegacyHash('#contact')).toBeNull()
    expect(pageFromLegacyHash('#team')).toBe('about')
    expect(pageFromLegacyHash('#demo')).toBeNull()
    expect(pageFromLegacyHash('')).toBeNull()
  })

  it('导航里的每一项都指向一个存在的页面', () => {
    for (const link of nav.links) {
      expect(pagePaths[link.page], link.label).toBeDefined()
    }
  })
})
