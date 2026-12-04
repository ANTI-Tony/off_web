/**
 * 试点需求摘要：在访客的浏览器里拼成一段文字，不发往任何服务器。
 */

export interface PilotRequest {
  /** 所在行业。还没选时是空字符串。 */
  industry: string
  environments: string[]
  goal: string
}

export interface SummaryLabels {
  heading: string
  industry: string
  environments: string
  goal: string
  emptyIndustry: string
  emptyEnvironments: string
  emptyGoal: string
  footer: string
}

/** 把多行输入压成一句话。 */
export function normalizeGoal(goal: string): string {
  return goal.replace(/\s+/g, ' ').trim()
}

export function buildSummary(request: PilotRequest, labels: SummaryLabels): string {
  const goal = normalizeGoal(request.goal)
  const environments = request.environments.length
    ? request.environments.join('、')
    : labels.emptyEnvironments
  return [
    labels.heading,
    `${labels.industry}：${request.industry || labels.emptyIndustry}`,
    `${labels.environments}：${environments}`,
    `${labels.goal}：${goal || labels.emptyGoal}`,
    labels.footer,
  ].join('\n')
}

/**
 * 生成 mailto 链接。浏览器只是打开访客自己的邮件客户端并填好草稿，
 * 发不发由访客决定。
 */
export function buildMailto(email: string, subject: string, body: string): string {
  const crlfBody = body.replace(/\r?\n/g, '\r\n')
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(crlfBody)}`
}
