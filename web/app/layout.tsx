import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "./theme";
import "lenis/dist/lenis.css";
import "./styles.css";

export const metadata: Metadata = {
  title: "Xing · Payment console",
  description: "Review and settle screened agent payment requests on X Layer.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><ThemeProvider>{children}</ThemeProvider></body></html>;
}
