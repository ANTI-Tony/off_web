/**
 * 站点集中配置。
 *
 * 对外品牌名、Logo 路径、联系邮箱、项目状态、注册主体与备案号都只在这里改。
 * 页眉、页脚、合作区、浏览器标题和页面描述会跟着变化，不需要动组件。
 *
 * 这个文件同时被 vite.config.ts 读取（用来写入 <title> 和页面描述），
 * 所以这里只放纯数据，不要引用浏览器或 Vite 的运行时对象。
 */

export interface SiteConfig {
  /** 对外品牌名。目前使用项目名。 */
  brandName: string
  /** 品牌一句话定位，用在页脚和浏览器标题。 */
  tagline: string
  /** 浏览器标题。 */
  pageTitle: string
  /** 页面描述（搜索结果、分享卡片会用到）。 */
  pageDescription: string
  logo: {
    /**
     * Logo 图片路径，相对 public/ 目录，例如 'brand/logo.svg'。
     * 留空时页眉显示「知序科技」文字标。
     */
    src: string
    /**
     * 图片里是否已经带有「知序科技」四个字。
     * false：图片只是图形标志，右侧会再排一个文字标。
     * true：只显示图片。
     */
    includesWordmark: boolean
  }
  /**
   * 对外联系邮箱。
   * 留空：合作区显示「准备试点需求」，访客在本地生成并复制需求摘要。
   * 填入真实邮箱：合作区同时展示邮箱，并支持复制地址、打开邮件草稿。
   */
  contactEmail: string
  /** 项目状态，显示在首屏、产品区和页脚。 */
  projectStatus: string
  /** 产品演示的标注。 */
  demoLabel: string
  legal: {
    /** 注册主体全称。取得真实信息后填写，留空则页脚不显示。 */
    entityName: string
    /** ICP 备案号。取得真实信息后填写，留空则页脚不显示。 */
    icpNumber: string
  }
}

const brandName = '知序科技'
const tagline = '行业专用小模型与本地工作台'

export const siteConfig: SiteConfig = {
  brandName,
  tagline,
  pageTitle: `${brandName}｜${tagline}`,
  pageDescription:
    '知序科技面向专业团队开发可在客户设备上运行的行业小模型。首个拟共建项目是税务案件工作台，聚焦税务问询答复中的材料整理、证据核对和律师复核。',
  logo: {
    src: '',
    includesWordmark: false,
  },
  contactEmail: '',
  projectStatus: '共建规划中',
  demoLabel: '虚构材料演示',
  legal: {
    entityName: '',
    icpNumber: '',
  },
}
