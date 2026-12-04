# Damox 官网

Damox（口号 *Intelligent in your hand*）的单页中文官网：行业专用小模型与本地工作台，面向各行各业，不针对某一个行业。页面里有一个访客可以亲手操作的材料核对演示，全部使用内置的虚构材料，在浏览器里运行，不需要账号、后端或上传文件。

线上地址：<https://zhixu-ten.vercel.app>（2026-12-04 按负责人要求部署到 Vercel。网址里的 `zhixu` 是改名前的项目名）。

**线上目前还是 12-04 的旧版本（知序科技、面向律所、团队区有姓名）。** 12-05 的改版已经推送到 GitHub，但发布被 Vercel 拦下，需要负责人先做一步设置，见下文「部署」。

项目状态：**共建规划中**。

2026-12-05 按负责人要求改版：品牌由「知序科技」改为 Damox；全站从「面向税法律所」改为面向各行各业，新增「适用场景」区块；团队区不再写个人姓名，改为一段介绍。最初的开发计划（《知序科技_官网开发计划.md》）里的页面结构、演示交互、视觉与验收清单仍然沿用，文案以本仓库 `src/content/` 为准。

| 桌面 1440px | 手机 390px |
|---|---|
| ![桌面首屏](docs/screenshots/desktop-1440-first-screen.png) | <img src="docs/screenshots/mobile-390-first-screen.png" alt="手机首屏" width="300"> |

## 本地启动

需要 Node.js 20（20.19 以上）、22（22.12 以上）、24 或 26。

```bash
npm install        # 安装依赖
npm run dev        # 本地开发，默认 http://localhost:5173
```

```bash
npm run build      # 生产构建，产物是 dist/ 下的静态文件
npm run preview    # 在本地预览生产构建，默认 http://localhost:4173
```

```bash
npm run check      # 一条命令跑完：代码检查 + 单元测试 + 生产构建 + 验收脚本
```

也可以分开跑：`npm run lint`、`npm test`、`npm run verify`。`verify` 会先构建，再用本机的 Google Chrome 打开生产构建逐项核对验收清单，并重拍 `docs/screenshots/` 下的截图，所以需要电脑上装有 Chrome。

`dist/` 可以放到任何静态托管上。资源路径是相对的，放在域名根目录或子目录都能用。

## 部署

站点部署在 Vercel，项目名 `zhixu`（改名前起的，没有跟着改），线上地址 <https://zhixu-ten.vercel.app>（`zhixu.vercel.app` 已被别人占用，这是 Vercel 分配的地址）。想让网址也带 Damox，可以在 Vercel 控制台的 Domains 里另加一个域名。构建方式、静态文件缓存和几个安全响应头写在 `vercel.json` 里。

2026-12-04 用 Vercel 命令行发布了第一版。**现在推送到 GitHub 不会自动更新线上**，Vercel 项目还没有和这个仓库关联。

### 为什么改版还没上线

命令行发布（`npx vercel deploy --prod`）被 Vercel 拦下，提示 `The commit author doesn't have access to this team`。12-04 第一次发布成功，之后的两次（12-04 一次、12-05 改版一次）都被拦，同一个提交作者为什么第一次能过，没有查清。Vercel 免费版要求提交作者是账号本人，按关联的 GitHub 账号或账号里验证过的邮箱核对；这个仓库的提交邮箱不在 Vercel 账号里。被拦的发布不会影响线上，只是项目的部署列表里会多出几条 Blocked 记录。

### 怎么让改版上线（二选一，都需要账号本人操作）

1. **把 Vercel 项目和 GitHub 仓库关联**（推荐）。在仓库目录运行一次 `npx vercel git connect`，或者在 Vercel 控制台的项目设置（Settings → Git）里关联 `ANTI-Tony/off_web`。之后每次推送到 `main` 自动发布。负责人的个人主页就是这样发布的，用的是同一个提交邮箱，一直正常。关联本身不会触发发布，关联后再推送一次提交即可。
2. **在 Vercel 账号里添加并验证提交用的邮箱**（Account Settings → Email）。验证后命令行发布就不会再被拦，见 <https://vercel.com/docs/deployments/troubleshoot-project-collaboration>。

