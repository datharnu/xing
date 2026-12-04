export type Locale = "en" | "zh-CN";

const chinesePrefix = "/zh-CN";

export function localizedPath(href: string, locale: Locale) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const path = href.replace(/^\/zh-CN(?=\/|[?#]|$)/, "") || "/";
  const absolute = path.startsWith("/") ? path : `/${path}`;
  if (locale === "en") return absolute;
  return chinesePrefix + (absolute === "/" || /^\/[?#]/.test(absolute) ? absolute.slice(1) : absolute);
}
