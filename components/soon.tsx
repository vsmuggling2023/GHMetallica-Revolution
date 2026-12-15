"use client";
import { useLanguage } from "./language";
export default function Soon() {
  return <p>{useLanguage().t("Próximamente", "Coming soon")}</p>;
}
