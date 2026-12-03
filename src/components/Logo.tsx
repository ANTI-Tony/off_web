import { siteConfig } from '../config/site.ts'
import { publicUrl } from '../lib/dom.ts'

/**
 * 品牌标志。
 *
 * 替换位：在 src/config/site.ts 里填 logo.src（图片放在 public/ 下）后，
 * 这里会自动改用图片。没有图片时显示「知序科技」文字标。
 */
export function Logo() {
  const { brandName, logo } = siteConfig

  if (!logo.src) {
    return <span className="logo__text">{brandName}</span>
  }

  return (
    <>
      {/* 图片旁边已有文字标时，图片本身不再重复朗读品牌名。 */}
      <img
        className="logo__img"
        src={publicUrl(logo.src)}
        alt={logo.includesWordmark ? brandName : ''}
        decoding="async"
      />
      {!logo.includesWordmark && <span className="logo__text">{brandName}</span>}
    </>
  )
}
