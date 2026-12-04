#!/usr/bin/env node
/**
 * 验收脚本：对生产构建（dist/）逐项核对验收清单，并重拍桌面和手机截图。
 *
 * 清单来自最初的开发计划第 6 节；2026-12-05 品牌改为 Damox、定位改为面向各行业，
 * 这里的期望文案随之更新，并加上「不再出现旧品牌名和律所措辞」的核对。
 * 同一天首页改为黑底，首屏换成随滚动变化的三维画面（一把悬着的剑），
 * 脚本相应增加了对画面、滚动叙事、入场动效、自定义光标和各种降级情况的核对。
 *
 * 用法：npm run verify（会先做一次生产构建，再跑本脚本）。
 * 需要本机装有 Google Chrome（脚本驱动系统里的 Chrome，不另外下载浏览器）。
 * 核对三维画面需要显卡：脚本会让无头 Chrome 用上显卡；拿不到硬件 WebGL 的机器上，
 * 这一部分会跳过并在输出里写明，其余照常核对。
 * 每次运行都会重拍 docs/screenshots/ 下的截图。
 *
 * 核对已经部署的站点：node scripts/verify.mjs --url https://你的网址/
 * 这种用法不做本地构建、不重拍截图，也不核对第二套配置，另外会检查线上的响应头。
 *
 * 期望值（材料摘录、草稿原文、标题、各区块文案）在这里单独写了一份，
 * 不从应用的数据文件里读，这样两边不一致时能查出来。改文案时两边都要改。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(root, 'dist')
const altDir = path.join(root, 'node_modules/.tmp/verify-alt-config')
const shotsDir = path.join(root, 'docs/screenshots')
const require = createRequire(import.meta.url)
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

// ---------- 期望的固定内容 ----------

const SPEC = {
  brand: 'Damox',
  slogan: 'Intelligent in your hand',
  title: 'Damox｜Intelligent in your hand',
  navLinks: [
    ['产品演示', 'demo'],
    ['适用场景', 'scenarios'],
    ['共建服务', 'services'],
    ['技术与研究', 'research'],
    ['团队', 'team'],
  ],
  heroTitle: '把智能，握在自己手里。',
  heroLead: '为各行各业的专业团队，开发在本地运行的行业小模型。',
  heroButtons: [
    ['体验材料核对', '#demo'],
    ['查看共建方案', '#services'],
  ],
  // 首屏画面的文字说明（给读屏软件）
  heroVisual: '一把用细线悬着的剑，剑尖朝下。',
  // 首屏下面的三段：小标题、标题、正文
  story: [
    ['名字的由来', '达摩克利斯之剑', 'Damox 的名字取自这把剑。传说里，它用一根马鬃悬在王座上方，坐在下面的人只能仰头看着。我们想把它取下来，交到使用者自己手里。'],
    ['行业小模型', '把一把剑，拆成许多个小模型', '我们为一类具体的工作训练一个专用的小模型，让它熟悉这个行业的材料和判断依据，并且能在你自己的设备上运行。'],
    ['本地协作', '从悬在头顶，到握在手里', '规划由电脑或内部服务器处理整批材料，手机负责查看与确认。资料不必离开本地，每个结论都能回到原始材料，最后由人确认。'],
  ],
  docs: {
    contract: { title: '服务合同 · 第 4 页', excerpt: '乙方提供系统实施咨询服务，服务费 80,000 元。' },
    bank: { title: '银行流水 · 第 2 页', excerpt: '4 月 12 日向乙方支付 80,000 元，摘要为咨询服务费。' },
    email: { title: '经办人说明邮件 · 第 1 页', excerpt: '经办人称款项于 4 月 10 日付出，项目已经交付。' },
    acceptance: { title: '验收单 · 第 1 页', excerpt: '项目于 4 月 18 日完成交付，双方代表已签收。' },
  },
  issueA: '这笔付款对应什么服务？',
  issueB: '实际付款日期是否一致？',
  draftA: '合同约定系统实施咨询服务，流水记载支付 80,000 元。现有材料中，交付情况仅见经办人陈述，待补验收记录。',
  sectionIds: ['demo', 'scenarios', 'services', 'research', 'team', 'contact'],
  sectionTitles: {
    demo: '一个问题，对应哪些材料？',
    scenarios: '不限行业，看的是工作本身',
    services: '与你的团队共同完成一个试点',
    research: '我们研究什么',
    team: '团队',
    contact: '从你们的一类重复工作开始',
  },
  demoLead: '选择一个事项，查看支持材料、尚缺的信息和待人工确认的结论。',
  demoNote: '演示使用虚构材料，在浏览器内运行，无需账号，也不上传文件。',
  // 行业、例子
  scenarios: [
    ['法律与财税', '合同审查、问询答复、尽职调查'],
    ['金融与保险', '授信资料审核、理赔材料核对'],
    ['制造与供应链', '质检记录核对、供应商资质审核'],
    ['零售与电商', '售后工单处理、订单与物流核对'],
    ['医疗与健康', '病历文书质控、医保材料核对'],
    ['各行业的内部职能', '付款核对、报销审核、合同台账'],
  ],
  // 标题、说明、交付物
  services: [
    ['梳理业务与验收标准', '与业务负责人回看一类高频工作，明确材料、复核步骤及基线耗时。', '业务清单和验收表'],
    ['部署本地工作台', '在约定设备上接通文档解析、出处定位与草稿审阅。', '可试用版本，使用者可以从草稿跳回原文'],
    ['用独立样本验证效果', '对比现有流程与工作台，记录包含返工在内的人工时间、关键遗漏和单件成本。', '试点评估报告'],
  ],
  research: [
    ['专业小模型训练', '从业务专家确认的“事项、依据、缺失材料”关系中构造样本，比较专项训练前后的表现。'],
    ['本地推理与设备协作', '规划由电脑或内部服务器处理整批材料，手机提供授权范围内的导入、查看与确认。'],
    ['从复核中持续学习', '事实修改写回对应任务，写作偏好更新模板。获授权且经过审核的共性错误进入候选训练集，新模型通过独立评测后发布。'],
  ],
  teamIntro:
    '我们是来自大模型研究与工程领域的团队，研究方向是大模型推理效率与计算分配，项目经历涵盖 OCR 文档处理和移动端开发。创办 Damox 的目的，是把智能交到使用者自己手里：让各行各业的团队在自己的设备上用上懂本行业的小模型，资料不必离开本地，每个结论都能回到原始材料，最后由人确认。',
  contactLead: '告诉我们哪类工作最费时间，以及资料需要在哪些设备上处理。',
  industries: ['法律与财税', '金融与保险', '制造与供应链', '零售与电商', '医疗与健康', '其他行业'],
  environments: ['办公电脑', '内部服务器', '手机查看与确认'],
  summaryFooter: '—— 在 Damox 官网生成，内容未经网络提交',
  footer: ['Damox', 'Intelligent in your hand', '行业专用小模型与本地工作台'],
  // 改名、改为通用定位之后，页面和构建产物里不应再出现的字样：旧品牌名、只对律所说的话、成员职务。
  retired: ['知序', '律所', '律师', '贵所', '所内', '案件', '案卷', '项目发起人'],
}

/** 找出一段文字里残留的旧字样。「税」只允许出现在「法律与财税」这个行业名里。 */
function findRetired(text) {
  const found = SPEC.retired.filter((word) => text.includes(word))
  if (text.replaceAll('法律与财税', '').includes('税')) found.push('税（行业名「法律与财税」以外）')
  return found
}

/** 第二套配置：用来验证填入邮箱、Logo、主体信息之后的表现。只用于本脚本，不改仓库里的配置。 */
const ALT = {
  email: 'pilot@example.com',
  logo: 'favicon.svg',
  entity: '示例主体名称（验收用）',
  icp: '示例备案号（验收用）',
}

/** 可以当文字读的构建产物。字体等二进制文件不在其中。 */
const TEXT_FILE = /\.(?:html|js|css|svg|txt)$/

/** 字体许可文件在站点里的位置（源文件在 public/licenses/）。 */
const FONT_LICENSE = 'licenses/OFL-Sora.txt'

const VIEWPORTS = {
  desktop: {
    label: '桌面 1440',
    context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  },
  mobile: {
    label: '手机 390',
    context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  },
}

// ---------- 结果记录 ----------

const results = []

/** 设了环境变量 VERIFY_VERBOSE=1 时，通过的项目也打印量到的数值，方便看离门槛还有多远。 */
const verbose = process.env.VERIFY_VERBOSE === '1'

function check(group, name, ok, detail = '') {
  results.push({ group, name, ok: Boolean(ok), detail })
  const mark = ok ? '✓' : '✗'
  console.log(`  ${mark} ${name}${(!ok || verbose) && detail ? `\n      ${detail}` : ''}`)
}

function section(title) {
  console.log(`\n${title}`)
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const show = (value) => JSON.stringify(value)

// ---------- 页面内的辅助函数 ----------

/** 读出演示当前的全部可见状态。 */
function readDemo(page) {
  return page.evaluate(() => {
    const all = (selector, scope = document) => [...scope.querySelectorAll(selector)]
    const text = (element) => (element ? element.textContent.replace(/\s+/g, ' ').trim() : '')
    const draft = document.querySelector('[data-draft-text]').cloneNode(true)
    draft.querySelectorAll('button').forEach((button) => button.remove())
    const addButton = document.querySelector('[data-action="add-acceptance"]')
    return {
      issue: all('.issue').find((button) => button.getAttribute('aria-pressed') === 'true')?.dataset.issue,
      issues: all('.issue').map((button) => ({ id: button.dataset.issue, text: text(button) })),
      materials: all('.material').map((material) => ({
        id: material.dataset.doc,
        role: text(material.querySelector('.material__role')),
        title: text(material.querySelector('.material__title')),
        excerpt: text(material.querySelector('.material__excerpt')),
        marks: all('mark', material).map((mark) => text(mark)),
        located: material.dataset.located === 'true',
        locatedText: text(material.querySelector('.material__located-label')),
      })),
      count: text(document.querySelector('.demo__count')),
      draft: draft.textContent,
      cites: all('[data-cite]').map((button) => button.dataset.cite),
      refs: all('[data-ref]').map((button) => text(button)),
      status: text(document.querySelector('.draft__status-label')),
      compare: all('.compare tbody tr').map((row) => all('td', row).map((cell) => text(cell))),
      compareFlag: text(document.querySelector('.compare__flag')),
      gaps: text(document.querySelector('.gaps')),
      note: text(document.querySelector('.draft__note')),
      notice: text(document.querySelector('.demo__notice')),
      addLabel: text(addButton),
      addDisabled: addButton.getAttribute('aria-disabled') === 'true',
    }
  })
}

/** 等页面停止滚动。 */
async function settle(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = window.scrollY
        let stable = 0
        const started = performance.now()
        const tick = () => {
          stable = window.scrollY === last ? stable + 1 : 0
          last = window.scrollY
          if (stable >= 6 || performance.now() - started > 3000) resolve()
          else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
  )
}

/** 区块顶部相对页眉底边的位置。正数表示标题露在页眉下方。 */
function anchorOffset(page, id) {
  return page.evaluate((sectionId) => {
    const header = document.querySelector('[data-site-header]').getBoundingClientRect()
    const target = document.getElementById(sectionId).getBoundingClientRect()
    const heading = document.querySelector(`#${sectionId} h2`).getBoundingClientRect()
    return {
      hash: location.hash,
      gap: Math.round(target.top - header.bottom),
      headingTop: Math.round(heading.top),
      headerBottom: Math.round(header.bottom),
      viewport: window.innerHeight,
      atBottom: Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1,
    }
  }, id)
}

/** 锚点跳转后，区块标题应露在页眉下方、仍在屏幕内。 */
function anchorOk(offset, id) {
  const clearOfHeader = offset.headingTop >= offset.headerBottom
  const nearTop = offset.gap >= 0 && offset.gap <= 40
  // 页面已经滚到底时，最后一个区块的顶部到不了页眉下方，只要求标题可见。
  const visible = offset.headingTop < offset.viewport
  return offset.hash === `#${id}` && clearOfHeader && (nearTop || (offset.atBottom && visible))
}

/** 找出被裁切、溢出或超出视口的文字。 */
function findTextProblems(page) {
  return page.evaluate(() => {
    const problems = []
    const viewportWidth = document.documentElement.clientWidth
    const describe = (element) =>
      `${element.tagName.toLowerCase()}${element.className && typeof element.className === 'string' ? '.' + element.className.trim().split(/\s+/).join('.') : ''}「${element.textContent.trim().slice(0, 16)}」`

    for (const element of document.querySelectorAll('body *')) {
      const style = getComputedStyle(element)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      // 只给读屏软件的内容、未聚焦的跳转链接是有意移出画面的。
      if (element.closest('.sr-only, .skip-link, svg, noscript')) continue
      if (style.position === 'absolute' && style.clip !== 'auto') continue
      if (element.closest('.compare thead') && getComputedStyle(element.closest('thead')).position === 'absolute') continue
      const ownText = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())
      if (!ownText) continue
      const rect = element.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue

      if (rect.right > viewportWidth + 0.5 || rect.left < -0.5) {
        problems.push(`超出视口：${describe(element)}`)
      }
      if (style.display !== 'inline' && element.tagName !== 'TEXTAREA') {
        if (element.scrollWidth > element.clientWidth + 1) problems.push(`内容比容器宽：${describe(element)}`)
        if (style.overflowY !== 'visible' && element.scrollHeight > element.clientHeight + 1) {
          problems.push(`纵向被裁切：${describe(element)}`)
        }
      }
      for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const parentStyle = getComputedStyle(parent)
        if (parentStyle.overflowX === 'visible' && parentStyle.overflowY === 'visible') continue
        const box = parent.getBoundingClientRect()
        if (rect.right > box.right + 0.5 || rect.left < box.left - 0.5 || rect.bottom > box.bottom + 0.5 || rect.top < box.top - 0.5) {
          problems.push(`被上层容器裁切：${describe(element)}`)
        }
      }
    }
    return [...new Set(problems)]
  })
}

