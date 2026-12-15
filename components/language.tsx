"use client";
import Link from "next/link";
import { createContext, useContext, useState } from "react";
const Language = createContext({
  english: false,
  change: (_: boolean) => {
    void _;
  },
});
export function Languages({
  initial,
  children,
}: {
  initial: boolean;
  children: React.ReactNode;
}) {
  const [english, set] = useState(initial);
  function change(en: boolean) {
    const lang = en ? "en" : "es";
    document.cookie =
      "gh_lang=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax";
    document.documentElement.lang = lang;
    set(en);
  }
  return (
    <Language.Provider value={{ english, change }}>
      {children}
    </Language.Provider>
  );
}
export function useLanguage() {
  const { english, change } = useContext(Language);
  return {
    english,
    change,
    t: (es: string, en: string) => (english ? en : es),
  };
}
export function Footer() {
  const { t } = useLanguage();
  return (
    <footer>
      <div className="wrap">
        <span>
          GH Metallica Customs &nbsp; / &nbsp;{" "}
          {t("Proyecto de la comunidad", "Community project")}
        </span>
        <Link href="/admin">{t("Administración", "Admin")}</Link>
      </div>
    </footer>
  );
}
