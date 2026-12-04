"use client";

import NextLink from "next/link";
import { createContext, useContext, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { localizedPath, type Locale } from "../lib/locale";
import { translator } from "../lib/translations";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const locale = useContext(LocaleContext);
  return { locale, t: translator(locale), path: (href: string) => localizedPath(href, locale) };
}

export function LocalLink({ href, ...props }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const { path } = useLocale();
  return <NextLink href={path(href)} {...props} />;
}

export function LanguageSwitch({ pathname }: { pathname: string }) {
  const { locale } = useLocale();
  const target = locale === "en" ? "zh-CN" : "en";
  const label = target === "en" ? "English" : "简体中文";

  function switchLanguage(event: MouseEvent<HTMLAnchorElement>) {
    const { pathname, search, hash } = window.location;
    event.currentTarget.href = localizedPath(pathname + search + hash, target);
  }

  return <a className="language-switch" href={localizedPath(pathname, target)} lang={target}
    hrefLang={target} onClick={switchLanguage} onAuxClick={switchLanguage}>{label}</a>;
}
