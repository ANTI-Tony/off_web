# Damox 官网

Damox（口号 *Intelligent in your hand*）的中文官网：行业专用小模型与本地工作台，面向各行各业。站点是首页加五个分页，纯静态，没有后端，不需要账号，也不向本站以外发任何请求。

线上地址：<https://www.damoxai.com>（部署在 Vercel）。

| 桌面 1440px | 手机 390px |
|---|---|
| ![桌面首屏](docs/screenshots/desktop-1440-first-screen.png) | <img src="docs/screenshots/mobile-390-first-screen.png" alt="手机首屏" width="300"> |

首页往下滚动时画面的四个阶段：

| 悬着的剑 | 散开 | 聚成小模型 | 连成网络 |
|---|---|---|---|
| ![剑垂下来](docs/screenshots/desktop-1440-story-1-sword.png) | ![剑散开](docs/screenshots/desktop-1440-story-2-dissolve.png) | ![聚成小模型](docs/screenshots/desktop-1440-story-3-models.png) | ![连成网络](docs/screenshots/desktop-1440-story-4-network.png) |

## 页面

| 页面 | 地址 | 内容 |
|---|---|---|
| 首页 | `/` | 一把用细线悬着的剑（名字的由来：达摩克利斯之剑）和三段叙事：往下滚动，剑散开、聚成一组小模型、再连成网络 |
| 适用场景 | `/scenarios` | 按行业举例，说明哪些工作适合共建 |
| 共建服务 | `/services` | 三项服务及各自的交付物，标注为拟议方案 |
| 技术与研究 | `/research` | 三个长期研究方向 |
| 关于我们 | `/about` | 公司的一段自述 |
| 洽谈试点 | `/contact` | 访客在本地生成一份试点需求摘要 |

模型社区（<https://damox.dev/explore>）是另一个站点。页眉、页脚、首屏次按钮和技术与研究页底部各有一个入口，都在新标签页打开；地址在 `src/config/site.ts` 的 `communityUrl`，文字在 `src/content/copy.ts` 的 `community`。

每个页面只显示自己的内容，不会从首页一路滚到底。换页不重新加载整页，浏览器的前进、后退照常可用，每个地址都可以直接打开或收藏。分页之前发出去的旧链接（带 `#contact` 这类锚点）会转到对应的页面。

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

也可以分开跑：`npm run lint`、`npm test`、`npm run verify`。`verify` 会先构建，再用本机的 Google Chrome 打开生产构建逐页核对，并重拍 `docs/screenshots/` 下的截图，所以需要电脑上装有 Chrome。整套跑完大约 4 分钟。想看每一项量到的数值（离门槛还有多远），在命令前加 `VERIFY_VERBOSE=1`。

核对首屏的三维画面需要显卡。脚本会让无头 Chrome 用上显卡；在拿不到硬件 WebGL 的机器上（比如没有显卡的服务器），这一部分会跳过并在输出里写明，其余照常核对。

`dist/` 是纯静态文件。站点有几个页面地址（`/about` 这类），资源从域名根目录取，所以要放在域名根目录下，并且让托管把这几个地址都指到 `index.html`（Vercel 上的写法见 `vercel.json`）。

## 部署

站点部署在 Vercel，项目名 `damox`，线上地址 <https://www.damoxai.com>。不带 `www` 的 `damoxai.com`，以及之前用过的 `damox.vercel.app`、`zhixu-ten.vercel.app` 都会跳转到这个地址。构建方式、五个分页的地址、静态文件缓存和几个安全响应头写在 `vercel.json` 里。

Vercel 项目与这个仓库关联，**推送到 `main` 就会自动发布到线上**，一般一两分钟内生效。发布进度可以在 Vercel 控制台的 Deployments 里看，或者在仓库目录运行 `npx vercel ls`。

两点注意：

