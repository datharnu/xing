import type { ReactNode } from "react";
import type { Locale } from "../lib/locale";
import { LocaleProvider } from "./locale";
import { ThemeProvider } from "./theme";
import "lenis/dist/lenis.css";
import "./styles.css";

export default function SiteLayout({ children, locale }: { children: ReactNode; locale: Locale }) {
  return <html lang={locale}><body><LocaleProvider locale={locale}><ThemeProvider>{children}</ThemeProvider></LocaleProvider></body></html>;
}