/** 页面和演示区是否有横向溢出。 */
function readOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement
    const demo = document.querySelector('.demo')
    const box = demo.getBoundingClientRect()
    const escaping = [...demo.querySelectorAll('*')].filter((element) => {
      const style = getComputedStyle(element)
      if (style.display === 'none' || (style.position === 'absolute' && style.clip !== 'auto')) return false
      const rect = element.getBoundingClientRect()
      if (rect.width === 0) return false
      return rect.right > box.right + 0.5 || rect.left < box.left - 0.5
    })
    return {
      page: doc.scrollWidth - doc.clientWidth,
      demo: demo.scrollWidth - demo.clientWidth,
      demoWidth: Math.round(box.width),
      viewport: doc.clientWidth,
      escaping: escaping.slice(0, 5).map((element) => `${element.tagName.toLowerCase()}.${element.className}`),
    }
  })
}

/** 用键盘走到某个元素：反复按 Tab（或 Shift+Tab），直到焦点落在它上面。 */
async function tabUntil(page, selector, { shift = false, max = 90 } = {}) {
  for (let presses = 1; presses <= max; presses++) {
    await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab')
    const reached = await page.evaluate((target) => document.activeElement?.matches(target) ?? false, selector)
    if (reached) return presses
  }
  throw new Error(`按了 ${max} 次 ${shift ? 'Shift+Tab' : 'Tab'} 仍走不到 ${selector}`)
}

/** 当前焦点上是否画着清晰的焦点线。 */
function focusRing(page) {
  return page.evaluate(() => {
    const active = document.activeElement
    // 单选框和复选框的焦点线画在包着它的整块标签上。
    const target = active.closest('.choice') ?? active
    const style = getComputedStyle(target)
    return { visible: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2, width: style.outlineWidth }
  })
}

async function runAxe(page) {
  await page.addScriptTag({ content: axeSource })
  return page.evaluate(async () => {
    const outcome = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return outcome.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      count: violation.nodes.length,
      sample: violation.nodes[0]?.target?.join(' ') ?? '',
      summary: violation.nodes[0]?.failureSummary?.split('\n').slice(0, 2).join(' ') ?? '',
    }))
  })
}

function watchErrors(page) {
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  return errors
}

// ---------- 首屏画面的辅助函数 ----------

/**
 * 无头 Chrome 默认不用显卡，页面会判断为「没有硬件 WebGL」而只显示线稿。
 * 这几个参数让它用上显卡，这样才能核对首屏的三维画面。
 */
const GPU_ARGS = ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])]

/** 这个浏览器能不能拿到硬件 WebGL2。判断方式和页面里的一样（见 src/three/SwordScene.ts）。 */
async function hasHardwareWebGL(browser) {
  const page = await browser.newPage()
  const ok = await page.evaluate(() =>
    Boolean(document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })),
  )
  await page.close()
  return ok
}

/** 等首屏的画面就绪：三维场景画出来了（webgl），或者已经换成线稿（fallback）。 */
async function storyReady(page) {
  await page.waitForFunction(
    () => {
      const story = document.querySelector('[data-story]')
      return Boolean(story) && story.dataset.visual !== 'loading'
    },
    null,
    { timeout: 15000 },
  )
  return page.evaluate(() => document.querySelector('[data-story]').dataset.visual)
}

/** 滚到首屏叙事的第几段：0 是首屏，1 到 3 是后面三段，可以带小数（两段之间）。 */
function scrollToBeat(page, beat) {
  return page.evaluate((target) => {
    const story = document.querySelector('[data-story]')
    const panels = [...story.querySelectorAll('.story__panel')]
    const base = story.getBoundingClientRect().top + window.scrollY
    const index = Math.min(panels.length - 2, Math.floor(target))
    const from = panels[index].offsetTop
    const to = panels[index + 1].offsetTop
    window.scrollTo({ top: base + from + (to - from) * (target - index), behavior: 'instant' })
  }, beat)
}

/** 首屏叙事当前的状态：演到第几段、每段文字的透明度和位置、页眉是不是透明的。 */
function readStory(page) {
  return page.evaluate(() => {
    const story = document.querySelector('[data-story]')
    const stage = story.querySelector('.story__stage')
    const header = document.querySelector('[data-site-header]')
    const contents = [...story.querySelectorAll('[data-story-content]')]
    const fallback = story.querySelector('[data-sword-fallback]')
    const alpha = (color) => {
      const parts = color.match(/[\d.]+/g) ?? []
      return parts.length === 4 ? Number(parts[3]) : 1
    }
    const box = fallback?.getBoundingClientRect()
    return {
      visual: story.dataset.visual,
      animated: story.dataset.animated,
      beat: Number(story.dataset.beat),
      opacity: contents.map((content) => Number(Number(getComputedStyle(content).opacity).toFixed(2))),
      tops: contents.map((content) => Math.round(content.getBoundingClientRect().top)),
      stage: getComputedStyle(stage).position,
      // 整段叙事有几屏高
      screens: Number((story.getBoundingClientRect().height / window.innerHeight).toFixed(2)),
      header: {
        bottom: Math.round(header.getBoundingClientRect().bottom),
        solid: header.dataset.solid,
        alpha: alpha(getComputedStyle(header).backgroundColor),
      },
      fallback: box ? { top: Math.round(box.top), bottom: Math.round(box.bottom), center: Math.round(box.left + box.width / 2) } : null,
      width: document.documentElement.clientWidth,
      height: window.innerHeight,
    }
  })
}

/** 把文字、页眉和光标藏起来，只拍首屏的画面（画布或线稿）。 */
async function captureStage(page) {
  const hide = await page.addStyleTag({
    content: '.story__panels, [data-site-header], [data-cursor-layer] { visibility: hidden !important }',
  })
  const clip = await page.evaluate(() => {
    const box = document.querySelector('.story__stage').getBoundingClientRect()
    const top = Math.max(0, box.top)
    return { x: 0, y: top, width: document.documentElement.clientWidth, height: Math.max(1, Math.min(window.innerHeight, box.bottom) - top) }
  })
  const png = await page.screenshot({ clip })
  await hide.evaluate((node) => node.remove())
  return { base64: png.toString('base64'), clip }
}

/**
 * 数出一张画面里亮的像素，量出它们占的范围，并数出有几团。单位都是 CSS 像素。
 * 只有那把剑时是一团；散开重聚之后，每个小模型各是一团。
 */
function measureLight(page, shot, guard = 0) {
  return page.evaluate(async ({ base64, clip, guard }) => {
    const image = new Image()
    image.src = `data:image/png;base64,${base64}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.drawImage(image, 0, 0)
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
    const scale = width / clip.width

    // 画面是黑白的，看绿色通道就够了。把画面分成 6 个 CSS 像素见方的小格，记下每格里亮点的数量。
    const cell = Math.round(6 * scale)
    const columns = Math.ceil(width / cell)
    const rows = Math.ceil(height / cell)
    const counts = new Uint16Array(columns * rows)
    let strong = 0
    // 悬线有没有伸进页眉上有文字的那一行：画面正中左右各 24 个 CSS 像素、顶端往下 guard 个像素的范围里，
    // 数一数不算暗的点。悬线很细也不算亮，所以这里的门槛比上面低得多。
    // 实测（有动画时）：悬线淡出，这个数是 0 到 1，偶尔有一颗星点；把淡出去掉，则在 20 以上。
    // 静止的那一帧里悬线本来就暗得多，去不去掉淡出都数不到，这一项在那里只起兜底作用。
    let aboveGuard = 0
    const guardRow = (guard - clip.y) * scale
    const guardLeft = width / 2 - 24 * scale
    const guardRight = width / 2 + 24 * scale
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const value = data[(y * width + x) * 4 + 1]
        if (value >= 30 && y < guardRow && x >= guardLeft && x < guardRight) aboveGuard++
        if (value < 140) continue
        strong++
        counts[Math.floor(y / cell) * columns + Math.floor(x / cell)]++
      }
    }

    // 一格里至少有 3 个 CSS 像素大小的亮点才算数：背景里零星的星点、那根细悬线都不算。
    const need = 3 * scale * scale
    const lit = (index) => counts[index] >= need
    // 把挨着的格子连成团。中间只隔一格的也算挨着：线稿一样的剑柄、缠绕线之间有小空隙。
    const seen = new Uint8Array(columns * rows)
    const blobs = []
    for (let start = 0; start < counts.length; start++) {
      if (seen[start] || !lit(start)) continue
      const blob = { cells: 0, left: columns, right: -1, top: rows, bottom: -1 }
      const queue = [start]
      seen[start] = 1
      while (queue.length > 0) {
        const index = queue.pop()
        const x = index % columns
        const y = (index - x) / columns
        blob.cells++
        blob.left = Math.min(blob.left, x)
        blob.right = Math.max(blob.right, x)
        blob.top = Math.min(blob.top, y)
        blob.bottom = Math.max(blob.bottom, y)
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx
            const ny = y + dy
            if (nx < 0 || ny < 0 || nx >= columns || ny >= rows) continue
            const next = ny * columns + nx
            if (seen[next] || !lit(next)) continue
            seen[next] = 1
            queue.push(next)
          }
        }
      }
      // 只有两三格大的不算一团（连线上移动的亮点）。
      if (blob.cells >= 6) blobs.push(blob)
    }

    const size = 6
    const offset = Math.round(clip.y)
    const summary = { strong: Math.round(strong / scale ** 2), aboveGuard: Math.round(aboveGuard / scale ** 2) }
    if (blobs.length === 0) return { ...summary, blobs: 0, left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, center: 0 }
    const left = Math.min(...blobs.map((blob) => blob.left)) * size
    const right = (Math.max(...blobs.map((blob) => blob.right)) + 1) * size
    const top = offset + Math.min(...blobs.map((blob) => blob.top)) * size
    const bottom = offset + (Math.max(...blobs.map((blob) => blob.bottom)) + 1) * size
    return {
      ...summary,
      blobs: blobs.length,
      left,
      right,
      top,
      bottom,
      width: right - left,
      height: bottom - top,
      center: Math.round((left + right) / 2),
    }
  }, { ...shot, guard })
}

/**
 * 比较同一时刻的两帧画面：before 里空着的地方，after 里新亮起来多少个像素（fresh）；
 * 反过来，before 里亮着、after 里没有了的有多少（lost）。
 * 用来确认小模型之间画出了连线：连线穿过的是原本空着的地方，而小模型本身没有变。
 */
function compareLight(page, before, after) {
  return page.evaluate(
    async ({ before, after }) => {
      const load = async (base64) => {
        const image = new Image()
        image.src = `data:image/png;base64,${base64}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const context = canvas.getContext('2d', { willReadFrequently: true })
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, canvas.width, canvas.height)
      }
      const a = await load(before.base64)
      const b = await load(after.base64)
      if (a.width !== b.width || a.height !== b.height) return { fresh: 0, lost: 0, sameSize: false }
      const scale = a.width / before.clip.width
      const cell = Math.round(8 * scale)
      const columns = Math.ceil(a.width / cell)
      const rows = Math.ceil(a.height / cell)
      const occupied = (image) => {
        const grid = new Uint8Array(columns * rows)
        for (let y = 0; y < image.height; y++) {
          for (let x = 0; x < image.width; x++) {
            if (image.data[(y * image.width + x) * 4 + 1] >= 40) grid[Math.floor(y / cell) * columns + Math.floor(x / cell)] = 1
          }
        }
        return grid
      }
      // 另一帧里，这个像素所在的小格和它周围一圈都是空的，才算「新亮起来」。
      const count = (image, grid) => {
        let total = 0
        for (let y = 0; y < image.height; y++) {
          for (let x = 0; x < image.width; x++) {
            if (image.data[(y * image.width + x) * 4 + 1] < 70) continue
            const cx = Math.floor(x / cell)
            const cy = Math.floor(y / cell)
            let near = false
            for (let dy = -1; dy <= 1 && !near; dy++) {
              for (let dx = -1; dx <= 1 && !near; dx++) {
                const nx = cx + dx
                const ny = cy + dy
                near = nx >= 0 && ny >= 0 && nx < columns && ny < rows && grid[ny * columns + nx] === 1
              }
            }
            if (!near) total++
          }
        }
        return Math.round(total / scale ** 2)
      }
      return { fresh: count(b, occupied(a)), lost: count(a, occupied(b)), sameSize: true }
    },
    { before, after },
  )
}

/** 一段时间里页面重绘了多少次（页面打开前要先装好计数，见 checkStoryAnimated）。 */
async function countFrames(page, duration) {
  const before = await page.evaluate(() => window.__frames)
  await page.waitForTimeout(duration)
  return (await page.evaluate(() => window.__frames)) - before
}

/**
 * 用停住的模拟时钟打开页面：动画只在脚本推进时间时才前进，
 * 所以同样的步骤每次得到的画面完全一样。用来比较两帧画面，以及拍不随运行变化的截图。
 */
