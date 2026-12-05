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

/**
 * 让浏览器在解析样式表之前就开始下载英文字体，品牌名和口号不会先用系统字体显示、再跳一下。
 * 只在构建时生效（开发模式下没有打包产物，照常由样式表加载）。
 */
function fontPreload(): Plugin {
  return {
    name: 'font-preload',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, context) =>
        Object.keys(context.bundle ?? {})
          .filter((fileName) => /sora-[\w-]+\.woff2$/.test(fileName))
          .map((fileName) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${fileName}`, crossorigin: '' },
            injectTo: 'head' as const,
          })),
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // 站点分成几个页面（/about 这类地址），资源一律从域名根目录取。
  base: '/',
  plugins: [react(), siteMeta(), fontPreload()],
  build: {
    // 首屏的三维场景（three.js）单独成一个文件，页面打开之后才去取，约 540 kB（压缩后约 136 kB）。
    // 这个大小是预期之内的，把提醒的门槛放到它上面；页面一打开就下载的脚本仍然远低于默认的 500 kB。
    chunkSizeWarningLimit: 600,
  },
  test: {
    include: ['src/**/*.test.ts'],
    // 对比度测试要读取 tokens.css 的原文；Vitest 默认把样式文件当作空内容。
    css: true,
  },
})
