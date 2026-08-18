import { RoutePage, StoreShell } from "../components/battery-store";

export default async function CatchAllPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  return <StoreShell admin={slug[0] === "admin"}><RoutePage path={`/${slug.join("/")}`} /></StoreShell>;
}
