import { list } from "@/lib/db";
import Poster from "@/components/poster";
export default async function Home() {
  const [[app], songs, packs] = await Promise.all([
    list("descargas", 1),
    list("canciones", 5),
    list("packs", 5),
  ]);
  return <Poster app={app} songs={songs} packs={packs} />;
}
export const dynamic = "force-dynamic";