- **仓库要保持公开。** 这个项目用的是 Vercel 免费版：仓库是私有的时候，Vercel 要求每次提交的作者都能对应到账号本人的 GitHub 账号，对不上就会把发布拦下（部署列表里显示 Blocked）。公开仓库没有这条限制。如果以后要改回私有，先让提交用的邮箱出现在 GitHub 账号的 Settings → Emails 里，见 <https://vercel.com/docs/deployments/troubleshoot-project-collaboration>。
- **不要用命令行直接发布。** `npx vercel deploy --prod` 在这个项目上同样会被提交作者核对拦下，统一走推送发布。

推送前先在本地确认没问题：

```bash
npm run check
```

发布后可以对线上站点再核对一遍：

```bash
node scripts/verify.mjs --url https://www.damoxai.com/
```

其他说明：

- 线上地址任何人都能打开，也可以被搜索引擎收录。如果正式发布前不想被收录，在 `vercel.json` 的全站响应头里加一条 `X-Robots-Tag: noindex`。
- 每次发布还会生成一个带随机串的单次部署地址，那个地址需要登录 Vercel 才能看，对外请只用上面的线上地址。
- 有了正式域名后，在 Vercel 控制台的 Domains 里添加，再按下文素材清单补上分享卡片的网址和图片。

## 改内容时去哪里

品牌配置和展示文案都与组件分开，改内容不需要动组件。

| 要改什么 | 文件 |
|---|---|
| 品牌名、口号、Logo 路径、联系邮箱、项目状态、注册主体与备案号、首页的浏览器标题和页面描述 | `src/config/site.ts` |
| 导航、首屏和它下面三段、适用场景、服务、研究、关于我们、洽谈试点、页脚的文案，以及各页在浏览器标签上的名字 | `src/content/copy.ts` |
| 有哪些页面、各自的地址 | `src/lib/routes.ts`（加页面时还要改 `src/App.tsx` 和 `vercel.json` 里的地址列表） |
| 颜色、字体、圆角、页眉高度 | `src/styles/tokens.css` |
| 首页的三维画面 | `src/three/`，见下文「首页的三维画面」 |

其余目录：

- `src/components/` 各个页面和页眉、页脚；`Story.tsx` 是首页，`PageLink.tsx` 是站内链接
- `src/three/` 首页的三维画面：`swordGeometry.ts` 生成剑和小模型的点，`SwordScene.ts` 负责画
- `src/hooks/` 媒体查询、入场动效
- `src/lib/` 换页、摘要生成、复制、中文排版等小工具
- `src/assets/fonts/` 英文字体；许可文件在 `public/licenses/`
- `scripts/verify.mjs` 验收脚本。期望的文案在脚本里单独写了一份，改文案时两边都要改
- `docs/screenshots/` 桌面和手机截图

### 首页的三维画面

首屏是一把用细线悬着的剑，对应品牌名的由来。连同下面三段，一共四屏：

| 滚到 | 画面 | 文字 |
|---|---|---|
| 首屏 | 悬着的剑，缓慢转动 | 标题、口号、两个按钮 |
| 第 1 段 | 剑垂得更长 | 名字的由来 |
| 第 2 段 | 剑从剑尖开始散开，重新聚成六个小模型 | 行业小模型 |
| 第 3 段 | 小模型之间连上线，有亮点沿线移动 | 本地协作 |

实现上的几个要点：

- 画面用 three.js 画，全部是粒子（电脑上约三万个点），形状由代码生成，没有模型文件和贴图。
- 画面固定在视口里，文字照常随页面滚动，不劫持滚动；演到哪一步由各段文字的位置算出来。键盘和读屏软件读到的顺序与看到的一致，画面带一句文字说明。
- three.js 单独打包成一个文件（约 543 kB，压缩后约 136 kB），页面打开之后才去取，首屏文字不等它。
- 手机和核心数少的设备少画一些点；画面滚出屏幕、或标签页切到后台时停止重绘。
- 悬线往上渐渐淡出，不会从页眉的导航文字中间穿过。

下面几种情况不做滚动动画，画面只留在首屏，后三段收成普通段落：

| 情况 | 首屏显示 |
|---|---|
| 系统开启了「减少动态效果」 | 三维画面的静止一帧 |
| 浏览器拿不到硬件 WebGL2，或三维场景的脚本没有加载成功 | 一张线稿（`src/components/SwordFallback.tsx`） |
| 视口很矮（高度不到 530px，比如横着拿的手机） | 三维画面照常转动，但不随滚动变化 |

