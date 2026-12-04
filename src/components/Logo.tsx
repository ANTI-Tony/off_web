import { siteConfig } from '../config/site.ts'
import { publicUrl } from '../lib/dom.ts'
import { latinLang } from '../lib/typography.ts'

/**
 * 品牌标志。
 *
 * 替换位：在 src/config/site.ts 里填 logo.src（图片放在 public/ 下）后，
 * 这里会自动改用图片。没有图片时显示品牌名文字标。
 */
export function Logo() {
  const { brandName, logo } = siteConfig
  const wordmark = (
    <span className="logo__text" lang={latinLang(brandName)}>
      {brandName}
    </span>
  )

  if (!logo.src) return wordmark

  return (
    <>
      {/* 图片旁边已有文字标时，图片本身不再重复朗读品牌名。 */}
      <img
        className="logo__img"
        src={publicUrl(logo.src)}
        alt={logo.includesWordmark ? brandName : ''}
        decoding="async"
      />
      {!logo.includesWordmark && wordmark}
    </>
  )
}
