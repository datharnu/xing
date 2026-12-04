import AppScreen from "../../app/screen";

export default function Page({ searchParams }: Pick<Parameters<typeof AppScreen>[0], "searchParams">) {
  return <AppScreen searchParams={searchParams} locale="zh-CN" />;
}