想调整画面：

| 要改什么 | 位置 |
|---|---|
| 四屏的文案 | `src/content/copy.ts` 的 `hero` 和 `story` |
| 剑的形状、点的数量、小模型的排布和连线 | `src/three/swordGeometry.ts` |
| 亮度、大小、转动幅度、散开重聚的节奏 | `src/three/SwordScene.ts` |
| 剑和小模型在画面里占的位置 | `src/components/Story.tsx` 的 `measureLayout` |

其他动效和字体：

- 各区块滚进视口时淡入（`src/hooks/useReveal.ts`），换页后重新来一遍。脚本没有运行、打印、或开启「减少动态效果」时，内容直接显示。
- 用鼠标时有一个自定义光标（一个圆点加一个圆环）。触屏、输入框里、开启「减少动态效果」时不启用。不想要的话，从 `src/App.tsx` 里去掉 `<Cursor />` 这一行。
- 品牌名、口号、编号这些英文和数字用 Sora 字体。字体文件随站点自带（只含拉丁字符，约 34 kB），不向第三方字体服务发请求；中文用系统字体。Sora 按 SIL Open Font License 1.1 授权，许可文件在 `public/licenses/OFL-Sora.txt`，随站点一起发布。

### 口号和关于我们

- 口号在 `src/config/site.ts` 的 `slogan`，显示在首屏、页脚和首页的浏览器标题里。要改只改这一处，再同步 `scripts/verify.mjs` 里的 `SPEC.slogan` 和 `SPEC.title`、`src/content/copy.test.ts` 里的断言。
- 关于我们的文字在 `src/content/copy.ts` 的 `about`：三段话和一句落款，是公司给的原文，页面上逐字使用。要加重显示某一句，把它单独拆成一个片段并标上 `strong`。

### 换上正式 Logo

目前没有 Damox 的 Logo 素材，页眉用的是「Damox」文字标，浏览器标签上的图标也是临时的（黑底上的白色字母 D）。拿到素材后：

1. 把文件放进 `public/brand/`，例如 `public/brand/logo.svg`。
2. 在 `src/config/site.ts` 里把 `logo.src` 改成 `'brand/logo.svg'`。
3. 如果图片里已经带有品牌名，把 `logo.includesWordmark` 改成 `true`，页眉就只显示图片；否则图片右侧会保留文字标。
4. 用正式图标替换 `public/favicon.svg`。

### 填入联系邮箱

`src/config/site.ts` 里的 `contactEmail` 现在是空的，洽谈试点页显示的是「准备试点需求」：访客选所在行业、部署环境，写一句目标，点「复制需求摘要」在本地生成文本。行业默认不选，没选时摘要里写「尚未选择」。

填入真实邮箱后，这一页会多出邮箱地址、「复制邮箱」和「打开邮件草稿」。邮件草稿带着收件人、主题和摘要在访客自己的邮件软件里打开，由访客确认发送，官网本身不发送任何内容。

### 注册主体和备案号

取得真实信息后填进 `src/config/site.ts` 的 `legal.entityName` 和 `legal.icpNumber`，页脚会自动显示，备案号链接到工信部备案查询。留空则不显示。

## 验收记录

2026-12-06 改为分页后对生产构建的自检结果。环境：macOS，Node 20.19.5，Chrome 158.0.8127.108（无头模式，启用显卡）。

验收脚本共做 245 项核对，全部通过；另有 85 项单元测试，全部通过。重新核对请运行 `npm run check`。

构建产物：页面 2.48 kB，样式 21.90 kB（gzip 5.39 kB），页面一打开就下载的脚本 252.92 kB（gzip 80.76 kB），英文字体 33.65 kB；三维场景单独一个文件 543.16 kB（gzip 136.44 kB），打开首页后才取。

在 1440px 和 390px 两种宽度下核对的内容：

