import { notFound } from "next/navigation";
export const metadata = { robots: { index: false } };
import Soon from "@/components/soon";
export default function Highways() {
  if (process.env.SHOW_HIGHWAYS !== "true") notFound();
  return (
    <main className="wrap page">
      <h2>Highways</h2>
      <Soon />
    </main>
  );
}