async function openPaused(browser, viewport, url) {
  const context = await browser.newContext({ ...viewport.context, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  await page.goto(url, { waitUntil: 'networkidle' })
  await storyReady(page)
  await page.evaluate(() => document.fonts.ready)
  await page.clock.runFor(8)
  return { context, page }
}

/** 配合 openPaused：滚到第几段，把模拟时间推进 4 秒，让画面演完这一段。 */
async function holdBeat(page, beat) {
  await scrollToBeat(page, beat)
  // 滚动事件和布局测量走的是真实时间，稍等它们送达。
  await page.waitForTimeout(300)
  await page.clock.runFor(4000)
  // 画布淡入、页眉变色是样式过渡，同样走真实时间。
  await page.waitForTimeout(1600)
}

// ---------- 各项核对 ----------

async function checkBasics(page, group) {
  const info = await page.evaluate((ids) => ({
    lang: document.documentElement.lang,
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content ?? '',
    h1: document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim(),
    lead: document.querySelector('.story__lead').textContent.trim(),
    bodyFont: parseFloat(getComputedStyle(document.body).fontSize),
    lineHeight: parseFloat(getComputedStyle(document.body).lineHeight) / parseFloat(getComputedStyle(document.body).fontSize),
    container: Math.round(document.querySelector('.container').getBoundingClientRect().width),
    statusTags: [...document.querySelectorAll('.tag--status')].map((tag) => tag.textContent.trim()),
    demoTags: [...document.querySelectorAll('.tag--demo')].map((tag) => tag.textContent.trim()),
    sectionTitles: Object.fromEntries(ids.map((id) => [id, document.querySelector(`#${id} h2`)?.textContent.trim()])),
    sectionOrder: [...document.querySelectorAll('main > section[id]')].map((element) => element.id),
    brand: document.querySelector('[data-site-header] .logo__text')?.textContent.trim() ?? '',
    slogan: {
      text: document.querySelector('.story__slogan')?.textContent.trim() ?? '',
      lang: document.querySelector('.story__slogan')?.getAttribute('lang') ?? '',
    },
    h1Count: document.querySelectorAll('h1').length,
    heroButtons: [...document.querySelectorAll('.story__actions a')].map((link) => [link.textContent.trim(), link.getAttribute('href')]),
    visual: {
      role: document.querySelector('.story__stage')?.getAttribute('role') ?? '',
      label: document.querySelector('.story__stage')?.getAttribute('aria-label') ?? '',
    },
    story: [...document.querySelectorAll('[data-story-beat]')].map((beat) => {
      // 小标题前面的 01、02、03 是装饰，不算在文案里。
      const eyebrow = beat.querySelector('.story__eyebrow').cloneNode(true)
      eyebrow.querySelector('.story__no')?.remove()
      return [eyebrow.textContent.trim(), beat.querySelector('h2').textContent.trim(), beat.querySelector('.story__body').textContent.trim()]
    }),
    demoNote: document.querySelector('[data-demo-note]')?.textContent.trim() ?? '',
    scenarios: [...document.querySelectorAll('.scenario')].map((item) => [
      item.querySelector('.scenario__name').textContent.trim(),
      item.querySelector('.scenario__examples > span:last-child').textContent.trim(),
    ]),
    scenariosNote: document.querySelector('.scenarios__note')?.textContent.trim() ?? '',
    teamIntro: document.querySelector('[data-team-intro]')?.textContent.trim() ?? '',
    teamText: document.getElementById('team').textContent,
    memberCards: document.querySelectorAll('.member, .member__name, .member__avatar').length,
    allText: [document.title, document.querySelector('meta[name="description"]')?.content ?? '', document.body.textContent].join('\n'),
    footer: document.querySelector('footer').textContent,
    demoLead: document.querySelector('#demo .section__lead').textContent.trim(),
    services: [...document.querySelectorAll('.service')].map((item) => [
      item.querySelector('.service__title').textContent.trim(),
      item.querySelector('.service__body').textContent.trim(),
      item.querySelector('.service__deliverable > span:last-child').textContent.trim(),
    ]),
    servicesTags: [...document.querySelectorAll('#services .tag')].map((tag) => tag.textContent.trim()),
    servicesNote: document.querySelector('.services__note').textContent.trim(),
    research: [...document.querySelectorAll('.topic')].map((item) => [
      item.querySelector('.topic__title').textContent.trim(),
      item.querySelector('.topic__body').textContent.trim(),
    ]),
    images: [...document.querySelectorAll('main img')].length,
  }), SPEC.sectionIds)
  check(group, '页面语言为中文（zh-CN）', info.lang === 'zh-CN', info.lang)
  check(group, `浏览器标题为「${SPEC.title}」`, info.title === SPEC.title, info.title)
  check(group, '页面描述已设置，说明 Damox 做什么、面向各行各业', info.description.includes(SPEC.brand) && info.description.includes('行业小模型') && info.description.includes('各行各业'), info.description)
  check(group, `页眉品牌名为「${SPEC.brand}」`, info.brand === SPEC.brand, info.brand)
  check(group, `首屏显示口号「${SPEC.slogan}」，并标为英文`, info.slogan.text === SPEC.slogan && info.slogan.lang === 'en', show(info.slogan))
  check(group, '首屏标题与正文同预期一致，正文写明面向各行各业；全页只有这一个一级标题', info.h1 === SPEC.heroTitle && info.lead === SPEC.heroLead && info.lead.includes('各行各业') && info.h1Count === 1, `${info.h1} / ${info.lead} / h1×${info.h1Count}`)
  check(group, '首屏两个按钮：「体验材料核对」和「查看共建方案」', same(info.heroButtons, SPEC.heroButtons), show(info.heroButtons))
  check(group, '首屏的画面带有给读屏软件的文字说明', info.visual.role === 'img' && info.visual.label === SPEC.heroVisual, show(info.visual))
  check(group, '首屏下面的三段（名字的由来、行业小模型、本地协作）：小标题、标题、正文与预期逐字一致', same(info.story, SPEC.story), show(info.story))
  check(group, '第一段写明名字出自达摩克利斯之剑；讲到还没做出来的本地协作时保留「规划」二字', info.story.length === 3 && info.story[0][1].includes('达摩克利斯') && info.story[0][2].startsWith(SPEC.brand) && info.story[2][2].startsWith('规划'), show(info.story.map((beat) => beat[2].slice(0, 12))))
  check(group, '六个区块按「演示、适用场景、共建服务、研究、团队、合作」排列，标题同预期一致', same(info.sectionOrder, SPEC.sectionIds) && same(info.sectionTitles, SPEC.sectionTitles), show({ order: info.sectionOrder, titles: info.sectionTitles }))
  check(group, '产品区说明与预期一致；演示下方写明用的是虚构材料、在浏览器内运行、不上传文件', info.demoLead === SPEC.demoLead && info.demoNote === SPEC.demoNote, `${info.demoLead} / ${info.demoNote}`)
  check(group, '适用场景：六个行业及例子与预期逐字一致', same(info.scenarios, SPEC.scenarios), show(info.scenarios))
  check(group, '适用场景写明是举例，不代表已有客户或已上线的产品；没有任何数字', info.scenariosNote.includes('举例') && info.scenariosNote.includes('不代表已有客户') && !/\d/.test(info.scenarios.flat().join('') + info.scenariosNote), info.scenariosNote)
  check(group, '共建服务：三项服务的名称、说明、交付物与预期逐字一致', same(info.services, SPEC.services), show(info.services))
  check(group, '共建服务标注为「拟议方案」，没有写试点周期、节时数字或价格', info.servicesTags.includes('拟议方案') && info.servicesNote.includes('拟议方案') && !/\d/.test(info.services.flat().join('') + info.servicesNote), show([info.servicesTags, info.servicesNote]))
  check(group, '技术与研究：三项内容与预期逐字一致', same(info.research, SPEC.research), show(info.research))
  check(group, '团队是一段介绍：以「我们是来自」开头，写明目的，与预期逐字一致', info.teamIntro === SPEC.teamIntro && info.teamIntro.startsWith('我们是来自') && info.teamIntro.includes('目的'), info.teamIntro)
  const squeeze = (text) => text.replace(/\s+/g, '')
  check(group, '团队区只有标题、这一段介绍和落款，没有成员卡片、头像、照片或机构标志', info.memberCards === 0 && info.images === 0 && squeeze(info.teamText) === squeeze(['关于我们', '团队', SPEC.teamIntro, SPEC.brand, SPEC.slogan].join('')), show({ cards: info.memberCards, images: info.images, text: squeeze(info.teamText).slice(0, 60) }))
  const retired = findRetired(info.allText)
  check(group, '全页（含标题和描述）不再出现旧品牌名和只对律所说的话', retired.length === 0, show(retired))
  check(group, '页面标注「共建规划中」，演示标注「虚构材料演示」', info.statusTags.includes('共建规划中') && info.demoTags.includes('虚构材料演示'), show([info.statusTags, info.demoTags]))
  check(group, '页脚含品牌名、口号与一句话定位', SPEC.footer.every((piece) => info.footer.includes(piece)), info.footer.slice(0, 80))
  check(group, `正文字号 ${info.bodyFont}px、行高 ${info.lineHeight.toFixed(2)}（要求 16–18px、约 1.7）`, info.bodyFont >= 16 && info.bodyFont <= 18 && Math.abs(info.lineHeight - 1.7) < 0.05)
  return info
}

async function checkNavigation(page, group, mode) {
  const header = '[data-site-header]'

  if (mode === 'desktop') {
    const visibleLinks = await page.$$eval(`${header} .site-nav__link`, (links) =>
      links.filter((link) => link.offsetParent !== null).map((link) => [link.textContent.trim(), link.getAttribute('href').slice(1)]),
    )
    check(group, '页眉导航依次为：产品演示、适用场景、共建服务、技术与研究、团队', same(visibleLinks, SPEC.navLinks), show(visibleLinks))
    for (const [label, id] of SPEC.navLinks) {
      await page.click(`${header} .site-nav__link[href="#${id}"]`)
      await settle(page)
      const offset = await anchorOffset(page, id)
      check(group, `点击「${label}」到达对应区块，标题没有被页眉挡住`, anchorOk(offset, id), show(offset))
    }
    await page.click(`${header} .site-nav__cta a`)
    await settle(page)
    check(group, '点击「洽谈试点」到达合作区', anchorOk(await anchorOffset(page, 'contact'), 'contact'), show(await anchorOffset(page, 'contact')))
    const current = await page.$eval(`${header} .site-nav__link[href="#team"]`, (link) => link.getAttribute('aria-current'))
    await page.click(`${header} .site-nav__link[href="#research"]`)
    await settle(page)
    const marked = await page.$$eval(`${header} .site-nav__link[aria-current="true"]`, (links) => links.map((link) => link.textContent.trim()))
    check(group, '导航标出当前所在区块', same(marked, ['技术与研究']) && current !== 'true', show(marked))
  } else {
    const toggle = `${header} .menu-toggle`
    const state = () =>
      page.evaluate(() => {
        const button = document.querySelector('.menu-toggle')
        const nav = document.getElementById('site-nav')
        return {
          expanded: button.getAttribute('aria-expanded'),
          label: button.textContent.trim(),
          navVisible: nav.offsetParent !== null && nav.getBoundingClientRect().height > 0,
          links: [...nav.querySelectorAll('.site-nav__link')].filter((link) => link.offsetParent !== null).map((link) => link.textContent.trim()),
        }
      })
    const closed = await state()
    check(group, '手机导航默认收起，按钮写着「菜单」', closed.expanded === 'false' && !closed.navVisible && closed.label === '菜单', show(closed))
    await page.click(toggle)
    const opened = await state()
    check(group, '点「菜单」展开，五个导航项都在，按钮变为「收起」', opened.expanded === 'true' && opened.navVisible && same(opened.links, SPEC.navLinks.map(([label]) => label)) && opened.label === '收起', show(opened))
    await page.click(toggle)
    const reclosed = await state()
    check(group, '再点一次收起', reclosed.expanded === 'false' && !reclosed.navVisible, show(reclosed))

    for (const [label, id] of SPEC.navLinks) {
      await page.click(toggle)
      await page.click(`#site-nav .site-nav__link[href="#${id}"]`)
      await settle(page)
      const offset = await anchorOffset(page, id)
      const after = await state()
      check(group, `展开后点「${label}」到达对应区块，菜单自动收起`, anchorOk(offset, id) && after.expanded === 'false', show({ offset, after }))
    }

    await page.click(toggle)
    await page.keyboard.press('Escape')
    const escaped = await state()
    const focusOnToggle = await page.evaluate(() => document.activeElement?.classList.contains('menu-toggle'))
    check(group, '按 Esc 收起菜单，焦点回到按钮', escaped.expanded === 'false' && focusOnToggle, show(escaped))

    await page.click(toggle)
    await page.tap('#contact h2', { force: true }).catch(() => page.mouse.click(195, 700))
    const outside = await state()
    check(group, '点菜单以外的地方也会收起', outside.expanded === 'false', show(outside))

    await page.click(`${header} .site-header__mobile a[href="#contact"]`)
    await settle(page)
    check(group, '页眉上的「洽谈试点」到达合作区', anchorOk(await anchorOffset(page, 'contact'), 'contact'), show(await anchorOffset(page, 'contact')))
  }

  await page.evaluate(() => window.scrollTo(0, 0))
  await page.click('.story__actions a[href="#demo"]')
  await settle(page)
  check(group, '首屏主按钮「体验材料核对」到达产品演示', anchorOk(await anchorOffset(page, 'demo'), 'demo'), show(await anchorOffset(page, 'demo')))
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.click('.story__actions a[href="#services"]')
  await settle(page)
  check(group, '首屏次按钮「查看共建方案」到达共建服务', anchorOk(await anchorOffset(page, 'services'), 'services'), show(await anchorOffset(page, 'services')))

  await page.click(`${header} .site-header__brand`)
  await settle(page)
  const top = await page.evaluate(() => window.scrollY)
  check(group, '点击品牌标志回到页面顶部', top === 0, `scrollY=${top}`)

  const footerLinks = await page.$$eval('footer nav a', (links) => links.map((link) => link.getAttribute('href')))
  check(group, '页脚导航包含六个区块', same(footerLinks, SPEC.sectionIds.map((id) => `#${id}`)), show(footerLinks))

  const order = await page.evaluate(() => ({
    afterStory: document.querySelector('[data-story]').nextElementSibling?.id,
    demoCount: document.querySelectorAll('.demo').length,
  }))
  check(group, '首屏那几段之后紧接完整演示，全页只有一份演示', order.afterStory === 'demo' && order.demoCount === 1, show(order))
}

async function checkDemo(page, group, mode) {
  const click = (selector) => page.click(selector)
  const marksOf = (state, id) => state.materials.find((material) => material.id === id)?.marks ?? null
  const roleOf = (state, id) => state.materials.find((material) => material.id === id)?.role ?? null
  const inViewport = (id) =>
    page.evaluate((docId) => {
      const header = document.querySelector('[data-site-header]').getBoundingClientRect()
      const rect = document.getElementById(`demo-material-${docId}`).getBoundingClientRect()
      return rect.top >= header.bottom - 1 && rect.bottom <= window.innerHeight + 1
    }, id)

  await page.evaluate(() => document.getElementById('demo').scrollIntoView())

  // 初始状态：事项 A
  const initial = await readDemo(page)
  const firstThree = ['contract', 'bank', 'email']
  check(group, '默认选中事项 A，并用文字标出「当前查看」', initial.issue === 'A' && initial.issues[0].text.includes('当前查看') && initial.issues[0].text.includes(SPEC.issueA) && initial.issues[1].text.includes(SPEC.issueB), show(initial.issues))
  check(
    group,
    '三份材料的出处、页码、摘录与预期一致',
    same(initial.materials.map((material) => [material.id, material.title, material.excerpt]), firstThree.map((id) => [id, SPEC.docs[id].title, SPEC.docs[id].excerpt])) && initial.count === '共 3 份',
    show(initial.materials.map((material) => [material.title, material.excerpt])),
  )
  check(group, '事项 A 的草稿与预期一字不差', initial.draft === SPEC.draftA, initial.draft)
  check(group, '事项 A 展示合同与流水引用，经办人邮件标为「经办人陈述」', roleOf(initial, 'contract') === '支持材料' && roleOf(initial, 'bank') === '支持材料' && roleOf(initial, 'email') === '经办人陈述' && same(initial.cites, ['contract', 'bank', 'email']), show({ roles: initial.materials.map((m) => m.role), cites: initial.cites }))
  check(group, '事项 A 高亮合同的服务内容与金额、流水的金额与摘要', same(marksOf(initial, 'contract'), ['系统实施咨询服务', '服务费 80,000 元']) && same(marksOf(initial, 'bank'), ['支付 80,000 元', '咨询服务费']), show([marksOf(initial, 'contract'), marksOf(initial, 'bank')]))
  check(group, '事项 A 的状态写明「待补验收记录」，并列出尚缺的验收记录', initial.status === '待补验收记录' && initial.gaps.includes('验收记录'), `${initial.status} / ${initial.gaps}`)

  // 点击引用，定位并高亮摘录
  await click('[data-cite="contract"]')
  await settle(page)
  const located = await readDemo(page)
  const contract = located.materials.find((material) => material.id === 'contract')
  check(group, '点击草稿里的引用 1，定位到服务合同摘录并写明「已定位」', contract.located && contract.locatedText === '已定位' && located.materials.filter((m) => m.located).length === 1 && (await inViewport('contract')), show(located.materials.map((m) => [m.id, m.located])))
  check(group, '定位结果有文字提示', located.notice.includes('已定位到材料 1') && located.notice.includes('服务合同 · 第 4 页'), located.notice)
  await click('[data-ref="bank"]')
  await settle(page)
  const relocated = await readDemo(page)
  check(group, '点击引用列表里的银行流水，定位移到流水摘录', same(relocated.materials.filter((m) => m.located).map((m) => m.id), ['bank']) && (await inViewport('bank')) && relocated.refs.some((ref) => ref.includes('银行流水 · 第 2 页') && ref.includes('已定位')), show(relocated.refs))

  // 切换到事项 B
  await click('[data-issue="B"]')
  const b = await readDemo(page)
  check(group, '切到事项 B：草稿随之变化，并列 4 月 10 日与 4 月 12 日', b.issue === 'B' && b.draft !== initial.draft && b.draft.includes('4 月 10 日') && b.draft.includes('4 月 12 日'), b.draft)
  check(group, '事项 B 展示邮件和流水，合同标为「本事项未引用」', same(b.cites, ['email', 'bank']) && roleOf(b, 'email') === '经办人陈述' && roleOf(b, 'bank') === '支持材料' && roleOf(b, 'contract') === '本事项未引用', show({ cites: b.cites, roles: b.materials.map((m) => [m.id, m.role]) }))
  check(group, '事项 B 的高亮同步变化：流水改为高亮 4 月 12 日，邮件高亮 4 月 10 日，合同不再高亮', same(marksOf(b, 'bank'), ['4 月 12 日']) && same(marksOf(b, 'email'), ['4 月 10 日']) && same(marksOf(b, 'contract'), []), show(b.materials.map((m) => [m.id, m.marks])))
  check(group, '事项 B 标记「日期待核对」，对照表列出两个日期及出处', b.status === '日期待核对' && b.compareFlag === '日期待核对' && same(b.compare, [['经办人说明邮件 · 第 1 页', '经办人陈述', '4 月 10 日'], ['银行流水 · 第 2 页', '流水记载', '4 月 12 日']]), show(b.compare))
  check(group, '切换事项后取消之前的定位', b.materials.every((m) => !m.located), show(b.materials.map((m) => m.located)))

  // 在事项 B 里加入验收单：冲突保留
  await click('[data-action="add-acceptance"]')
  const bAdded = await readDemo(page)
  const fourth = bAdded.materials[3]
  check(group, '点击「加入示例验收单」后出现第 4 份材料，页码与摘录同预期一致', bAdded.materials.length === 4 && fourth?.id === 'acceptance' && fourth.title === SPEC.docs.acceptance.title && fourth.excerpt === SPEC.docs.acceptance.excerpt && bAdded.count === '共 4 份', show(fourth))
  check(group, '加入验收单后事项 B 的冲突保留：草稿、引用、对照表、状态都没变', bAdded.draft === b.draft && same(bAdded.cites, b.cites) && same(bAdded.compare, b.compare) && bAdded.status === '日期待核对' && roleOf(bAdded, 'acceptance') === '本事项未引用', show({ draft: bAdded.draft, status: bAdded.status }))
  check(group, '并用文字说明验收单不涉及付款日期', bAdded.note.includes('不涉及付款日期') && bAdded.notice.includes('仍待核对'), `${bAdded.note} / ${bAdded.notice}`)

  // 再次点击不得重复添加
  // 按钮此时带 aria-disabled，但真人仍然点得到；force 让 Playwright 照样用鼠标点下去。
  await page.click('[data-action="add-acceptance"]', { force: true })
  await page.click('[data-action="add-acceptance"]', { force: true })
  const again = await readDemo(page)
  const focusKept = await page.evaluate(() => document.activeElement?.matches('[data-action="add-acceptance"]'))
  check(group, '再点两次不会重复添加：仍是 4 份材料、1 份验收单', again.materials.length === 4 && again.materials.filter((m) => m.id === 'acceptance').length === 1 && again.count === '共 4 份', show(again.materials.map((m) => m.id)))
  check(group, '按钮变为「已加入示例验收单」，再点有文字回应，焦点没有丢', again.addLabel === '已加入示例验收单' && again.addDisabled && again.notice.includes('没有重复添加') && focusKept, show({ label: again.addLabel, notice: again.notice, focusKept }))

  // 回到事项 A：只有交付证据变了
  await click('[data-issue="A"]')
  const aAdded = await readDemo(page)
  check(group, '事项 A 的交付情况和引用更新，显示「待人工复核」', aAdded.status === '待人工复核' && same(aAdded.cites, ['contract', 'bank', 'acceptance']) && aAdded.draft.includes('验收单记载项目于 4 月 18 日完成交付，双方代表已签收') && !aAdded.draft.includes('待补验收记录'), `${aAdded.status} / ${aAdded.draft}`)
  const sentence = (text) => text.split('。')[0]
  const pick = (state, id) => {
    const material = state.materials.find((item) => item.id === id)
    return [material.role, material.marks]
  }
  check(
    group,
    '补充验收单只影响交付证据：合同、流水的引用与高亮不变，草稿第一句不变',
    sentence(aAdded.draft) === sentence(initial.draft) && same(pick(aAdded, 'contract'), pick(initial, 'contract')) && same(pick(aAdded, 'bank'), pick(initial, 'bank')) && roleOf(aAdded, 'acceptance') === '支持材料' && roleOf(aAdded, 'email') === '本事项未引用',
    show({ first: sentence(aAdded.draft), roles: aAdded.materials.map((m) => [m.id, m.role]) }),
  )
  await click('[data-cite="acceptance"]')
  await settle(page)
  const acceptanceLocated = await readDemo(page)
  check(group, '新引用 4 可以定位到验收单摘录', same(acceptanceLocated.materials.filter((m) => m.located).map((m) => m.id), ['acceptance']) && (await inViewport('acceptance')) && same(marksOf(acceptanceLocated, 'acceptance'), ['4 月 18 日完成交付', '双方代表已签收']), show(marksOf(acceptanceLocated, 'acceptance')))

  if (mode === 'mobile') {
    await click('.material__back')
    await settle(page)
    const back = await page.evaluate(() => {
      const header = document.querySelector('[data-site-header]').getBoundingClientRect()
      const draft = document.getElementById('demo-draft').getBoundingClientRect()
      return { focused: document.activeElement?.id, top: Math.round(draft.top - header.bottom) }
    })
    check(group, '手机上定位后可点「返回草稿」回到草稿栏', back.focused === 'demo-draft' && back.top >= 0 && back.top < 200, show(back))
  }

  // 重置
  await click('[data-issue="B"]')
  await click('.demo__reset')
  const reset = await readDemo(page)
  // 提示条的文字每次操作都不同，不算在「状态」里。
  const comparable = (state) => ({ ...state, notice: '' })
  check(group, '「重置演示」恢复初始状态：事项 A、3 份材料、原草稿、无定位', same(comparable(reset), comparable(initial)), show({ issue: reset.issue, count: reset.count, draft: reset.draft, add: reset.addLabel }))
  check(group, '重置有文字回应', reset.notice.includes('已重置'), reset.notice)

  return { initial, b, aAdded }
}

async function checkLayout(page, group, mode) {
  const states = [
    ['初始状态', async () => {}],
    ['事项 B', async () => page.click('[data-issue="B"]')],
    ['加入验收单后', async () => page.click('[data-action="add-acceptance"]')],
    ['事项 A 定位验收单', async () => {
      await page.click('[data-issue="A"]')
      await page.click('[data-cite="acceptance"]')
      await settle(page)
    }],
  ]
  for (const [name, act] of states) {
    await act()
    const overflow = await readOverflow(page)
    check(group, `${name}：页面与演示区都没有横向溢出（演示区宽 ${overflow.demoWidth}px）`, overflow.page <= 0 && overflow.demo <= 0 && overflow.escaping.length === 0, show(overflow))
    const problems = await findTextProblems(page)
    check(group, `${name}：全页文字没有被裁切或溢出`, problems.length === 0, problems.slice(0, 6).join('；'))
  }
  await page.click('.demo__reset')

  if (mode === 'mobile') {
    await page.click('.menu-toggle')
    const problems = await findTextProblems(page)
    check(group, '导航展开时文字没有被裁切', problems.length === 0, problems.slice(0, 6).join('；'))
    await page.click('.menu-toggle')

    const small = await page.evaluate(() =>
      [...document.querySelectorAll('a, button, input, textarea')]
        .filter((element) => element.offsetParent !== null && !element.closest('.skip-link'))
        .map((element) => {
          // 单选框和复选框的可点范围是包着它的整块标签。
          const rect = (element.closest('.choice') ?? element).getBoundingClientRect()
          return { name: element.textContent.trim().slice(0, 12) || element.tagName, width: Math.round(rect.width), height: Math.round(rect.height) }
        })
        .filter((target) => target.width < 24 || target.height < 24),
    )
    check(group, '所有可点的元素不小于 24×24px', small.length === 0, show(small))
    const columns = await page.evaluate(() => {
      const tops = [...document.querySelectorAll('.demo__col')].map((column) => Math.round(column.getBoundingClientRect().top))
      const titles = [...document.querySelectorAll('.demo__col-title')].map((title) => title.textContent.replace(/\s+/g, ''))
      return { stacked: tops[0] < tops[1] && tops[1] < tops[2], titles }
    })
    check(group, '手机上按「核对事项、原始材料、结论草稿」的顺序堆叠', columns.stacked && columns.titles[0].includes('核对事项') && columns.titles[1].includes('原始材料') && columns.titles[2].includes('结论草稿'), show(columns))
    await page.click('[data-issue="B"]')
    const cards = await page.evaluate(() => {
      const table = document.querySelector('.compare')
      const row = table.querySelector('tbody tr')
      const cell = row.querySelector('td')
      return { rowDisplay: getComputedStyle(row).display, label: getComputedStyle(cell, '::before').content, headHidden: getComputedStyle(table.querySelector('thead')).position === 'absolute' }
    })
    check(group, '日期对照表在窄屏变成卡片，每格带小标签', cards.rowDisplay === 'block' && cards.label.includes('出处') && cards.headHidden, show(cards))
    await page.click('.demo__reset')
  } else {
    const info = await page.evaluate(() => {
      const columns = [...document.querySelectorAll('.demo__col')].map((column) => column.getBoundingClientRect())
      const titles = [...document.querySelectorAll('.demo__col-title')].map((title) => title.textContent.replace(/\s+/g, ''))
      return {
        container: Math.round(document.querySelector('.container').getBoundingClientRect().width),
        sameRow: columns.every((column) => Math.abs(column.top - columns[0].top) < 1),
        leftToRight: columns[0].right <= columns[1].left + 1 && columns[1].right <= columns[2].left + 1,
        titles,
      }
    })
    check(group, `内容宽度 ${info.container}px（要求约 1160px）`, info.container === 1160)
    check(group, '桌面上「核对事项 / 原始材料 / 结论草稿」三栏并排', info.sameRow && info.leftToRight && info.titles[0].includes('核对事项') && info.titles[1].includes('原始材料') && info.titles[2].includes('结论草稿'), show(info))
    await page.click('[data-issue="B"]')
    const table = await page.evaluate(() => getComputedStyle(document.querySelector('.compare tbody tr')).display)
    check(group, '日期对照在宽屏是一张表', table === 'table-row', table)
    await page.click('.demo__reset')
  }
}

async function checkKeyboard(page, group, mode) {
  await page.goto(page.url().split('#')[0], { waitUntil: 'networkidle' })
  await page.evaluate(() => window.scrollTo(0, 0))

  await page.keyboard.press('Tab')
  const skip = await page.evaluate(() => {
    const active = document.activeElement
    const rect = active.getBoundingClientRect()
    return { isSkip: active.classList.contains('skip-link'), visible: rect.top >= 0 && rect.left >= 0 && rect.width > 0 }
  })
  await page.keyboard.press('Enter')
  const onMain = await page.evaluate(() => document.activeElement?.id)
  check(group, '第一次按 Tab 出现「跳到主要内容」，回车后焦点进入正文', skip.isSkip && skip.visible && onMain === 'main', show({ skip, onMain }))

  const rings = []
  const note = async (name) => rings.push({ name, ...(await focusRing(page)) })

  await tabUntil(page, '.story__actions a[href="#demo"]')
  await note('首屏主按钮')
  await page.keyboard.press('Enter')
  await settle(page)
  check(group, '键盘：Tab 到「体验材料核对」并回车，进入演示', (await page.evaluate(() => location.hash)) === '#demo')

  await tabUntil(page, '[data-issue="B"]')
  await note('事项 B')
  await page.keyboard.press('Enter')
  check(group, '键盘：选中事项 B', (await readDemo(page)).issue === 'B')

  await tabUntil(page, '[data-action="add-acceptance"]')
  await note('加入示例验收单')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  const added = await readDemo(page)
  check(group, '键盘：加入示例验收单，再按一次不重复', added.materials.length === 4 && added.addDisabled && added.notice.includes('没有重复添加'), show({ count: added.materials.length, notice: added.notice }))

  await tabUntil(page, '[data-cite="email"]')
  await note('引用编号')
  await page.keyboard.press('Enter')
  await settle(page)
  const locatedState = await readDemo(page)
  check(group, '键盘：在引用编号上回车，定位到经办人说明邮件', same(locatedState.materials.filter((m) => m.located).map((m) => m.id), ['email']), show(locatedState.materials.map((m) => [m.id, m.located])))

  if (mode === 'mobile') {
    await tabUntil(page, '.material__back', { shift: true })
    await page.keyboard.press('Enter')
    await settle(page)
    check(group, '键盘：「返回草稿」把焦点交回草稿栏', (await page.evaluate(() => document.activeElement?.id)) === 'demo-draft')
    await tabUntil(page, '.demo__reset', { shift: true })
  } else {
    await tabUntil(page, '.demo__reset', { shift: true })
  }
  await note('重置演示')
  await page.keyboard.press('Enter')
  const reset = await readDemo(page)
  check(group, '键盘：重置演示回到初始状态', reset.issue === 'A' && reset.materials.length === 3 && reset.draft === SPEC.draftA, show({ issue: reset.issue, count: reset.materials.length }))

  // 合作区
  await tabUntil(page, '#contact input[type="radio"]')
  await note('所在行业')
  // 行业默认不选：焦点先落在第一项上，按一次向下键选中第二项。
  await page.keyboard.press('ArrowDown')
  await tabUntil(page, '#contact input[type="checkbox"]')
  await note('部署环境')
  await page.keyboard.press('Space')
  await tabUntil(page, '#contact textarea')
  await note('一句目标')
  await page.keyboard.type('缩短核对材料的时间')
  await tabUntil(page, '.pilot__copy')
  await note('复制需求摘要')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelector('.pilot__status').textContent.includes('已复制'), null, { timeout: 3000 }).catch(() => {})
  const copied = await page.evaluate(() => ({
    status: document.querySelector('.pilot__status').textContent,
    summary: document.querySelector('[data-summary]').textContent,
  }))
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  const expected = ['【试点需求摘要】', `所在行业：${SPEC.industries[1]}`, `部署环境：${SPEC.environments[0]}`, '一句目标：缩短核对材料的时间'].join('\n')
  check(group, '键盘：选所在行业、勾部署环境、写目标、复制摘要，全程不用鼠标', copied.status.startsWith('已复制') && clipboard === copied.summary && clipboard.startsWith(expected), show({ status: copied.status, clipboard }))

  const weak = rings.filter((ring) => !ring.visible)
  check(group, `经过的 ${rings.length} 个控件都有清晰的焦点线`, weak.length === 0, show(weak))

  if (mode === 'mobile') {
    await page.goto(page.url().split('#')[0], { waitUntil: 'networkidle' })
    await tabUntil(page, '.menu-toggle')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    const first = await page.evaluate(() => ({ link: document.activeElement?.classList.contains('site-nav__link'), text: document.activeElement?.textContent.trim() }))
    await page.keyboard.press('Enter')
    await settle(page)
    const after = await page.evaluate(() => ({ hash: location.hash, expanded: document.querySelector('.menu-toggle').getAttribute('aria-expanded') }))
    check(group, '键盘：回车展开菜单，Tab 直接进入第一个导航项，回车跳转并收起', first.link && first.text === '产品演示' && after.hash === '#demo' && after.expanded === 'false', show({ first, after }))
  }

  await page.goto(page.url().split('#')[0], { waitUntil: 'networkidle' })
  await tabUntil(page, '.story__actions a[href="#services"]')
  const ring = await focusRing(page)
  await page.keyboard.press('Enter')
  await settle(page)
  const offset = await anchorOffset(page, 'services')
  check(group, '键盘：首屏次按钮「查看共建方案」有焦点线，回车到达共建服务', ring.visible && anchorOk(offset, 'services'), show({ ring, offset }))
}

async function checkContactSummaryMode(page, group) {
  const mode = await page.evaluate(() => ({
    form: document.querySelector('form.pilot')?.dataset.contactMode,
    title: document.querySelector('.pilot__title')?.textContent,
    mailto: document.querySelectorAll('a[href^="mailto:"]').length,
    mailBlock: document.querySelectorAll('.mail').length,
    lead: document.querySelector('#contact .section__lead').textContent,
    industries: [...document.querySelectorAll('#contact input[type="radio"]')].map((input) => input.value),
    checkedIndustries: document.querySelectorAll('#contact input[type="radio"]:checked').length,
    environments: [...document.querySelectorAll('#contact input[type="checkbox"]')].map((input) => input.value),
    summary: document.querySelector('[data-summary]').textContent,
  }))
  check(group, '当前未配置邮箱：合作区显示「准备试点需求」，全页没有任何邮箱或邮件链接', mode.form === 'summary' && mode.title === '准备试点需求' && mode.mailto === 0 && mode.mailBlock === 0, show(mode))
  check(group, '合作区说明与预期一致', mode.lead === SPEC.contactLead, mode.lead)
  check(group, '可选的行业与部署环境同预期一致，行业不限于某一类并留有「其他行业」', same(mode.industries, SPEC.industries) && same(mode.environments, SPEC.environments), show({ industries: mode.industries, environments: mode.environments }))
  const blank = ['【试点需求摘要】', '所在行业：尚未选择', '部署环境：尚未确定', '一句目标：（未填写）', SPEC.summaryFooter].join('\n')
  check(group, '行业默认不选，什么都没填时摘要写明「尚未选择」「尚未确定」「（未填写）」', mode.checkedIndustries === 0 && mode.summary === blank, mode.summary)

  await page.check('#contact input[type="radio"][value="制造与供应链"]')
  await page.check('#contact input[type="checkbox"][value="内部服务器"]')
  await page.check('#contact input[type="checkbox"][value="办公电脑"]')
  await page.fill('#contact textarea', '核对材料时\n少翻原文')
  const preview = await page.$eval('[data-summary]', (element) => element.textContent)
  const expected = ['【试点需求摘要】', '所在行业：制造与供应链', '部署环境：办公电脑、内部服务器', '一句目标：核对材料时 少翻原文', SPEC.summaryFooter].join('\n')
  check(group, '选择所在行业、部署环境并填写目标后，摘要在本地即时生成', preview === expected, preview)

  await page.click('.pilot__copy')
  await page.waitForFunction(() => document.querySelector('.pilot__status').textContent !== '', null, { timeout: 3000 }).catch(() => {})
  const after = await page.evaluate(() => ({ status: document.querySelector('.pilot__status').textContent, button: document.querySelector('.pilot__copy').textContent.trim() }))
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  check(group, '点击「复制需求摘要」：剪贴板内容与摘要一致，成功提示写「已复制」', clipboard === preview && after.status.startsWith('已复制') && after.button === '已复制', show({ after, clipboard }))

  await page.fill('#contact textarea', '改一下目标')
  const edited = await page.evaluate(() => ({ status: document.querySelector('.pilot__status').textContent, button: document.querySelector('.pilot__copy').textContent.trim() }))
  check(group, '修改内容后「已复制」提示撤下，按钮恢复为「复制需求摘要」', edited.status === '' && edited.button === '复制需求摘要', show(edited))
}

async function checkClipboardFallback(browser, url, group, viewport) {
  const context = await browser.newContext({ ...viewport.context, reducedMotion: 'reduce' })
  // 模拟复制权限受限：标准接口拒绝，旧接口也失败。
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new DOMException('denied', 'NotAllowedError')) },
    })
    document.execCommand = () => false
  })
  const page = await context.newPage()
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.fill('#contact textarea', '权限受限时也要能拿到全文')
  await page.click('.pilot__copy')
  await page.waitForFunction(() => document.querySelector('.pilot__status').textContent !== '', null, { timeout: 3000 }).catch(() => {})
  const state = await page.evaluate(() => {
    const summary = document.querySelector('[data-summary]')
    const rect = summary.getBoundingClientRect()
    return {
      status: document.querySelector('.pilot__status').textContent,
      button: document.querySelector('.pilot__copy').textContent.trim(),
      summary: summary.textContent,
      selected: window.getSelection().toString(),
      visible: rect.height > 0 && getComputedStyle(summary).userSelect !== 'none',
      focused: document.activeElement === summary,
    }
  })
  const normalize = (text) => text.replace(/\r?\n/g, '\n').trim()
  check(group, `${viewport.label}：复制权限受限时不显示「已复制」，改为提示手动复制`, !state.status.includes('已复制') && state.status.includes('手动复制') && state.button === '复制需求摘要', show({ status: state.status, button: state.button }))
  check(group, `${viewport.label}：完整摘要可见、可选，并已自动全选`, state.visible && state.focused && normalize(state.selected) === normalize(state.summary) && state.summary.includes('权限受限时也要能拿到全文'), show({ selected: state.selected, focused: state.focused }))
  await context.close()
}

