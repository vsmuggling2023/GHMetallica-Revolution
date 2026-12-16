import Setlist from "./setlist";
import { list } from "@/lib/db";
export const dynamic = "force-dynamic";

export default async function Songs() {
  return <Setlist rows={await list("canciones")} />;
}
