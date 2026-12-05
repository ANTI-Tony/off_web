/** 拼出 public/ 目录下资源的地址，兼容站点部署在子路径的情况。 */
export function publicUrl(path: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}
