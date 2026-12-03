import { splitFacts } from '../lib/typography.ts'

/** 渲染一段文字，其中的金额、日期、页码不在数字和单位之间断行。 */
export function Facts({ text }: { text: string }) {
  return (
    <>
      {splitFacts(text).map((run, index) =>
        run.nowrap ? (
          <span className="nowrap" key={index}>
            {run.text}
          </span>
        ) : (
          run.text
        ),
      )}
    </>
  )
}