命令行手动发布的步骤：

```bash
npm run check                      # 先在本地确认没问题
npx vercel deploy --prod           # 发布到线上（本机需要先 npx vercel login）
```

发布后可以对线上站点再核对一遍：

```bash
node scripts/verify.mjs --url https://zhixu-ten.vercel.app/
```

其他说明：

- 线上地址任何人都能打开，也可以被搜索引擎收录。如果正式发布前不想被收录，在 `vercel.json` 的全站响应头里加一条 `X-Robots-Tag: noindex`。
- 每次发布还会生成一个带随机串的单次部署地址，那个地址需要登录 Vercel 才能看，对外请只用上面的线上地址。
- 有了正式域名后，在 Vercel 控制台的 Domains 里添加，再按下文素材清单补上分享卡片的网址和图片。

## 改内容时去哪里

品牌配置、展示文案和演示数据都与组件分开，改内容不需要动组件。

| 要改什么 | 文件 |
|---|---|
| 品牌名、口号、Logo 路径、联系邮箱、项目状态、注册主体与备案号、浏览器标题和页面描述 | `src/config/site.ts` |
| 页眉、首屏、适用场景、服务、研究、团队介绍、合作区、页脚的文案 | `src/content/copy.ts` |
| 演示里的四份材料、两个核对事项、草稿和各种状态文字 | `src/content/demo.ts` |
| 颜色、字体、页眉高度 | `src/styles/tokens.css` |

其余目录：

- `src/demo/` 演示的状态逻辑（切换事项、加入验收单、定位、重置），纯函数，带单元测试
- `src/components/` 页面各区块，`src/components/demo/` 是演示的三栏
- `src/lib/` 摘要生成、复制、高亮、中文排版等小工具
- `scripts/verify.mjs` 验收脚本。期望的文案在脚本里单独写了一份，改文案时两边都要改
- `docs/screenshots/` 桌面和手机截图

### 口号和团队介绍

- 口号在 `src/config/site.ts` 的 `slogan`，现在是负责人给的原话 `Intelligent in your hand`，显示在首屏、团队区落款、页脚和浏览器标题里。要改（例如改成名词形式的 `Intelligence in your hand`），只改这一处，再同步 `scripts/verify.mjs` 里的 `SPEC.slogan` 和 `SPEC.title`、`src/content/copy.test.ts` 里的断言。
- 团队介绍在 `src/content/copy.ts` 的 `team`：`origin` 是「我们是来自……」，`purpose` 是「目的是……」，页面上连成一段。`origin` 只用了最初计划里确认过的背景（研究方向、项目经历），没有写学校、城市和人数，需要的话直接改这一句。

### 换上正式 Logo

目前没有 Damox 的 Logo 素材，页眉用的是「Damox」文字标，浏览器标签上的图标也是临时的（深青底上的字母 D）。拿到素材后：

1. 把文件放进 `public/brand/`，例如 `public/brand/logo.svg`。
2. 在 `src/config/site.ts` 里把 `logo.src` 改成 `'brand/logo.svg'`。
3. 如果图片里已经带有品牌名，把 `logo.includesWordmark` 改成 `true`，页眉就只显示图片；否则图片右侧会保留文字标。
4. 用正式图标替换 `public/favicon.svg`。

### 填入联系邮箱

`src/config/site.ts` 里的 `contactEmail` 现在是空的，合作区显示的是「准备试点需求」：访客选所在行业、部署环境，写一句目标，点「复制需求摘要」在本地生成文本。行业默认不选，没选时摘要里写「尚未选择」。

