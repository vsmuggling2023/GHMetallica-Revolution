import Catalog from "@/components/catalog";
import { list } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Songs() {
  return <Catalog section="canciones" rows={await list("canciones")} />;
}
