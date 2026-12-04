/**
 * 站点集中配置。
 *
 * 对外品牌名、品牌口号、Logo 路径、联系邮箱、项目状态、注册主体与备案号都只在这里改。
 * 页眉、首屏、页脚、合作区、浏览器标题和页面描述会跟着变化，不需要动组件。
 *
 * 这个文件同时被 vite.config.ts 读取（用来写入 <title> 和页面描述），
 * 所以这里只放纯数据，不要引用浏览器或 Vite 的运行时对象。
 */

export interface SiteConfig {
  /** 对外品牌名。 */
  brandName: string
  /** 品牌口号（英文），显示在首屏、团队区、页脚和浏览器标题。 */
  slogan: string
  /** 一句话定位（中文），用在页脚。 */
  tagline: string
  /** 浏览器标题。 */
  pageTitle: string
  /** 页面描述（搜索结果、分享卡片会用到）。 */
  pageDescription: string
  logo: {
    /**
     * Logo 图片路径，相对 public/ 目录，例如 'brand/logo.svg'。
     * 留空时页眉显示品牌名文字标。
     */
    src: string
    /**
     * 图片里是否已经带有品牌名文字。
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

const brandName = 'Damox'
const slogan = 'Intelligent in your hand'
const tagline = '行业专用小模型与本地工作台'

export const siteConfig: SiteConfig = {
  brandName,
  slogan,
  tagline,
  pageTitle: `${brandName}｜${slogan}`,
  pageDescription:
    'Damox 为各行各业的专业团队开发可在自有设备上运行的行业小模型与本地工作台：帮团队找到支持结论的材料，看清还缺哪一份依据，最后由人确认。项目处于共建规划阶段。',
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
