/**
 * 一把静止的剑（线稿）。浏览器拿不到 WebGL、或三维场景没能加载时，用它代替首屏的画面。
 * 比例和三维的那把一致：悬线、柄头、剑柄、护手、剑身。悬线留得长一些，柄头不会顶到页眉。
 */
export function SwordFallback() {
  return (
    <svg
      className="sword-fallback"
      viewBox="0 -90 200 730"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-sword-fallback
    >
      {/* 悬线 */}
      <path d="M100 -90V86" opacity="0.5" />
      {/* 柄头 */}
      <path d="M100 86l13 17-13 17-13-17zM87 103h26" />
      {/* 剑柄和缠绕线 */}
      <path d="M94 120h12l2 96H92z" />
      <path d="M93 134l14 10M93 152l14 10M93 170l15 10M92 188l16 10M107 134l-14 10M107 152l-14 10M108 170l-15 10M108 188l-16 10" opacity="0.45" />
      {/* 护手 */}
      <path d="M22 226q78-14 156 0l-2 9q-76-11-152 0z" />
      {/* 剑身：两条刃和一条中脊 */}
      <path d="M77 232l8 318 15 78 15-78 8-318z" />
      <path d="M100 232v396" opacity="0.5" />
    </svg>
  )
}
