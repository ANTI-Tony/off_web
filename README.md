# 知序科技官网

知序科技的单页中文官网：行业专用小模型与本地工作台。页面里有一个访客可以亲手操作的税务问询演示，全部使用内置的虚构材料，在浏览器里运行，不需要账号、后端或上传文件。

线上地址：<https://zhixu-ten.vercel.app>（2026-12-04 按负责人要求部署到 Vercel，见下文「部署」）。

项目状态：**共建规划中**。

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

站点部署在 Vercel，项目名 `zhixu`，线上地址 <https://zhixu-ten.vercel.app>（`zhixu.vercel.app` 已被别人占用，这是 Vercel 分配的地址）。构建方式、静态文件缓存和几个安全响应头写在 `vercel.json` 里。

2026-12-04 用 Vercel 命令行发布了第一版。**现在推送到 GitHub 不会自动更新线上**，Vercel 项目还没有和这个仓库关联。

### 以后怎么更新线上

推荐把 Vercel 项目和 GitHub 仓库关联起来，之后每次推送到 `main` 就会自动发布。在仓库目录运行一次 `npx vercel git connect`，或者在 Vercel 控制台的项目设置（Settings → Git）里关联。

不关联的话，用命令行手动发布：

```bash
npm run check                      # 先在本地确认没问题
npx vercel deploy --prod           # 发布到线上（本机需要先 npx vercel login）
```

手动发布可能被 Vercel 拦下，提示 `The commit author doesn't have access to this team`。第一版发布成功，紧接着的第二次就遇到了这个提示；被拦的那次只改了说明文档，线上内容没有受影响。Vercel 免费版要求最新一次提交的作者是账号本人，按关联的 GitHub 账号或邮箱核对。Vercel 文档给的办法是在 Account Settings → Email 里添加并验证提交用的邮箱，见 <https://vercel.com/docs/deployments/troubleshoot-project-collaboration>。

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
| 品牌名、Logo 路径、联系邮箱、项目状态、注册主体与备案号、浏览器标题和页面描述 | `src/config/site.ts` |
| 页眉、首屏、服务、研究、团队、合作区、页脚的文案 | `src/content/copy.ts` |
| 演示里的四份材料、两个问询事项、草稿和各种状态文字 | `src/content/demo.ts` |
| 颜色、字体、页眉高度 | `src/styles/tokens.css` |

其余目录：

- `src/demo/` 演示的状态逻辑（切换事项、加入验收单、定位、重置），纯函数，带单元测试
- `src/components/` 页面各区块，`src/components/demo/` 是演示的三栏
- `src/lib/` 摘要生成、复制、高亮、中文排版等小工具
- `scripts/verify.mjs` 验收脚本
- `docs/screenshots/` 桌面和手机截图

### 换上正式 Logo

目前没有收到 Logo 素材，页眉用的是「知序科技」文字标，浏览器标签上的图标也是临时的。拿到素材后：

1. 把文件放进 `public/brand/`，例如 `public/brand/logo.svg`。
2. 在 `src/config/site.ts` 里把 `logo.src` 改成 `'brand/logo.svg'`。
3. 如果图片里已经带有「知序科技」四个字，把 `logo.includesWordmark` 改成 `true`，页眉就只显示图片；否则图片右侧会保留文字标。
4. 用正式图标替换 `public/favicon.svg`。

### 填入联系邮箱

`src/config/site.ts` 里的 `contactEmail` 现在是空的，合作区显示的是「准备试点需求」：访客选业务类型、部署环境，写一句目标，点「复制需求摘要」在本地生成文本。

填入真实邮箱后，合作区会多出邮箱地址、「复制邮箱」和「打开邮件草稿」。邮件草稿带着收件人、主题和摘要在访客自己的邮件软件里打开，由访客确认发送，官网本身不发送任何内容。

### 注册主体和备案号

取得真实信息后填进 `src/config/site.ts` 的 `legal.entityName` 和 `legal.icpNumber`，页脚会自动显示，备案号链接到工信部备案查询。留空则不显示。

## 演示说明

演示在 `#demo` 区块，桌面是「问询事项 / 原始材料 / 答复草稿」三栏，手机按同样的顺序堆叠。

