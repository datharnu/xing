import type { Locale } from "./locale";
import { chinese } from "./zh-CN";

export function translator(locale: Locale) {
  return (message: string, ...values: (string | number | bigint)[]) => {
    const text = locale === "zh-CN" && Object.hasOwn(chinese, message) ? chinese[message] : message;
    return text.replace(/\{(\d+)\}/g, (placeholder, index: string) => {
      const value = values[Number(index)];
      return value === undefined ? placeholder : String(value);
    });
  };
}