async function checkAltConfig(browser, url, group, viewport) {
  const context = await browser.newContext({ ...viewport.context, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  const errors = watchErrors(page)
  await page.goto(url, { waitUntil: 'networkidle' })

  const info = await page.evaluate(() => {
    const logo = document.querySelector('[data-site-header] .logo__img')
    return {
      mode: document.querySelector('form.pilot')?.dataset.contactMode,
      address: document.querySelector('.mail__address')?.textContent,
      addressHref: document.querySelector('.mail__address')?.getAttribute('href'),
      draftHref: document.querySelector('.mail__actions a')?.getAttribute('href') ?? '',
      summary: document.querySelector('[data-summary]').textContent,
      logoSrc: logo?.getAttribute('src') ?? '',
      logoLoaded: logo ? logo.complete && logo.naturalWidth > 0 : false,
      logoHeight: logo ? Math.round(logo.getBoundingClientRect().height) : 0,
      wordmark: document.querySelector('[data-site-header] .logo__text')?.textContent ?? '',
      legal: document.querySelector('.site-footer__legal')?.textContent ?? '',
      icpHref: document.querySelector('.site-footer__legal a')?.getAttribute('href') ?? '',
    }
  })
  check(group, `${viewport.label}：填入邮箱后，合作区展示邮箱地址`, info.mode === 'email' && info.address === ALT.email && info.addressHref === `mailto:${ALT.email}`, show(info.address))

  const draft = new URL(info.draftHref)
  const body = (draft.searchParams.get('body') ?? '').replace(/\r\n/g, '\n')
  check(group, `${viewport.label}：「打开邮件草稿」是写好收件人、主题和摘要的邮件链接，由访客自己发送`, draft.protocol === 'mailto:' && draft.pathname === ALT.email && draft.searchParams.get('subject') === '试点需求' && body === info.summary, info.draftHref.slice(0, 80))

  await page.check('#contact input[type="radio"][value="零售与电商"]')
  const chosen = await page.evaluate(() => ({
    href: document.querySelector('.mail__actions a').getAttribute('href'),
    summary: document.querySelector('[data-summary]').textContent,
  }))
  const chosenDraft = new URL(chosen.href)
  check(group, `${viewport.label}：选了行业后，邮件主题和正文跟着更新`, chosenDraft.searchParams.get('subject') === '试点需求：零售与电商' && (chosenDraft.searchParams.get('body') ?? '').replace(/\r\n/g, '\n') === chosen.summary && chosen.summary.includes('所在行业：零售与电商'), chosen.href.slice(0, 80))

  await page.click('.mail__actions button')
  await page.waitForFunction(() => document.querySelector('.mail__status').textContent !== '', null, { timeout: 3000 }).catch(() => {})
  const copied = await page.evaluate(() => ({ status: document.querySelector('.mail__status').textContent, button: document.querySelector('.mail__actions button').textContent.trim() }))
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  check(group, `${viewport.label}：「复制邮箱」把地址写入剪贴板并提示「已复制」`, clipboard === ALT.email && copied.status === '已复制' && copied.button === '已复制', show({ copied, clipboard }))

  await page.click('.pilot__copy')
  await page.waitForFunction(() => document.querySelector('.pilot__status').textContent !== '', null, { timeout: 3000 }).catch(() => {})
  const summaryClipboard = await page.evaluate(() => navigator.clipboard.readText())
  check(group, `${viewport.label}：邮箱模式下「复制需求摘要」照常可用`, summaryClipboard === chosen.summary)

  check(group, `${viewport.label}：填入 Logo 路径后，页眉改用图片，并保留文字标`, info.logoSrc.endsWith(ALT.logo) && info.logoLoaded && info.logoHeight > 0 && info.wordmark === SPEC.brand, show({ src: info.logoSrc, loaded: info.logoLoaded, height: info.logoHeight }))
  check(group, `${viewport.label}：填入主体与备案号后，页脚显示并链接到备案查询`, info.legal.includes(ALT.entity) && info.legal.includes(ALT.icp) && info.icpHref.startsWith('https://beian.miit.gov.cn'), info.legal)

  const overflow = await readOverflow(page)
  const problems = await findTextProblems(page)
  check(group, `${viewport.label}：这套配置下同样没有横向溢出和文字裁切`, overflow.page <= 0 && problems.length === 0, show({ overflow, problems: problems.slice(0, 4) }))
  check(group, `${viewport.label}：控制台没有报错`, errors.length === 0, errors.join('；'))
  await context.close()
}

async function checkAccessibility(page, group, mode) {
  const report = async (name) => {
    const violations = await runAxe(page)
    check(group, `${name}：axe 按 WCAG 2.2 A/AA 规则扫描，没有违规项`, violations.length === 0, show(violations))
  }
  await report('初始状态')
  await page.click('[data-issue="B"]')
  await page.click('[data-action="add-acceptance"]')
  await page.click('[data-cite="email"]')
  await settle(page)
  await report('事项 B、已加入验收单、已定位')
  await page.click('[data-issue="A"]')
  await report('事项 A、待人工复核')
  if (mode === 'mobile') {
    await page.click('.menu-toggle')
    await report('导航展开')
    await page.click('.menu-toggle')
  }
  await page.click('.demo__reset')
}

/**
 * 系统开启「减少动态效果」时的首屏：一张静止的画面，四段文字直接可见。
 * 主流程用的页面都是这个模式，所以直接在主流程的页面上核对（页面要停在顶部）。
 * gpu 为 false 表示这台机器拿不到硬件 WebGL，页面本来就只会显示线稿。
 */
async function checkStoryStatic(page, group, gpu) {
  await page.evaluate(() => window.scrollTo(0, 0))
  const visual = await storyReady(page)
  const state = await readStory(page)
  const extras = await page.evaluate(() => {
    const reveals = [...document.querySelectorAll('[data-reveal]')]
    return {
      revealOn: document.documentElement.classList.contains('reveal-on'),
      reveals: reveals.length,
      hidden: reveals.filter((element) => getComputedStyle(element).opacity !== '1').length,
      cursorLayer: document.querySelectorAll('[data-cursor-layer]').length,
    }
  })
  check(group, '系统开启「减少动态效果」时：首屏是一张静止的画面，不随滚动变化', visual === (gpu ? 'webgl' : 'fallback') && state.animated === 'false' && state.stage === 'absolute', show({ visual, animated: state.animated, stage: state.stage }))
  check(group, '此时四段文字都直接可见，后三段收成普通段落（整段不到三屏）', state.opacity.length === 4 && state.opacity.every((value) => value === 1) && state.screens < 3, show({ opacity: state.opacity, screens: state.screens }))
  check(group, '此时各区块不做入场动效，也不启用自定义光标', !extras.revealOn && extras.reveals >= 10 && extras.hidden === 0 && extras.cursorLayer === 0, show(extras))

  const light = await measureLight(page, await captureStage(page), state.header.bottom * 0.75)
  if (visual === 'webgl') {
    check(
      group,
      '静止的画面里是一把剑：左右居中，停在首屏文字上方；悬线不从页眉的导航文字中间穿过',
      light.height >= 150 && light.width <= state.width * 0.3 && Math.abs(light.center - state.width / 2) <= state.width * 0.06 && light.bottom <= state.tops[0] && light.aboveGuard <= 6,
      show({ light, headerBottom: state.header.bottom, textTop: state.tops[0] }),
    )
  } else {
    const sword = state.fallback
    check(group, '这台机器没有硬件 WebGL：首屏显示线稿，停在首屏文字上方', sword !== null && sword.bottom <= state.tops[0] && light.strong >= 200, show({ sword, light, textTop: state.tops[0] }))
  }
}

/**
 * 首屏的滚动叙事（系统没有开启「减少动态效果」，并且有硬件 WebGL）：
 * 画面固定在视口里，滚到哪一段就演到哪一步。顺带核对入场动效、自定义光标，以及画面滚出屏幕后停止重绘。
 */
async function checkStoryAnimated(browser, url, group, mode, viewport) {
  const label = viewport.label
  const context = await browser.newContext({ ...viewport.context, reducedMotion: 'no-preference' })
  // 给页面的重绘计数，用来确认画面滚出屏幕后停止重绘。
  await context.addInitScript(() => {
    window.__frames = 0
    const request = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (callback) =>
      request((time) => {
        window.__frames += 1
        callback(time)
      })
  })
  const page = await context.newPage()
  const errors = watchErrors(page)
  await page.goto(url, { waitUntil: 'networkidle' })
  const visual = await storyReady(page)

  // 刚打开，还没有滚动，也没有动过鼠标。
  const opened = await readStory(page)
  const openedExtras = await page.evaluate(() => {
    const reveals = [...document.querySelectorAll('[data-reveal]')]
    const below = reveals.filter((element) => element.getBoundingClientRect().top > window.innerHeight)
    return {
      revealOn: document.documentElement.classList.contains('reveal-on'),
      below: below.length,
      belowHidden: below.filter((element) => getComputedStyle(element).opacity === '0').length,
      cursorLayer: document.querySelectorAll('[data-cursor-layer]').length,
      cursorOn: document.documentElement.classList.contains('cursor-on'),
      nativeCursor: getComputedStyle(document.body).cursor,
    }
  })
  check(group, `${label}：首屏是三维画面，固定在视口里；首屏加三段叙事一共四屏`, visual === 'webgl' && opened.animated === 'true' && opened.stage === 'sticky' && Math.abs(opened.screens - 4) < 0.1, show({ visual, animated: opened.animated, stage: opened.stage, screens: opened.screens }))

  // 等开场（剑从暗处显出来）演完。
  await page.waitForTimeout(2800)
  const at0 = await readStory(page)
  const guard = at0.header.bottom * 0.75
  const light0 = await measureLight(page, await captureStage(page), guard)
  check(
    group,
    `${label}：首屏画面是一把剑：左右居中，停在首屏文字上方；悬线不从页眉的导航文字中间穿过`,
    light0.height >= 150 && light0.width <= at0.width * 0.3 && Math.abs(light0.center - at0.width / 2) <= at0.width * 0.06 && light0.bottom <= at0.tops[0] && light0.aboveGuard <= 6,
    show({ light: light0, headerBottom: at0.header.bottom, textTop: at0.tops[0] }),
  )
  check(group, `${label}：停在首屏时只显示首屏的文字，页眉是透明的`, at0.beat === 0 && same(at0.opacity, [1, 0, 0, 0]) && at0.header.solid === 'false' && at0.header.alpha === 0, show({ beat: at0.beat, opacity: at0.opacity, header: at0.header }))
  const framesOn = await countFrames(page, 600)

  await scrollToBeat(page, 1)
  await page.waitForTimeout(1800)
  const at1 = await readStory(page)
  const light1 = await measureLight(page, await captureStage(page), guard)
  check(
    group,
    `${label}：滚到第 1 段「${SPEC.story[0][1]}」：文字换成这一段，剑垂得更长，仍在文字上方`,
    at1.beat === 1 && same(at1.opacity, [0, 1, 0, 0]) && light1.bottom >= light0.bottom + 40 && light1.bottom <= at1.tops[1] && light1.width <= at1.width * 0.3 && light1.aboveGuard <= 6,
    show({ beat: at1.beat, opacity: at1.opacity, before: light0.bottom, light: light1, textTop: at1.tops[1] }),
  )

  await scrollToBeat(page, 2)
  await page.waitForTimeout(1800)
  const at2 = await readStory(page)
  const light2 = await measureLight(page, await captureStage(page))
  check(
    group,
    `${label}：滚到第 2 段「${SPEC.story[1][1]}」：剑散开，重新聚成六个分开的小模型，铺在文字上方`,
    at2.beat === 2 && same(at2.opacity, [0, 0, 1, 0]) && light2.blobs === 6 && light2.width >= at2.width * 0.45 && light2.right <= at2.width && light2.top >= at2.header.bottom && light2.bottom <= at2.tops[2] && Math.abs(light2.center - at2.width / 2) <= at2.width * 0.08,
    show({ beat: at2.beat, opacity: at2.opacity, light: light2, headerBottom: at2.header.bottom, textTop: at2.tops[2] }),
  )

  await scrollToBeat(page, 3)
  await page.waitForTimeout(1800)
  const at3 = await readStory(page)
  // 连线是否画出来：取同一时刻的两帧（第 2 段和第 3 段各一帧）相比。模拟时钟保证两帧的时刻相同。
  const frames = {}
  for (const beat of [2, 3]) {
    const paused = await openPaused(browser, viewport, url)
    await holdBeat(paused.page, beat)
    frames[beat] = await captureStage(paused.page)
    await paused.context.close()
  }
  const links = await compareLight(page, frames[2], frames[3])
  check(
    group,
    `${label}：滚到第 3 段「${SPEC.story[2][1]}」：小模型原地不动，彼此之间画出连线`,
    at3.beat === 3 && same(at3.opacity, [0, 0, 0, 1]) && at3.header.solid === 'false' && links.sameSize && links.fresh >= (mode === 'desktop' ? 400 : 150) && links.lost <= links.fresh / 10,
    show({ beat: at3.beat, opacity: at3.opacity, links }),
  )

  await scrollToBeat(page, 0)
  await page.waitForTimeout(2000)
  const back = await readStory(page)
  const lightBack = await measureLight(page, await captureStage(page))
  check(group, `${label}：往回滚到首屏，小模型重新聚成那把剑`, back.beat === 0 && same(back.opacity, [1, 0, 0, 0]) && lightBack.height >= 150 && lightBack.width <= back.width * 0.3 && lightBack.bottom <= back.tops[0], show({ beat: back.beat, opacity: back.opacity, light: lightBack }))

  const overflow = await readOverflow(page)
  const problems = await findTextProblems(page)
  check(group, `${label}：有动画时页面同样没有横向溢出，文字没有被裁切`, overflow.page <= 0 && problems.length === 0, show({ overflow: overflow.page, problems: problems.slice(0, 4) }))

  // 这几段完全滚出视口之后（演示区的顶端越过了视口顶端）。
  await page.evaluate(() => window.scrollTo({ top: document.getElementById('demo').getBoundingClientRect().top + window.scrollY + 60, behavior: 'instant' }))
  await page.waitForTimeout(800)
  const atDemo = await readStory(page)
  check(group, `${label}：滚过这几段、进入产品演示后，页眉加上半透明的底`, atDemo.header.solid === 'true' && atDemo.header.alpha >= 0.5, show(atDemo.header))

  await page.evaluate(() => document.getElementById('contact').scrollIntoView({ behavior: 'instant', block: 'start' }))
  await page.waitForTimeout(800)
  const framesOff = await countFrames(page, 600)
  check(group, `${label}：画面在屏幕上时持续重绘，滚出屏幕后停止重绘`, framesOn >= 12 && framesOff <= 2, show({ framesOn, framesOff }))

  // 入场动效：从上到下把页面滚一遍。
  const sweep = await page.evaluate(async () => {
    const pause = (duration) => new Promise((resolve) => setTimeout(resolve, duration))
    const step = Math.round(window.innerHeight * 0.6)
    for (let top = 0; top < document.documentElement.scrollHeight; top += step) {
      window.scrollTo({ top, behavior: 'instant' })
      await pause(120)
    }
    await pause(1400)
    const reveals = [...document.querySelectorAll('[data-reveal]')]
    return {
      total: reveals.length,
      shown: reveals.filter((element) => element.classList.contains('is-visible') && getComputedStyle(element).opacity === '1').length,
    }
  })
  check(
    group,
    `${label}：各区块滚进视口时淡入：刚打开时下方的区块是隐藏的，滚到之后全部显示出来`,
    openedExtras.revealOn && openedExtras.below >= 10 && openedExtras.belowHidden === openedExtras.below && sweep.total >= 10 && sweep.shown === sweep.total,
    show({ opened: openedExtras, sweep }),
  )

  if (mode === 'desktop') {
    const readCursor = () =>
      page.evaluate(() => {
        const root = document.documentElement
        const middle = (element) => {
          const box = element.getBoundingClientRect()
          return [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)]
        }
        const ring = document.querySelector('.cursor__ring span')
        return {
          on: root.classList.contains('cursor-on'),
          kind: root.dataset.cursor,
          native: getComputedStyle(document.body).cursor,
          dot: middle(document.querySelector('.cursor__dot span')),
          ring: middle(ring),
          ringSize: Math.round(ring.getBoundingClientRect().width),
          opacity: getComputedStyle(document.querySelector('[data-cursor-layer]')).opacity,
          fieldCursor: getComputedStyle(document.querySelector('#contact textarea')).cursor,
        }
      })
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(300)
    await page.mouse.move(300, 300)
    await page.mouse.move(360, 340, { steps: 4 })
    await page.waitForTimeout(900)
    const idle = await readCursor()
    check(
      group,
      `${label}：鼠标没动之前保留系统光标；动了之后换成自定义光标，圆点跟手，圆环随后跟上`,
      openedExtras.cursorLayer === 1 && !openedExtras.cursorOn && openedExtras.nativeCursor !== 'none' && idle.on && idle.kind === 'idle' && idle.native === 'none' && same(idle.dot, [360, 340]) && Math.abs(idle.ring[0] - 360) <= 2 && Math.abs(idle.ring[1] - 340) <= 2 && idle.ringSize === 36 && idle.opacity === '1',
      show({ opened: openedExtras, idle }),
    )
    await page.hover('.story__actions .btn--primary')
    await page.waitForTimeout(800)
    const onButton = await readCursor()
    check(group, `${label}：移到按钮上，圆环放大`, onButton.kind === 'action' && onButton.ringSize >= 48, show(onButton))
    await page.evaluate(() => document.querySelector('#contact textarea').scrollIntoView({ behavior: 'instant', block: 'center' }))
    await page.hover('#contact textarea')
    await page.waitForTimeout(700)
    const inField = await readCursor()
    check(group, `${label}：移进输入框，自定义光标收起，交还系统的文字光标`, inField.kind === 'text' && inField.opacity === '0' && inField.fieldCursor !== 'none', show(inField))

    // 页面开着的时候，在系统里打开、再关掉「减少动态效果」。
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForTimeout(1500)
    const calmed = await readStory(page)
    const calmedLight = await measureLight(page, await captureStage(page))
    const calmedFrames = await countFrames(page, 600)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForTimeout(2800)
    const resumed = await readStory(page)
    const resumedLight = await measureLight(page, await captureStage(page))
    const resumedFrames = await countFrames(page, 600)
    check(
      group,
      `${label}：页面开着时打开「减少动态效果」，画面当场停成静止的一帧；关掉后恢复动画`,
      calmed.visual === 'webgl' && calmed.animated === 'false' && calmedLight.height >= 150 && calmedFrames <= 2 && resumed.visual === 'webgl' && resumed.animated === 'true' && resumedLight.height >= 150 && resumedFrames >= 12,
      show({ calmed: { visual: calmed.visual, animated: calmed.animated, height: calmedLight.height, frames: calmedFrames }, resumed: { visual: resumed.visual, animated: resumed.animated, height: resumedLight.height, frames: resumedFrames } }),
    )

    // 改变窗口大小：画面要重新量一遍位置。
    await page.setViewportSize({ width: 1024, height: 700 })
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(2000)
    const small = await readStory(page)
    // 这个宽度下，导航里正好有字落在画面正中。
    const smallLight = await measureLight(page, await captureStage(page), small.header.bottom * 0.75)
    check(
      group,
      `${label}：把窗口缩到 1024×700，剑跟着重新排到文字上方，仍然居中，悬线不碰导航文字`,
      smallLight.height >= 120 && Math.abs(smallLight.center - small.width / 2) <= small.width * 0.06 && smallLight.bottom <= small.tops[0] && smallLight.aboveGuard <= 6,
      show({ light: smallLight, headerBottom: small.header.bottom, textTop: small.tops[0], width: small.width }),
    )
  } else {
    check(group, `${label}：触屏上不启用自定义光标`, openedExtras.cursorLayer === 0 && !openedExtras.cursorOn, show(openedExtras))
  }

  check(group, `${label}：整个过程控制台没有报错`, errors.length === 0, errors.join('；'))
  await context.close()
}

/**
 * 首屏画面的两种降级：浏览器拿不到 WebGL；三维场景的脚本没有加载成功。
 * 两种情况都应换成一张线稿，页面其余部分照常可用。
 */
async function checkStoryFallback(browser, url, group, mode, viewport) {
  const label = viewport.label
  const open = async (prepare) => {
    const context = await browser.newContext({ ...viewport.context, reducedMotion: 'no-preference' })
    const page = await context.newPage()
    const consoleErrors = []
    const pageErrors = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => pageErrors.push(String(error)))
    await prepare(context, page)
    await page.goto(url, { waitUntil: 'networkidle' })
    const visual = await storyReady(page)
    return { context, page, consoleErrors, pageErrors, visual }
  }

  // 一、浏览器拿不到 WebGL。
  const plain = await open((context) =>
    context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/.test(String(type)) ? null : original.call(this, type, ...rest)
      }
    }),
  )
  const state = await readStory(plain.page)
  const sword = state.fallback
  const light = await measureLight(plain.page, await captureStage(plain.page), state.header.bottom * 0.75)
  check(
    group,
    `${label}：浏览器拿不到 WebGL 时，首屏换成一张线稿：左右居中，停在首屏文字上方，悬线不从导航文字中间穿过`,
    plain.visual === 'fallback' && sword !== null && sword.top <= 1 && sword.bottom - sword.top >= 200 && sword.bottom <= state.tops[0] && Math.abs(sword.center - state.width / 2) <= 2 && light.strong >= 200 && light.aboveGuard <= 6,
    show({ visual: plain.visual, sword, textTop: state.tops[0], strong: light.strong, aboveGuard: light.aboveGuard }),
  )
  check(group, `${label}：此时不做滚动动画：四段文字直接可见，后三段是普通段落`, state.animated === 'false' && state.stage === 'absolute' && state.opacity.every((value) => value === 1) && state.screens < 3, show({ animated: state.animated, stage: state.stage, opacity: state.opacity, screens: state.screens }))
  const overflow = await readOverflow(plain.page)
  const problems = await findTextProblems(plain.page)
  check(
    group,
    `${label}：线稿模式下没有横向溢出和文字裁切，控制台没有报错`,
    overflow.page <= 0 && problems.length === 0 && plain.consoleErrors.length === 0 && plain.pageErrors.length === 0,
    show({ overflow: overflow.page, problems: problems.slice(0, 4), errors: [...plain.consoleErrors, ...plain.pageErrors] }),
  )
  await plain.context.close()

  // 二、三维场景的脚本没有加载成功（网络中断、被拦截）。浏览器会报一条「加载失败」，这是预期之内的；页面自己不应该出错。
  if (mode !== 'desktop') return
  let blocked = 0
  const offline = await open((_context, page) =>
    page.route(/\/SwordScene[^/]*\.js(?:\?.*)?$/, (route) => {
      blocked += 1
      return route.abort()
    }),
  )
  const offlineState = await readStory(offline.page)
  await offline.page.click('.story__actions a[href="#demo"]')
  await settle(offline.page)
  const reached = anchorOk(await anchorOffset(offline.page, 'demo'), 'demo')
  await offline.page.click('[data-issue="B"]')
  const demo = await readDemo(offline.page)
  check(
    group,
    `${label}：三维场景的脚本加载失败时，同样换成线稿；首屏按钮和演示照常可用，页面自己没有出错`,
    blocked >= 1 && offline.visual === 'fallback' && offlineState.fallback !== null && offlineState.animated === 'false' && reached && demo.issue === 'B' && offline.pageErrors.length === 0,
    show({ blocked, visual: offline.visual, animated: offlineState.animated, reached, issue: demo.issue, pageErrors: offline.pageErrors }),
  )
  await offline.context.close()
}