- **事项 A「这笔付款对应什么服务？」** 默认选中。草稿引用服务合同（材料 1）和银行流水（材料 2）；交付情况目前只有客户邮件里的一句陈述（材料 3），所以状态是「待补验收记录」。
- 点草稿里的引用编号或引用列表里的任一行，会定位到对应的原文摘录并标出「已定位」。
- 点「加入示例验收单」，出现第 4 份材料，事项 A 的交付情况改由验收单支持，状态变为「待律师复核」。再点不会重复添加，按钮会说明已经加过。
- **事项 B「实际付款日期是否一致？」** 并列客户邮件的 4 月 10 日和银行流水的 4 月 12 日，状态是「日期待核对」。加入验收单不影响这项冲突，因为验收单记的是交付日期。
- 「重置演示」回到初始状态。

每种状态都有文字说明，颜色只是辅助。材料的页码、金额和摘录都以开发计划第 3 节为准，改动时请同步修改 `src/content/demo.ts`，单元测试和验收脚本会各自核对一遍。

## 验收记录

2026-12-04 对生产构建的自检结果。环境：macOS，Node 20.19.5，Chrome 158。

验收脚本在 1440px 和 390px 两种宽度下共做 186 项核对，全部通过；另有 94 项单元测试，全部通过。重新核对请运行 `npm run check`。

部署后对线上站点 <https://zhixu-ten.vercel.app> 又跑了一遍（不含只能在本地做的第二套配置和截图，加上线上响应头的检查），共 173 项，全部通过。

| 清单 | 结果 | 怎么核对的 |
|---|---|---|
| 从首页可进入产品演示、共建服务、研究、团队和合作区，手机导航可展开和收起 | 通过 | 逐个点击页眉导航、「洽谈试点」、首屏两个按钮和页脚导航，确认跳到对应区块且标题没有被吸顶的页眉挡住。手机上确认菜单默认收起，点「菜单」展开、再点收起，点导航项后自动收起，按 Esc 或点菜单以外的地方也会收起。 |
| 切换两项问询时，摘录、引用高亮和草稿同步变化 | 通过 | 事项 A 高亮合同的服务内容与金额、流水的金额与摘要，草稿与计划原文一字不差；切到事项 B 后，高亮换成邮件的 4 月 10 日和流水的 4 月 12 日，草稿、引用列表和状态同时变化。 |
| 补充验收单仅影响交付证据 | 通过 | 加入后事项 A 的引用从材料 1、2、3 变为 1、2、4，状态变为「待律师复核」，合同与流水的引用和高亮不变；事项 B 的草稿、引用、对照表、状态都不变。连点三次仍是 4 份材料。 |
| 重置可恢复初始状态 | 通过 | 重置后的选中事项、材料、草稿、引用、状态与刚打开页面时逐项相同。 |
| 合作入口与当前邮箱配置一致 | 通过 | 当前未配置邮箱：合作区显示「准备试点需求」，全页没有邮箱地址和邮件链接。另用一份填了邮箱、Logo 和主体信息的临时构建核对了另一种配置：显示邮箱，「复制邮箱」和「打开邮件草稿」都有响应。 |
| 需求摘要可复制或手动选取 | 通过 | 点「复制需求摘要」后剪贴板内容与预览一致，提示「已复制」。模拟复制权限受限时不显示「已复制」，改为提示手动复制，并自动选中完整摘要。 |
| 390px 和 1440px 下中文无裁切 | 通过 | 在初始、事项 B、加入验收单、定位验收单四种状态下，逐个检查页面上带文字的元素有没有超出视口或被容器裁掉，手机上另查了导航展开的状态。截图也逐张看过。 |
| 演示无横向溢出 | 通过 | 同样四种状态下，页面和演示区的内容宽度都没有超过可见宽度。 |
| 键盘可以完成主流程 | 通过 | 只用 Tab、回车、空格和方向键完成：跳到主要内容、进入演示、切换事项、加入验收单、定位引用、重置、填写并复制需求摘要；手机宽度下再加上展开菜单并跳转。经过的控件都有清晰的焦点线。 |
| 生产构建通过 | 通过 | `npm run build`：类型检查无报错，产物为 `index.html` 2.2 kB、CSS 30.8 kB（gzip 6.5 kB）、JS 259 kB（gzip 81 kB）。 |

计划里其他要求的核对情况：

