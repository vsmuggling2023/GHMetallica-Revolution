import { Downloads } from "@/components/downloads";
import "./globals.css";
import Header from "@/components/header";
import { Languages, Footer } from "@/components/language";
import { cookies } from "next/headers";
export const metadata = { title: "GH Metallica Customs" };
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const en = (await cookies()).get("gh_lang")?.value === "en";
  return (
    <html lang={en ? "en" : "es"}>
      <body>
        <Languages initial={en}>
          <Downloads>
            <Header />
            {children}
            <Footer />
          </Downloads>
        </Languages>
      </body>
    </html>
  );
}