/**
 * 视口很矮（横着拿的手机、压得很扁的窗口）：一屏里放不下剑和文字。
 * 这时不做滚动动画，首屏比一屏高一些，剑排在文字上方，两者不能叠在一起。
 */
async function checkStoryShort(browser, url, group) {
  const cases = [
    { label: '横着拿的手机 844×390', context: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
    { label: '压扁的窗口 1280×500', context: { viewport: { width: 1280, height: 500 }, deviceScaleFactor: 1 } },
  ]
  for (const { label, context: options } of cases) {
    const context = await browser.newContext({ ...options, reducedMotion: 'no-preference' })
    const page = await context.newPage()
    const errors = watchErrors(page)
    await page.goto(url, { waitUntil: 'networkidle' })
    const visual = await storyReady(page)
    await page.waitForTimeout(2800)
    const state = await readStory(page)
    const light = await measureLight(page, await captureStage(page), state.header.bottom * 0.75)
    const swordBottom = visual === 'webgl' ? light.bottom : (state.fallback?.bottom ?? Infinity)
    const swordHeight = visual === 'webgl' ? light.height : (state.fallback ? state.fallback.bottom - state.fallback.top : 0)
    check(
      group,
      `${label}：不做滚动动画；首屏的剑排在文字上方，互不遮挡，悬线不碰导航文字`,
      state.animated === 'false' && state.stage === 'absolute' && swordHeight >= 100 && swordBottom <= state.tops[0] && light.aboveGuard <= 6,
      show({ visual, animated: state.animated, stage: state.stage, light, textTop: state.tops[0] }),
    )
    await page.evaluate(() => window.scrollTo({ top: 260, behavior: 'instant' }))
    await page.waitForTimeout(500)
    const scrolled = await readStory(page)
    const overflow = await readOverflow(page)
    const problems = await findTextProblems(page)
    check(
      group,
      `${label}：往下滚时文字不淡出，四段都直接可见；没有横向溢出和文字裁切，控制台没有报错`,
      scrolled.opacity.every((value) => value === 1) && overflow.page <= 0 && problems.length === 0 && errors.length === 0,
      show({ opacity: scrolled.opacity, overflow: overflow.page, problems: problems.slice(0, 4), errors }),
    )
    await context.close()
  }
}

async function checkMotion(browser, url, group) {
  const read = async (reducedMotion) => {
    const context = await browser.newContext({ ...VIEWPORTS.desktop.context, reducedMotion })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'networkidle' })
    const value = await page.evaluate(() => ({
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
      transition: getComputedStyle(document.querySelector('.btn')).transitionDuration,
    }))
    let animation = ''
    if (reducedMotion === 'reduce') {
      await page.click('[data-cite="contract"]')
      animation = await page.$eval('.material.is-located', (element) => getComputedStyle(element).animationDuration)
    } else {
      // 默认设置下锚点是平滑滚动的，滚动结束后同样要给页眉留出高度。
      await page.click('[data-site-header] .site-nav__link[href="#research"]')
      await settle(page)
      value.offset = await anchorOffset(page, 'research')
    }
    await context.close()
    return { ...value, animation }
  }
  const normal = await read('no-preference')
  const reduced = await read('reduce')
  check(group, '默认设置下锚点平滑滚动，停下后同样避开页眉', normal.scroll === 'smooth' && anchorOk(normal.offset, 'research'), show(normal))
  const nearZero = (value) => value.split(',').every((part) => parseFloat(part) <= 0.001)
  check(group, '系统开启「减少动态效果」时，滚动、过渡和定位闪烁都关闭', reduced.scroll === 'auto' && nearZero(reduced.transition) && nearZero(reduced.animation), show(reduced))
}