- 页面语言为 `zh-CN`，浏览器标题为「知序科技｜行业专用小模型与本地工作台」，页面描述已设置。
- 页眉、首屏、五个区块的标题和说明、三项服务及交付物、三项研究内容、团队介绍、页脚，都与计划第 2 节的文案逐字核对过。
- 页面标注「共建规划中」，演示标注「虚构材料演示」。
- 对比度：单元测试按 WCAG AA 核对了样式里用到的文字和控件配色（文字不低于 4.5:1，控件边界不低于 3:1）；验收脚本用 axe 按 WCAG 2.2 A/AA 规则扫描了多种状态，没有违规项。
- 系统开启「减少动态效果」时，平滑滚动、过渡和定位时的闪烁都会关闭。
- 正文字号手机 16px、桌面 17px，行高 1.7；内容宽度 1160px；日期对照表在窄屏变成卡片。

没有核对的部分：真机（iPhone、安卓）和 Safari、Firefox 上的实际表现没有测，以上结果都来自 Chrome 的桌面窗口和手机尺寸模拟。读屏软件只做了规则扫描，没有用 VoiceOver 实际走一遍。

## 截图

| | 桌面 1440px | 手机 390px |
|---|---|---|
| 首屏 | [desktop-1440-first-screen.png](docs/screenshots/desktop-1440-first-screen.png) | [mobile-390-first-screen.png](docs/screenshots/mobile-390-first-screen.png) |
| 整页 | [desktop-1440-full.png](docs/screenshots/desktop-1440-full.png) | [mobile-390-full.png](docs/screenshots/mobile-390-full.png) |
| 事项 A，加入验收单后 | [desktop-1440-demo-reviewed.png](docs/screenshots/desktop-1440-demo-reviewed.png) | [mobile-390-demo-reviewed.png](docs/screenshots/mobile-390-demo-reviewed.png) |
| 事项 B，日期待核对 | [desktop-1440-demo-date-conflict.png](docs/screenshots/desktop-1440-demo-date-conflict.png) | [mobile-390-demo-date-conflict.png](docs/screenshots/mobile-390-demo-date-conflict.png) |
| 导航展开 | | [mobile-390-menu.png](docs/screenshots/mobile-390-menu.png) |

![演示：事项 A 加入验收单后](docs/screenshots/desktop-1440-demo-reviewed.png)

## 仍需负责人提供的素材

| 素材 | 现在的处理 | 拿到后改哪里 |
|---|---|---|
| 正式 Logo（深青色折页符号，最好是 SVG 矢量稿） | 没有收到素材，页眉用「知序科技」文字标 | `public/brand/` 加文件，`src/config/site.ts` 的 `logo` |
| 浏览器标签图标 | 临时图标（深青底色上一个「知」字） | 替换 `public/favicon.svg` |
| 对外联系邮箱 | 未配置，合作区显示「准备试点需求」 | `src/config/site.ts` 的 `contactEmail` |
| 注册主体全称、ICP 备案号 | 未配置，页脚不显示 | `src/config/site.ts` 的 `legal` |
| 正式域名 | 现在用的是 Vercel 分配的 `zhixu-ten.vercel.app`。分享卡片的图片和网址要等正式域名，暂时没有加 | 在 Vercel 控制台添加域名，再在 `index.html` 补 `og:url`、`og:image` |
| 分享预览图（建议 1200×630） | 没有 | 放进 `public/`，在 `index.html` 补 `og:image` |
| 其他团队成员、照片 | 只写了 Jingbo Wen，头像位置用姓名首字母 | `src/content/copy.ts` 的 `team.members` |
| 合作机构、客户标志 | 没有放 | 确认可以公开后再加区块 |
| 试点周期、节时目标 | 页面上没有写任何数字，服务区整体标注为「拟议方案」 | 如果要写，写进 `src/content/copy.ts` 并保留「拟议」标注 |
| 是否让搜索引擎收录、是否关联 GitHub 自动发布 | 已部署到 Vercel，可被收录，未关联自动发布 | 见上文「部署」 |

## 内容边界

- 文案只用了开发计划里确认过的内容。没有虚构的成员、客户评价、新闻、融资数字或价格。
- 演示材料全部是内置的虚构数据，官网不接收也不处理任何真实案件材料。
- 需求摘要只在访客的浏览器里生成，不经网络提交；官网没有后端，也没有接入统计或第三方脚本。
