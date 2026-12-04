import Home from "../home";

export default function Page({ searchParams }: Pick<Parameters<typeof Home>[0], "searchParams">) {
  return <Home searchParams={searchParams} locale="zh-CN" />;
}