| 项目 | 结果 | 怎么核对的 |
|---|---|---|
| 分页 | 通过 | 逐个直接打开六个地址：浏览器标题、一级标题与预期一致，页面上只有这一页的内容，导航标出当前页。首页只有首屏和三段叙事。 |
| 导航与换页 | 通过 | 逐个点击页眉导航、「洽谈试点」、首屏两个按钮、页脚导航和品牌标志：换到对应页面，从顶端看起，不重新加载整页。浏览器的后退、前进可用。旧链接里的 `#contact`、`#team`、`#services` 转到对应页面。手机上菜单默认收起，点导航项后自动收起，按 Esc 或点菜单以外的地方也会收起。 |
| 文案 | 通过 | 首屏和三段叙事、六类适用场景、三项服务及交付物、三项研究内容、关于我们的三段话和落款、页脚，都与验收脚本里单独写的一份预期文案逐字核对。六个页面和构建产物里都没有旧品牌名，也没有已经撤掉的产品演示的字样。 |
| 洽谈试点 | 通过 | 选行业、勾部署环境、填目标后摘要即时生成；复制后剪贴板内容与摘要一致；复制权限受限时改为提示手动复制并自动全选。另用第二套配置核对了填入邮箱、Logo、主体信息之后的样子。 |
| 版式 | 通过 | 六个页面逐页检查：没有横向溢出，带文字的元素没有超出视口或被容器裁掉；手机上可点的元素不小于 24×24px；桌面内容宽度 1160px。 |
| 键盘 | 通过 | 只用 Tab、回车、空格和方向键完成：跳到主要内容、从首屏按钮和导航换页（换页后焦点交给新页面的正文）、填写并复制需求摘要；手机宽度下再加上展开菜单并换页。经过的控件都有清晰的焦点线。 |
| 无障碍 | 通过 | 用 axe 按 WCAG 2.2 A/AA 规则逐页扫描，手机上另扫了导航展开的状态，没有违规项。有两处的对比度 axe 判断不了，留作人工判断：压在三维画面上的文字（首屏文字和透明页眉里的导航），以及页脚渐变底上的文字。 |
| 首页的画面 | 通过 | 把文字藏起来只看画面，量亮的像素：首屏是一把居中的剑，停在文字上方，悬线不碰导航文字；逐段滚动，剑垂长、散成六团分开的小模型、之间画出连线；往回滚重新聚成剑。 |
| 换页与画面 | 通过 | 离开首页后画布撤掉、停止重绘（数重绘次数确认），页眉加上半透明的底；回到首页画面重新出现。 |
| 降级 | 通过 | 模拟浏览器拿不到 WebGL、三维场景的脚本加载失败：首屏换成线稿，文字直接可见，按钮照常可以换页。844×390 和 1280×500 的矮视口：不做滚动动画，剑和文字互不遮挡。 |
| 「减少动态效果」 | 通过 | 首屏是静止的一帧，没有入场动效和自定义光标，过渡关闭；页面开着时切换这个设置，画面当场停下、再恢复。 |
| 入场动效与光标 | 通过 | 换页后屏幕下方的区块先隐藏，滚到之后全部显示。鼠标动之前保留系统光标，动了之后换成自定义光标，移到按钮上放大，移进输入框收起；触屏上不启用。 |
| 页面不向外发请求 | 通过 | 整个核对过程中记录页面发出的请求，没有一条发往本站以外；字体随站点自带，许可文件一并发布。 |

以上结果都来自这台 Mac 上的 Chrome，手机是尺寸模拟。

没有核对的部分：

- 分页之后没有在 Safari、Firefox 上重新走查。上一版（单页）在 macOS 的 Safari 内核、Firefox 142 和 Playwright 自带的 WebKit 26 上走查过，三维画面正常。
- 真机（iPhone、安卓）没有测，iOS 上的 Safari 也没有测。三维画面在低端显卡和旧手机上是否流畅，需要拿实际设备看。
- 帧率没有量。只确认了画面在屏幕上时持续重绘、离开首页后停止。
- 读屏软件只做了规则扫描，没有用 VoiceOver 实际走一遍。

## 截图

运行 `npm run verify` 会重拍这些截图。

