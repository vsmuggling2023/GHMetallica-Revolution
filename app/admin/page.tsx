import { signedIn } from "@/lib/auth";
import { list } from "@/lib/db";
import { fields, Section } from "@/lib/catalog";
import Panel from "./panel";
export const metadata = { robots: { index: false } };
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  if (!(await signedIn())) return <Panel />;
  const { tab } = await searchParams;
  return (
    <Panel
      initial={
        tab && Object.hasOwn(fields, tab) ? (tab as Section) : "canciones"
      }
      data={{
        canciones: await list("canciones"),
        packs: await list("packs"),
        descargas: await list("descargas"),
      }}
    />
  );
}
