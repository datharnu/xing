import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteLayout from "../site-layout";

export const metadata: Metadata = {
  title: "Xing · Payment console",
  description: "Review and settle screened agent payment requests on X Layer.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteLayout locale="en">{children}</SiteLayout>;
}