/** 整页截图每一段的高度上限，单位是设备像素。 */
const FULL_PAGE_TILE = 12000

/**
 * 整页截图。
 *
 * Chrome 单次截图最高 16384 个设备像素，再高的部分不会报错，而是从页面顶端重新画一遍。
 * 手机宽度下设备像素比是 2，整页超过了这个高度，所以分段截取，再拼成一张。
 * 一段就够时直接用那一段，不重新编码。
 */
async function captureFullPage(page) {
  const { width, height, ratio } = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    ratio: window.devicePixelRatio,
  }))
  const step = Math.floor(FULL_PAGE_TILE / ratio)
  const tiles = []
  // 最高的那一段有多高（设备像素），核对时用来确认没有哪一段超过上限。
  let tallest = 0
  for (let y = 0; y < height; y += step) {
    const clip = { x: 0, y, width, height: Math.min(step, height - y) }
    tallest = Math.max(tallest, Math.round(clip.height * ratio))
    tiles.push({ y: Math.round(y * ratio), data: await page.screenshot({ fullPage: true, clip }) })
  }
  const expected = { width: Math.round(width * ratio), height: Math.round(height * ratio) }
  if (tiles.length === 1) return { buffer: tiles[0].data, expected, tiles: 1, tallest }

  // 拼接放在一个空白页里做，不动正在拍的页面。
  const board = await page.context().newPage()
  try {
    const stitched = await board.evaluate(
      async ({ parts, size }) => {
        const canvas = document.createElement('canvas')
        canvas.width = size.width
        canvas.height = size.height
        const context = canvas.getContext('2d')
        for (const part of parts) {
          const image = new Image()
          image.src = `data:image/png;base64,${part.data}`
          await image.decode()
          context.drawImage(image, 0, part.y)
        }
        return canvas.toDataURL('image/png').split(',')[1]
      },
      { parts: tiles.map((tile) => ({ y: tile.y, data: tile.data.toString('base64') })), size: expected },
    )
    return { buffer: Buffer.from(stitched, 'base64'), expected, tiles: tiles.length, tallest }
  } finally {
    await board.close()
  }
}