| 画面 | 桌面 1440px | 手机 390px |
|---|---|---|
| 首屏 | [desktop-1440-first-screen.png](docs/screenshots/desktop-1440-first-screen.png) | [mobile-390-first-screen.png](docs/screenshots/mobile-390-first-screen.png) |
| 首页整页 | [desktop-1440-home.png](docs/screenshots/desktop-1440-home.png) | [mobile-390-home.png](docs/screenshots/mobile-390-home.png) |
| 导航展开 | | [mobile-390-menu.png](docs/screenshots/mobile-390-menu.png) |
| 适用场景 | [desktop-1440-scenarios.png](docs/screenshots/desktop-1440-scenarios.png) | [mobile-390-scenarios.png](docs/screenshots/mobile-390-scenarios.png) |
| 共建服务 | [desktop-1440-services.png](docs/screenshots/desktop-1440-services.png) | [mobile-390-services.png](docs/screenshots/mobile-390-services.png) |
| 技术与研究 | [desktop-1440-research.png](docs/screenshots/desktop-1440-research.png) | [mobile-390-research.png](docs/screenshots/mobile-390-research.png) |
| 关于我们 | [desktop-1440-about.png](docs/screenshots/desktop-1440-about.png) | [mobile-390-about.png](docs/screenshots/mobile-390-about.png) |
| 洽谈试点 | [desktop-1440-contact.png](docs/screenshots/desktop-1440-contact.png) | [mobile-390-contact.png](docs/screenshots/mobile-390-contact.png) |
| 叙事四个画面 | `desktop-1440-story-1-sword.png` 等四张 | `mobile-390-story-1-sword.png` 等四张 |

「首屏」和各页整页是系统开启「减少动态效果」时的样子（首屏是静止的一帧，后三段收成普通段落），这样每次重拍结果一致。四张叙事画面是有动画时的样子，用停住的模拟时钟拍。

![关于我们](docs/screenshots/desktop-1440-about.png)

## 待补充的内容

| 内容 | 现在的处理 | 拿到后改哪里 |
|---|---|---|
| 适用场景里的行业和例子 | 六类行业是按工作特点举的例子，页面上写明不代表已有客户 | `src/content/copy.ts` 的 `scenarios.items`；洽谈试点表单的行业选项在 `contact.form.industry.options` |
| Damox 的正式 Logo（最好是 SVG 矢量稿） | 没有素材，页眉用「Damox」文字标 | `public/brand/` 加文件，`src/config/site.ts` 的 `logo` |
| 浏览器标签图标 | 临时图标（黑底上的白色字母 D） | 替换 `public/favicon.svg` |
| 对外联系邮箱 | 未配置，洽谈试点页显示「准备试点需求」 | `src/config/site.ts` 的 `contactEmail` |
| 注册主体全称、ICP 备案号 | 未配置，页脚不显示 | `src/config/site.ts` 的 `legal` |
| 分享预览图（建议 1200×630） | 没有，分享卡片暂时不带图片 | 放进 `public/`，在 `index.html` 补 `og:image`（要写完整网址） |
| 团队成员、照片 | 没有放 | 以后要加，在 `src/components/About.tsx` 和 `src/content/copy.ts` 的 `about` 里补 |
| 合作机构、客户标志 | 没有放 | 确认可以公开后再加 |
| 试点周期、节时目标 | 页面上没有写任何数字，共建服务整体标注为「拟议方案」 | 如果要写，写进 `src/content/copy.ts` 并保留「拟议」标注 |
| 是否让搜索引擎收录 | 已部署到 Vercel，可被收录 | 见上文「部署」 |

## 内容边界

- 文案只写确认过的内容。没有虚构的成员、客户评价、新闻、融资数字或价格。
- 「适用场景」是举例，说明哪些工作适合共建，页面上写明不代表已有客户或已上线的产品。
- 官网不接收也不处理任何业务材料。需求摘要只在访客的浏览器里生成，不经网络提交；没有后端，也没有接入统计或第三方脚本，字体也是自带的。
- 首页那三段讲的是名字的由来和要做的事。其中「本地协作」是规划，页面上保留了「规划」二字。