填入真实邮箱后，合作区会多出邮箱地址、「复制邮箱」和「打开邮件草稿」。邮件草稿带着收件人、主题和摘要在访客自己的邮件软件里打开，由访客确认发送，官网本身不发送任何内容。

### 注册主体和备案号

取得真实信息后填进 `src/config/site.ts` 的 `legal.entityName` 和 `legal.icpNumber`，页脚会自动显示，备案号链接到工信部备案查询。留空则不显示。

## 演示说明

演示在 `#demo` 区块，桌面是「核对事项 / 原始材料 / 结论草稿」三栏，手机按同样的顺序堆叠。示例选的是各行业都会遇到的一件事：核对一笔咨询服务费付款。

- **事项 A「这笔付款对应什么服务？」** 默认选中。草稿引用服务合同（材料 1）和银行流水（材料 2）；交付情况目前只有经办人邮件里的一句陈述（材料 3），所以状态是「待补验收记录」。
- 点草稿里的引用编号或引用列表里的任一行，会定位到对应的原文摘录并标出「已定位」。
- 点「加入示例验收单」，出现第 4 份材料，事项 A 的交付情况改由验收单支持，状态变为「待人工复核」。再点不会重复添加，按钮会说明已经加过。
- **事项 B「实际付款日期是否一致？」** 并列经办人邮件的 4 月 10 日和银行流水的 4 月 12 日，状态是「日期待核对」。加入验收单不影响这项冲突，因为验收单记的是交付日期。
- 「重置演示」回到初始状态。

每种状态都有文字说明，颜色只是辅助。材料的页码、金额和日期沿用最初计划第 3 节；改版时只把「客户」换成了「经办人」、「律师复核」换成了「人工复核」这类只对律所成立的说法。改动时请同步修改 `src/content/demo.ts`，单元测试和验收脚本会各自核对一遍。

## 验收记录

2026-12-05 改版后对生产构建的自检结果。环境：macOS，Node 20.19.5，Chrome 158。

验收脚本在 1440px 和 390px 两种宽度下共做 208 项核对，全部通过；另有 106 项单元测试，全部通过。重新核对请运行 `npm run check`。

| 清单 | 结果 | 怎么核对的 |
|---|---|---|
| 从首页可进入产品演示、适用场景、共建服务、研究、团队和合作区，手机导航可展开和收起 | 通过 | 逐个点击页眉导航、「洽谈试点」、首屏两个按钮和页脚导航，确认跳到对应区块且标题没有被吸顶的页眉挡住。手机上确认菜单默认收起，点「菜单」展开、再点收起，点导航项后自动收起，按 Esc 或点菜单以外的地方也会收起。 |
| 切换两个事项时，摘录、引用高亮和草稿同步变化 | 通过 | 事项 A 高亮合同的服务内容与金额、流水的金额与摘要，草稿与预期一字不差；切到事项 B 后，高亮换成邮件的 4 月 10 日和流水的 4 月 12 日，草稿、引用列表和状态同时变化。 |
| 补充验收单仅影响交付证据 | 通过 | 加入后事项 A 的引用从材料 1、2、3 变为 1、2、4，状态变为「待人工复核」，合同与流水的引用和高亮不变；事项 B 的草稿、引用、对照表、状态都不变。连点三次仍是 4 份材料。 |
| 重置可恢复初始状态 | 通过 | 重置后的选中事项、材料、草稿、引用、状态与刚打开页面时逐项相同。 |
| 合作入口与当前邮箱配置一致 | 通过 | 当前未配置邮箱：合作区显示「准备试点需求」，全页没有邮箱地址和邮件链接。另用一份填了邮箱、Logo 和主体信息的临时构建核对了另一种配置：显示邮箱，「复制邮箱」和「打开邮件草稿」都有响应，选了行业后邮件主题跟着变。 |
| 需求摘要可复制或手动选取 | 通过 | 点「复制需求摘要」后剪贴板内容与预览一致，提示「已复制」。模拟复制权限受限时不显示「已复制」，改为提示手动复制，并自动选中完整摘要。 |
| 390px 和 1440px 下中文无裁切 | 通过 | 在初始、事项 B、加入验收单、定位验收单四种状态下，逐个检查页面上带文字的元素有没有超出视口或被容器裁掉，手机上另查了导航展开的状态。截图也逐张看过。 |
| 演示无横向溢出 | 通过 | 同样四种状态下，页面和演示区的内容宽度都没有超过可见宽度。 |
| 键盘可以完成主流程 | 通过 | 只用 Tab、回车、空格和方向键完成：跳到主要内容、进入演示、切换事项、加入验收单、定位引用、重置、填写并复制需求摘要；手机宽度下再加上展开菜单并跳转。经过的控件都有清晰的焦点线。 |
| 生产构建通过 | 通过 | `npm run build`：类型检查无报错，产物为 `index.html` 2.2 kB、CSS 31.2 kB（gzip 6.6 kB）、JS 261 kB（gzip 82 kB）。 |