/** PNG 文件头里记的宽和高。 */
function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

async function takeScreenshots(browser, url, gpu) {
  mkdirSync(shotsDir, { recursive: true })
  const saved = []
  const shoot = async (page, name, options = {}) => {
    const file = path.join(shotsDir, name)
    await page.screenshot({ path: file, ...options })
    saved.push(path.relative(root, file))
  }
  const shootFullPage = async (page, name, label) => {
    const file = path.join(shotsDir, name)
    const { buffer, expected, tiles, tallest } = await captureFullPage(page)
    writeFileSync(file, buffer)
    saved.push(path.relative(root, file))
    const size = pngSize(buffer)
    check(
      '截图',
      `${label}：整页截图是完整的一张，宽高与页面一致（超过浏览器单次截图的上限时分段截取再拼接）`,
      size.width === expected.width && size.height === expected.height && tallest <= FULL_PAGE_TILE,
      JSON.stringify({ size, expected, tiles, tallest }),
    )
  }

  for (const [mode, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({ ...viewport.context, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'networkidle' })
    await storyReady(page)
    await page.evaluate(() => document.fonts.ready)
    const prefix = mode === 'desktop' ? 'desktop-1440' : 'mobile-390'

    await shoot(page, `${prefix}-first-screen.png`)
    await shootFullPage(page, `${prefix}-full.png`, viewport.label)

    if (mode === 'mobile') {
      await page.click('.menu-toggle')
      await shoot(page, `${prefix}-menu.png`)
      await page.click('.menu-toggle')
    }

    // 适用场景、团队介绍：各拍一张，标题露在页眉下方。
    for (const id of ['scenarios', 'team']) {
      await page.evaluate((sectionId) => {
        const header = document.querySelector('[data-site-header]').getBoundingClientRect().height
        const top = document.getElementById(sectionId).getBoundingClientRect().top + window.scrollY
        window.scrollTo(0, top - header)
      }, id)
      // 导航里「当前区块」的标记是滚动之后才更新的，等它跟上再拍。
      await page.waitForFunction((sectionId) => document.querySelector('.site-nav__link[aria-current="true"]')?.getAttribute('href') === `#${sectionId}`, id, { timeout: 3000 }).catch(() => {})
      await shoot(page, `${prefix}-${id}.png`)
    }
    await page.evaluate(() => window.scrollTo(0, 0))

    // 演示交互后的状态：加入验收单，并从草稿定位到验收单。
    await page.click('[data-action="add-acceptance"]')
    await page.click('[data-cite="acceptance"]')
    await page.evaluate(() => document.querySelector('.demo').scrollIntoView({ block: 'start' }))
    if (mode === 'desktop') {
      await page.evaluate(() => window.scrollBy(0, -16))
      await shoot(page, `${prefix}-demo-reviewed.png`)
    } else {
      await page.evaluate(() => document.getElementById('demo-material-acceptance').scrollIntoView({ block: 'center' }))
      await shoot(page, `${prefix}-demo-reviewed.png`)
    }

    // 事项 B：日期冲突。
    await page.click('.demo__reset')
    await page.click('[data-issue="B"]')
    if (mode === 'desktop') {
      await page.evaluate(() => {
        document.querySelector('.demo').scrollIntoView({ block: 'start' })
        window.scrollBy(0, -16)
      })
    } else {
      await page.evaluate(() => document.getElementById('demo-draft').scrollIntoView({ block: 'start' }))
    }
    await shoot(page, `${prefix}-demo-date-conflict.png`)
    await context.close()

    // 首屏叙事的四个画面：剑垂下来、散开、聚成小模型、连成网络。
    // 用停住的模拟时钟拍，同一台机器上每次运行得到的图片完全一样。
    if (gpu) {
      const paused = await openPaused(browser, viewport, url)
      const beats = [
        [1, 'story-1-sword'],
        [1.55, 'story-2-dissolve'],
        [2, 'story-3-models'],
        [3, 'story-4-network'],
      ]
      for (const [beat, name] of beats) {
        await holdBeat(paused.page, beat)
        await shoot(paused.page, `${prefix}-${name}.png`)
      }
      await paused.context.close()
    }
  }
  return saved
}

/** 构建产物（页面、脚本、样式、图标）里不应留有旧品牌名或律所措辞。 */
function checkBundle(group) {
  const assets = readdirSync(path.join(distDir, 'assets'))
  const read = (file) => readFileSync(path.join(distDir, file), 'utf8')
  const size = (file) => statSync(path.join(distDir, file)).size
  // 字体是二进制文件，只在文字类的文件里找旧字样。
  const files = ['index.html', 'favicon.svg', ...assets.filter((name) => TEXT_FILE.test(name)).map((name) => `assets/${name}`)]
  const leftovers = files.flatMap((file) => findRetired(read(file)).map((word) => `${file}：${word}`))
  check(group, `构建产物里的 ${files.length} 个页面、脚本、样式和图标文件都没有旧品牌名或律所措辞`, leftovers.length === 0, leftovers.join('；'))
  const html = read('index.html')
  check(group, '关闭 JavaScript 时也能看到品牌名、口号和页面描述', html.includes(`<h1>${SPEC.title}</h1>`) && html.includes('各行各业'), html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>')).replace(/\s+/g, ' ').slice(0, 160))

  // 首屏先出文字：三维引擎不在页面一打开就下载的脚本里，而是单独一个文件，用到时才取。
  const eager = [...html.matchAll(/(?:src|href)="\.\/assets\/([^"]+\.js)"/g)].map((match) => match[1])
  const lazy = assets.filter((name) => name.endsWith('.js') && !eager.includes(name))
  const hasEngine = (name) => read(`assets/${name}`).includes('THREE.')
  const eagerSize = eager.reduce((total, name) => total + size(`assets/${name}`), 0)
  check(
    group,
    `三维引擎单独打包、用到时才下载：页面一打开就下载的脚本共 ${Math.round(eagerSize / 1024)} kB，里面不含引擎`,
    eager.length >= 1 && !eager.some(hasEngine) && lazy.some(hasEngine) && eagerSize < 400 * 1024,
    show({ eager, lazy: lazy.map((name) => `${name}（${Math.round(size(`assets/${name}`) / 1024)} kB）`) }),
  )

  // 英文字体随站点自带，不向第三方字体服务发请求。
  const fonts = assets.filter((name) => name.endsWith('.woff2'))
  const styles = assets.filter((name) => name.endsWith('.css')).map((name) => read(`assets/${name}`)).join('\n')
  const preloaded = html.match(/<link rel="preload" as="font" type="font\/woff2" href="\.\/assets\/([^"]+)" crossorigin/)?.[1]
  check(
    group,
    '英文字体只有一个文件，随站点自带，并在页面头部预先加载；页面和样式里没有第三方字体服务的地址',
    fonts.length === 1 && preloaded === fonts[0] && styles.includes(fonts[0]) && size(`assets/${fonts[0]}`) < 60 * 1024 && !/fonts\.(?:googleapis|gstatic)\.com|https?:\/\/[^"')\s]+\.woff/.test(html + styles),
    show({ fonts, preloaded }),
  )
  const license = path.join(distDir, FONT_LICENSE)
  check(group, '字体的许可文件（SIL Open Font License）随站点一起发布', existsSync(license) && /SIL Open Font License/i.test(readFileSync(license, 'utf8')) && /Sora/.test(readFileSync(license, 'utf8')), FONT_LICENSE)
}

/** 已部署站点的线上检查：能不能直接打开、静态文件的缓存、基本的安全响应头。 */
async function checkDeployment(url, group) {
  const response = await fetch(url, { redirect: 'manual' })
  const html = await response.text()
  check(group, '首页走 HTTPS，直接返回 200', url.startsWith('https://') && response.status === 200, `状态码 ${response.status}`)

  const header = (name) => response.headers.get(name) ?? ''
  const security = { nosniff: header('x-content-type-options'), referrer: header('referrer-policy'), frame: header('x-frame-options') }
  check(group, '响应头：禁止猜测文件类型、限制来源信息、禁止被别的网站嵌入', security.nosniff === 'nosniff' && security.referrer === 'strict-origin-when-cross-origin' && security.frame === 'DENY', show(security))

  const assets = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+)"/g)].map((match) => new URL(match[1], url).href)
  const caches = []
  const leftovers = findRetired(html).map((word) => `index.html：${word}`)
  // 边取边找：用到时才下载的脚本（三维场景）不写在页面里，要从别的脚本里找出来。
  for (const asset of assets) {
    const assetResponse = await fetch(asset)
    const file = asset.split('/').pop()
    caches.push({ file, status: assetResponse.status, cache: assetResponse.headers.get('cache-control') ?? '' })
    // 字体是二进制文件，不在里面找文字。
    if (!TEXT_FILE.test(file)) continue
    const text = await assetResponse.text()
    leftovers.push(...findRetired(text).map((word) => `${file}：${word}`))
    for (const match of text.matchAll(/["'`]\.\/([\w.-]+\.js)["'`]/g)) {
      const linked = new URL(match[1], asset).href
      if (!assets.includes(linked)) assets.push(linked)
    }
  }
  const kinds = (pattern) => caches.filter((item) => pattern.test(item.file)).length
  check(
    group,
    `带哈希的 ${assets.length} 个脚本、样式和字体文件（包括用到时才下载的三维场景）都能取到，并标记为可长期缓存`,
    kinds(/\.js$/) >= 2 && kinds(/\.css$/) >= 1 && kinds(/\.woff2$/) === 1 && caches.every((item) => item.status === 200 && item.cache.includes('immutable')),
    show(caches),
  )
  const license = await fetch(new URL(FONT_LICENSE, url))
  check(group, '字体的许可文件能取到', license.status === 200 && /SIL Open Font License/i.test(await license.text()), `状态码 ${license.status}`)

  check(group, '线上的页面、脚本和样式里没有旧品牌名或律所措辞', leftovers.length === 0, leftovers.join('；'))
  check(group, `线上页面标题为「${SPEC.title}」`, html.includes(`<title>${SPEC.title}</title>`), html.match(/<title>[^<]*<\/title>/)?.[0] ?? '')

  const robots = header('x-robots-tag')
  console.log(`  · 搜索引擎收录：${robots.includes('noindex') ? '响应头带 noindex，不会被收录' : '没有 noindex，可以被搜索引擎收录'}`)
}

/** 命令行里的 --url <网址>：核对已经部署的站点，而不是本地构建。 */
function readTargetUrl() {
  const args = process.argv.slice(2)
  const index = args.findIndex((arg) => arg === '--url' || arg.startsWith('--url='))
  if (index === -1) return null
  const raw = args[index].startsWith('--url=') ? args[index].slice('--url='.length) : args[index + 1]
  if (!raw) throw new Error('--url 后面要跟网址，例如 --url https://example.com/')
  const url = new URL(raw)
  url.hash = ''
  return url.href
}

// ---------- 主流程 ----------

async function main() {
  const targetUrl = readTargetUrl()
  if (targetUrl) {
    await run({ mainUrl: targetUrl, altUrl: null, live: true })
    return
  }

  if (!existsSync(path.join(distDir, 'index.html'))) {
    console.error('没有找到 dist/index.html。请先运行 npm run build。')
    process.exit(2)
  }

  console.log('准备：用第二套配置（邮箱、Logo、主体信息都已填写）另外构建一份，仅供本次核对…')
  await build({
    root,
    logLevel: 'error',
    build: { outDir: altDir, emptyOutDir: true },
    plugins: [
      {
        name: 'verify-alt-site-config',
        enforce: 'pre',
        transform(code, id) {
          if (!id.split('?')[0].endsWith('/src/config/site.ts')) return null
          const swaps = [
            ["contactEmail: '',", `contactEmail: '${ALT.email}',`],
            ["src: '',", `src: '${ALT.logo}',`],
            ["entityName: '',", `entityName: '${ALT.entity}',`],
            ["icpNumber: '',", `icpNumber: '${ALT.icp}',`],
          ]
          let next = code
          for (const [from, to] of swaps) {
            if (next.split(from).length !== 2) throw new Error(`site.ts 里找不到唯一的「${from}」，请同步更新 scripts/verify.mjs`)
            next = next.replace(from, to)
          }
          return next
        },
      },
    ],
  })

  const serve = (outDir, port) => preview({ root, logLevel: 'silent', build: { outDir }, preview: { port, host: '127.0.0.1', strictPort: false, open: false } })
  const mainServer = await serve(distDir, 4317)
  const altServer = await serve(altDir, 4327)
  try {
    await run({ mainUrl: mainServer.resolvedUrls.local[0], altUrl: altServer.resolvedUrls.local[0], live: false })
  } finally {
    await new Promise((resolve) => mainServer.httpServer.close(resolve))
    await new Promise((resolve) => altServer.httpServer.close(resolve))
  }
}

/**
 * 逐项核对。
 * live 为 true 时核对的是已部署的站点：跳过第二套配置和截图，加上线上响应头的检查。
 */
async function run({ mainUrl, altUrl, live }) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: GPU_ARGS })
  const gpu = await hasHardwareWebGL(browser)
  console.log(`${live ? '已部署的站点' : '生产构建'}：${mainUrl}　浏览器：Chrome ${browser.version()}　硬件 WebGL：${gpu ? '可用' : '不可用'}`)
  if (!gpu) console.log('  · 这台机器的无头 Chrome 拿不到硬件 WebGL：首屏三维画面的核对和截图会跳过，只核对线稿。')
  const origin = new URL(mainUrl).origin

  try {
    if (live) {
      section('【线上】部署检查')
      await checkDeployment(mainUrl, '线上·部署')
    } else {
      section('【构建产物】品牌与措辞')
      checkBundle('构建产物')
    }

    for (const [mode, viewport] of Object.entries(VIEWPORTS)) {
      const context = await browser.newContext({ ...viewport.context, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] })
      const page = await context.newPage()
      const errors = watchErrors(page)
      // 记下页面发往别的网站的请求。字体、脚本都是自带的，应该一个都没有。
      const external = []
      page.on('request', (request) => {
        const target = new URL(request.url())
        if (target.protocol.startsWith('http') && target.origin !== origin) external.push(request.url())
      })
      await page.goto(mainUrl, { waitUntil: 'networkidle' })

      section(`【${viewport.label}】页面基础`)
      await checkBasics(page, `${viewport.label}·基础`)

      section(`【${viewport.label}】首屏画面（减少动态效果）`)
      await checkStoryStatic(page, `${viewport.label}·首屏`, gpu)

      section(`【${viewport.label}】清单 1：导航与区块入口`)
      await checkNavigation(page, `${viewport.label}·导航`, mode)

      section(`【${viewport.label}】清单 2：演示交互`)
      await page.goto(mainUrl, { waitUntil: 'networkidle' })
      await checkDemo(page, `${viewport.label}·演示`, mode)

      section(`【${viewport.label}】清单 3：合作入口`)
      await page.goto(mainUrl, { waitUntil: 'networkidle' })
      await checkContactSummaryMode(page, `${viewport.label}·合作`)

      section(`【${viewport.label}】清单 4：版式、裁切与横向溢出`)
      await page.goto(mainUrl, { waitUntil: 'networkidle' })
      await checkLayout(page, `${viewport.label}·版式`, mode)

      section(`【${viewport.label}】清单 4：键盘完成主流程`)
      await checkKeyboard(page, `${viewport.label}·键盘`, mode)

      section(`【${viewport.label}】对比度与无障碍`)
      await page.goto(mainUrl, { waitUntil: 'networkidle' })
      await checkAccessibility(page, `${viewport.label}·无障碍`, mode)

      check(`${viewport.label}·基础`, '整个过程控制台没有报错', errors.length === 0, errors.join('；'))
      check(`${viewport.label}·基础`, '整个过程页面没有向本站以外的任何地址发请求', external.length === 0, external.slice(0, 5).join('；'))
      await context.close()
    }

    section('【两种宽度】首屏的滚动叙事、入场动效与光标')
    if (gpu) {
      for (const [mode, viewport] of Object.entries(VIEWPORTS)) {
        await checkStoryAnimated(browser, mainUrl, '首屏·动画', mode, viewport)
      }
    } else {
      console.log('  · 已跳过（没有硬件 WebGL）')
    }

    section('【两种宽度】首屏画面的降级')
    for (const [mode, viewport] of Object.entries(VIEWPORTS)) {
      await checkStoryFallback(browser, mainUrl, '首屏·降级', mode, viewport)
    }

    section('【很矮的视口】首屏不叠字')
    await checkStoryShort(browser, mainUrl, '首屏·矮视口')

    section('【两种宽度】清单 3：复制权限受限')
    for (const viewport of Object.values(VIEWPORTS)) {
      await checkClipboardFallback(browser, mainUrl, '合作·权限受限', viewport)
    }

    if (altUrl) {
      section('【第二套配置】清单 3：填入邮箱、Logo 和主体信息之后')
      for (const viewport of Object.values(VIEWPORTS)) {
        await checkAltConfig(browser, altUrl, '第二套配置', viewport)
      }
    }

    section('【动态效果】')
    await checkMotion(browser, mainUrl, '动态效果')

    if (!live) {
      section('【截图】')
      const saved = await takeScreenshots(browser, mainUrl, gpu)
      for (const file of saved) console.log(`  已保存 ${file}`)
    }
  } finally {
    await browser.close()
  }

  const failed = results.filter((result) => !result.ok)
  console.log(`\n共 ${results.length} 项核对，通过 ${results.length - failed.length} 项，未通过 ${failed.length} 项。`)
  if (failed.length > 0) {
    console.log('\n未通过的项目：')
    for (const result of failed) console.log(`  ✗ [${result.group}] ${result.name}\n      ${result.detail}`)
    process.exit(1)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
