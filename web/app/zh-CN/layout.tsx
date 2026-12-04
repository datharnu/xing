import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteLayout from "../site-layout";

export const metadata: Metadata = {
  title: "Xing · 支付管理",
  description: "在 X Layer 上审核 AI 智能体的支付请求，并对符合规则的请求进行结算。",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteLayout locale="zh-CN">{children}</SiteLayout>;
}