改版要求的核对情况：

| 要求 | 结果 | 怎么核对的 |
|---|---|---|
| 改名 Damox，口号 Intelligent in your hand | 通过 | 页眉、页脚、团队区落款、浏览器标题（「Damox｜Intelligent in your hand」）和页面描述都已更换；口号显示在首屏并标为英文。页面文字和构建出的 4 个文件里都搜不到「知序」。 |
| 面向各行各业，不只针对律所 | 通过 | 页面文字和构建产物里搜不到「律所」「律师」「贵所」「所内」「案件」；「税」字只出现在适用场景和合作表单的行业名「法律与财税」里。新增的「适用场景」列了六类行业并写明是举例；合作表单改为选所在行业，留有「其他行业」。 |
| 团队不写姓名，改为一段介绍 | 通过 | 团队区是一段以「我们是来自」开头、写明目的的介绍，没有成员卡片、头像和照片；页面文字和构建产物里搜不到原来的姓名。 |

其他要求的核对情况：

- 页面语言为 `zh-CN`，页面描述已设置。
- 首屏、六个区块的标题和说明、六类适用场景、三项服务及交付物、三项研究内容、团队介绍、页脚，都与验收脚本里单独写的一份预期文案逐字核对过。
- 页面标注「共建规划中」，演示标注「虚构材料演示」，共建服务标注「拟议方案」。
- 对比度：单元测试按 WCAG AA 核对了样式里用到的文字和控件配色（文字不低于 4.5:1，控件边界不低于 3:1）；验收脚本用 axe 按 WCAG 2.2 A/AA 规则扫描了多种状态，没有违规项。
- 系统开启「减少动态效果」时，平滑滚动、过渡和定位时的闪烁都会关闭。
- 正文字号手机 16px、桌面 17px，行高 1.7；内容宽度 1160px；日期对照表在窄屏变成卡片。

没有核对的部分：真机（iPhone、安卓）和 Safari、Firefox 上的实际表现没有测，以上结果都来自 Chrome 的桌面窗口和手机尺寸模拟。读屏软件只做了规则扫描，没有用 VoiceOver 实际走一遍。

## 截图

