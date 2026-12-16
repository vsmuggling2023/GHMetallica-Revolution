import Setlist from "./setlist";
import { list } from "@/lib/db";
export const dynamic = "force-dynamic";

export default async function Songs({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const rows = await list("canciones");
  return (
    <Setlist
      rows={rows}
      preview={!rows.length && (await searchParams).demo === "1"}
    />
  );
}
