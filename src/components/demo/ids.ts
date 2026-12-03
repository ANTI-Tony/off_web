import type { DocId } from '../../content/demo.ts'

/** 草稿栏在页面里的 id，「返回草稿」用它找到草稿。 */
export const DRAFT_DOM_ID = 'demo-draft'

/** 材料卡在页面里的 id，引用定位时用它找到对应的卡片。 */
export function materialDomId(docId: DocId): string {
  return `demo-material-${docId}`
}
