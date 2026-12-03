/**
 * 复制文字到剪贴板。成功返回 true，失败返回 false（由调用方展示可手动选取的全文）。
 *
 * 先用标准的 Clipboard API；它在非安全环境（例如用局域网 IP 在手机上打开）
 * 或权限被拒绝时不可用，这时退回到 execCommand。
 */
export async function copyText(text: string): Promise<boolean> {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // 权限被拒绝，继续尝试旧办法。
    }
  }
  return legacyCopy(text)
}

function legacyCopy(text: string): boolean {
  const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.setAttribute('aria-hidden', 'true')
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '0'
  textarea.style.width = '1px'
  textarea.style.height = '1px'
  textarea.style.opacity = '0'
  // 字号不小于 16px，避免 iOS 因聚焦输入框而放大页面。
  textarea.style.fontSize = '16px'
  document.body.appendChild(textarea)

  let copied = false
  try {
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    copied = document.execCommand('copy')
  } catch {
    copied = false
  } finally {
    textarea.remove()
    previouslyFocused?.focus({ preventScroll: true })
  }
  return copied
}

/** 选中一个元素里的全部文字，方便访客手动复制。 */
export function selectContents(element: HTMLElement): void {
  const selection = window.getSelection()
  if (!selection) return
  const range = document.createRange()
  range.selectNodeContents(element)
  selection.removeAllRanges()
  selection.addRange(range)
}
