import Catalog from "@/components/catalog";
import { list } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Packs() {
  return <Catalog section="packs" rows={await list("packs")} />;
}
