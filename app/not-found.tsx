"use client";
import Link from "next/link";
import { useLanguage } from "@/components/language";
export default function Missing() {
  const { t } = useLanguage();
  return (
    <main className="wrap page">
      <h2>404</h2>
      <p>{t("Página no encontrada", "Page not found")}</p>
      <Link className="btn" href="/">
        {t("Volver al inicio", "Back home")}
      </Link>
    </main>
  );
}