| | 桌面 1440px | 手机 390px |
|---|---|---|
| 首屏 | [desktop-1440-first-screen.png](docs/screenshots/desktop-1440-first-screen.png) | [mobile-390-first-screen.png](docs/screenshots/mobile-390-first-screen.png) |
| 整页 | [desktop-1440-full.png](docs/screenshots/desktop-1440-full.png) | [mobile-390-full.png](docs/screenshots/mobile-390-full.png) |
| 适用场景 | [desktop-1440-scenarios.png](docs/screenshots/desktop-1440-scenarios.png) | [mobile-390-scenarios.png](docs/screenshots/mobile-390-scenarios.png) |
| 团队介绍 | [desktop-1440-team.png](docs/screenshots/desktop-1440-team.png) | [mobile-390-team.png](docs/screenshots/mobile-390-team.png) |
| 事项 A，加入验收单后 | [desktop-1440-demo-reviewed.png](docs/screenshots/desktop-1440-demo-reviewed.png) | [mobile-390-demo-reviewed.png](docs/screenshots/mobile-390-demo-reviewed.png) |
| 事项 B，日期待核对 | [desktop-1440-demo-date-conflict.png](docs/screenshots/desktop-1440-demo-date-conflict.png) | [mobile-390-demo-date-conflict.png](docs/screenshots/mobile-390-demo-date-conflict.png) |
| 导航展开 | | [mobile-390-menu.png](docs/screenshots/mobile-390-menu.png) |

![演示：事项 A 加入验收单后](docs/screenshots/desktop-1440-demo-reviewed.png)

## 仍需负责人提供或确认的内容

| 内容 | 现在的处理 | 拿到后改哪里 |
|---|---|---|
| 口号的写法 | 用的是负责人给的原话 `Intelligent in your hand`。按英文语法，名词形式是 `Intelligence in your hand`，是否改由负责人定 | `src/config/site.ts` 的 `slogan`，见上文「口号和团队介绍」 |
| 团队介绍里「我们是来自……」 | 只写了已确认的专业背景，没有写学校、城市和人数 | `src/content/copy.ts` 的 `team.origin` |
| 适用场景里的行业和例子 | 六类行业是按工作特点举的例子，页面上写明不代表已有客户 | `src/content/copy.ts` 的 `scenarios.items`；合作表单的行业选项在 `contact.form.industry.options` |
| Damox 的正式 Logo（最好是 SVG 矢量稿） | 没有素材，页眉用「Damox」文字标 | `public/brand/` 加文件，`src/config/site.ts` 的 `logo` |
| 浏览器标签图标 | 临时图标（深青底色上的字母 D） | 替换 `public/favicon.svg` |
| 对外联系邮箱 | 未配置，合作区显示「准备试点需求」 | `src/config/site.ts` 的 `contactEmail` |
| 注册主体全称、ICP 备案号 | 未配置，页脚不显示 | `src/config/site.ts` 的 `legal` |
| 正式域名 | 现在用的是 Vercel 分配的 `zhixu-ten.vercel.app`，还带着旧名字。分享卡片的图片和网址要等正式域名，暂时没有加 | 在 Vercel 控制台添加域名，再在 `index.html` 补 `og:url`、`og:image` |
| 分享预览图（建议 1200×630） | 没有 | 放进 `public/`，在 `index.html` 补 `og:image` |
| 团队成员、照片 | 按负责人要求不写姓名，也没有照片 | 以后要加，在 `src/components/Team.tsx` 和 `src/content/copy.ts` 的 `team` 里补 |
| 合作机构、客户标志 | 没有放 | 确认可以公开后再加区块 |
| 试点周期、节时目标 | 页面上没有写任何数字，服务区整体标注为「拟议方案」 | 如果要写，写进 `src/content/copy.ts` 并保留「拟议」标注 |
| 是否让搜索引擎收录、是否关联 GitHub 自动发布 | 已部署到 Vercel，可被收录，未关联自动发布 | 见上文「部署」 |

## 内容边界

- 文案只写确认过的内容：公司做什么、长期方向和团队背景来自最初的开发计划，改版时换成了面向各行业的说法。没有个人姓名、虚构的成员、客户评价、新闻、融资数字或价格。
- 「适用场景」是举例，说明哪些工作适合共建，页面上写明不代表已有客户或已上线的产品。
- 演示材料全部是内置的虚构数据，官网不接收也不处理任何真实业务材料。
- 需求摘要只在访客的浏览器里生成，不经网络提交；官网没有后端，也没有接入统计或第三方脚本。
