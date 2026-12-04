#!/usr/bin/env node
/**
 * 验收脚本：对生产构建（dist/）逐项核对验收清单，并重拍桌面和手机截图。
 *
 * 清单来自最初的开发计划第 6 节；2026-12-05 品牌改为 Damox、定位改为面向各行业，
 * 这里的期望文案随之更新，并加上「不再出现旧品牌名和律所措辞」的核对。
 *
 * 用法：npm run verify（会先做一次生产构建，再跑本脚本）。
 * 需要本机装有 Google Chrome（脚本驱动系统里的 Chrome，不另外下载浏览器）。
 * 每次运行都会重拍 docs/screenshots/ 下的截图。
 *
 * 核对已经部署的站点：node scripts/verify.mjs --url https://你的网址/
 * 这种用法不做本地构建、不重拍截图，也不核对第二套配置，另外会检查线上的响应头。
 *
 * 期望值（材料摘录、草稿原文、标题、各区块文案）在这里单独写了一份，
 * 不从应用的数据文件里读，这样两边不一致时能查出来。改文案时两边都要改。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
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
  heroTitle: '让专业 AI 在你的设备上工作。',
  heroLead:
    '我们为各行各业的专业团队开发在本地运行的行业小模型。从你们的一类重复工作开始，帮团队找到支持结论的材料，并看清还缺哪一份依据。',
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

function check(group, name, ok, detail = '') {
  results.push({ group, name, ok: Boolean(ok), detail })
  const mark = ok ? '✓' : '✗'
  console.log(`  ${mark} ${name}${!ok && detail ? `\n      ${detail}` : ''}`)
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
    const drawn = (style) => style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2
    const own = getComputedStyle(target)
    // 首屏预览卡片的链接把焦点线画在铺满整张卡片的 ::after 上。
    const after = getComputedStyle(target, '::after')
    const onAfter = after.content !== 'none' && drawn(after)
    return { visible: drawn(own) || onAfter, width: onAfter ? after.outlineWidth : own.outlineWidth }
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

// ---------- 各项核对 ----------

async function checkBasics(page, group) {
  const info = await page.evaluate((ids) => ({
    lang: document.documentElement.lang,
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content ?? '',
    h1: document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim(),
    lead: document.querySelector('.hero__lead').textContent.trim(),
    bodyFont: parseFloat(getComputedStyle(document.body).fontSize),
    lineHeight: parseFloat(getComputedStyle(document.body).lineHeight) / parseFloat(getComputedStyle(document.body).fontSize),
    container: Math.round(document.querySelector('.container').getBoundingClientRect().width),
    statusTags: [...document.querySelectorAll('.tag--status')].map((tag) => tag.textContent.trim()),
    demoTags: [...document.querySelectorAll('.tag--demo')].map((tag) => tag.textContent.trim()),
    sectionTitles: Object.fromEntries(ids.map((id) => [id, document.querySelector(`#${id} h2`)?.textContent.trim()])),
    sectionOrder: [...document.querySelectorAll('main > section[id]')].map((element) => element.id),
    brand: document.querySelector('[data-site-header] .logo__text')?.textContent.trim() ?? '',
    slogan: {
      text: document.querySelector('.hero__slogan')?.textContent.trim() ?? '',
      lang: document.querySelector('.hero__slogan')?.getAttribute('lang') ?? '',
    },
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
  check(group, '首屏标题与正文同预期一致，正文写明面向各行各业', info.h1 === SPEC.heroTitle && info.lead === SPEC.heroLead && info.lead.includes('各行各业'), `${info.h1} / ${info.lead}`)
  check(group, '六个区块按「演示、适用场景、共建服务、研究、团队、合作」排列，标题同预期一致', same(info.sectionOrder, SPEC.sectionIds) && same(info.sectionTitles, SPEC.sectionTitles), show({ order: info.sectionOrder, titles: info.sectionTitles }))
  check(group, '产品区说明与预期一致', info.demoLead === SPEC.demoLead, info.demoLead)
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

  await page.click('.hero__actions a[href="#demo"]')
  await settle(page)
  check(group, '首屏主按钮「体验材料核对」到达产品演示', anchorOk(await anchorOffset(page, 'demo'), 'demo'), show(await anchorOffset(page, 'demo')))
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.click('.hero__actions a[href="#services"]')
  await settle(page)
  check(group, '首屏次按钮「查看共建方案」到达共建服务', anchorOk(await anchorOffset(page, 'services'), 'services'), show(await anchorOffset(page, 'services')))

  await page.click(`${header} .site-header__brand`)
  await settle(page)
  const top = await page.evaluate(() => window.scrollY)
  check(group, '点击品牌标志回到页面顶部', top === 0, `scrollY=${top}`)

  const footerLinks = await page.$$eval('footer nav a', (links) => links.map((link) => link.getAttribute('href')))
  check(group, '页脚导航包含六个区块', same(footerLinks, SPEC.sectionIds.map((id) => `#${id}`)), show(footerLinks))

  const hero = await page.evaluate(() => {
    const preview = document.querySelector('.preview')
    const text = document.querySelector('.hero__text').getBoundingClientRect()
    return {
      previewCount: document.querySelectorAll('.preview').length,
      sideBySide: preview ? preview.getBoundingClientRect().left >= text.right : false,
      previewText: preview ? preview.textContent : '',
      nextSection: document.querySelector('.hero').nextElementSibling?.id,
      demoCount: document.querySelectorAll('.demo').length,
    }
  })
  if (mode === 'desktop') {
    check(group, '桌面首屏两栏，右侧是演示初始状态的预览', hero.previewCount === 1 && hero.sideBySide && hero.previewText.includes(SPEC.issueA) && hero.previewText.includes('80,000 元'), show(hero))
    await page.click('.preview')
    await settle(page)
    check(group, '点击预览进入完整演示', anchorOk(await anchorOffset(page, 'demo'), 'demo'), show(await anchorOffset(page, 'demo')))
  } else {
    check(group, '手机首屏不渲染预览，完整演示紧接首屏且只有一份', hero.previewCount === 0 && hero.nextSection === 'demo' && hero.demoCount === 1, show(hero))
  }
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

  await tabUntil(page, '.hero__actions a[href="#demo"]')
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
  } else {
    await page.goto(page.url().split('#')[0], { waitUntil: 'networkidle' })
    await tabUntil(page, '.preview__enter')
    const ring = await focusRing(page)
    const link = await page.evaluate(() => {
      const active = document.activeElement
      const card = active.closest('.preview').getBoundingClientRect()
      const area = getComputedStyle(active, '::after')
      return {
        text: active.textContent.trim(),
        name: active.getAttribute('aria-label') ?? active.textContent.trim(),
        // 链接的点击范围（::after）应当与整张卡片一样大。
        coversCard: Math.abs(parseFloat(area.width) - card.width) < 1 && Math.abs(parseFloat(area.height) - card.height) < 1,
      }
    })
    await page.keyboard.press('Enter')
    await settle(page)
    const hash = await page.evaluate(() => location.hash)
    check(group, '键盘：首屏预览卡片的链接名称就是可见的「进入完整演示」，有焦点线，回车进入演示', ring.visible && link.text === '进入完整演示' && link.name === link.text && link.coversCard && hash === '#demo', show({ ring, link, hash }))
  }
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

async function takeScreenshots(browser, url) {
  mkdirSync(shotsDir, { recursive: true })
  const saved = []
  const shoot = async (page, name, options = {}) => {
    const file = path.join(shotsDir, name)
    await page.screenshot({ path: file, ...options })
    saved.push(path.relative(root, file))
  }

  for (const [mode, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({ ...viewport.context, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const prefix = mode === 'desktop' ? 'desktop-1440' : 'mobile-390'

    await shoot(page, `${prefix}-first-screen.png`)
    await shoot(page, `${prefix}-full.png`, { fullPage: true })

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
  }
  return saved
}

/** 构建产物（页面、脚本、样式、图标）里不应留有旧品牌名或律所措辞。 */
function checkBundle(group) {
  const files = [
    'index.html',
    'favicon.svg',
    ...readdirSync(path.join(distDir, 'assets')).map((name) => `assets/${name}`),
  ]
  const leftovers = files.flatMap((file) => findRetired(readFileSync(path.join(distDir, file), 'utf8')).map((word) => `${file}：${word}`))
  check(group, `构建产物的 ${files.length} 个文件里没有旧品牌名或律所措辞`, leftovers.length === 0, leftovers.join('；'))
  const html = readFileSync(path.join(distDir, 'index.html'), 'utf8')
  check(group, '关闭 JavaScript 时也能看到品牌名、口号和页面描述', html.includes(`<h1>${SPEC.title}</h1>`) && html.includes('各行各业'), html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>')).replace(/\s+/g, ' ').slice(0, 160))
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
  for (const asset of assets) {
    const assetResponse = await fetch(asset)
    const file = asset.split('/').pop()
    caches.push({ file, status: assetResponse.status, cache: assetResponse.headers.get('cache-control') ?? '' })
    leftovers.push(...findRetired(await assetResponse.text()).map((word) => `${file}：${word}`))
  }
  check(group, `带哈希的 ${assets.length} 个脚本和样式文件都能取到，并标记为可长期缓存`, assets.length >= 2 && caches.every((item) => item.status === 200 && item.cache.includes('immutable')), show(caches))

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
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  console.log(`${live ? '已部署的站点' : '生产构建'}：${mainUrl}　浏览器：Chrome ${browser.version()}`)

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
      await page.goto(mainUrl, { waitUntil: 'networkidle' })

      section(`【${viewport.label}】页面基础`)
      await checkBasics(page, `${viewport.label}·基础`)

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
      await context.close()
    }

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
      const saved = await takeScreenshots(browser, mainUrl)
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
