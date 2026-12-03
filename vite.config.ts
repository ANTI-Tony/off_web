import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { siteConfig } from './src/config/site.ts'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/** 把 src/config/site.ts 里的标题和描述写进 index.html，保证只有一处需要维护。 */
function siteMeta(): Plugin {
  return {
    name: 'site-meta',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replaceAll('__SITE_TITLE__', escapeHtml(siteConfig.pageTitle))
          .replaceAll('__SITE_DESCRIPTION__', escapeHtml(siteConfig.pageDescription)),
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // 相对路径：构建产物放在域名根目录或任意子目录下都能直接打开。
  base: './',
  plugins: [react(), siteMeta()],
  test: {
    include: ['src/**/*.test.ts'],
    // 对比度测试要读取 tokens.css 的原文；Vitest 默认把样式文件当作空内容。
    css: true,
  },
})
