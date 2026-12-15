"use client";
import { useLanguage } from "@/components/language";

import { useState } from "react";
import { Download, Search } from "lucide-react";
import { Direct, Pick, Selection } from "./downloads";
import Image from "next/image";
import { Item } from "@/lib/catalog";
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export default function Catalog({
  section,
  rows,
}: {
  section: string;
  rows: Item[];
}) {
  const { t } = useLanguage();
  const [filter, set] = useState("");
  const songs = section === "canciones";
  const results = rows.filter((r) =>
    normalize(
      [r.artista, r.cancion, r.charter, r.nombre, r.lista_canciones].join(" "),
    ).includes(normalize(filter.trim())),
  );
  return (
    <main className="wrap page">
      <div className="heading">
        <h2>
          {songs ? t("Canciones", "Songs") : "Packs"}{" "}
          <span className="count">{results.length}</span>
        </h2>
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            aria-label={t("Buscar", "Search")}
            placeholder={
              songs
                ? t(
                    "Buscar canción, artista o charter",
                    "Search song, artist or charter",
                  )
                : t("Buscar pack o canción", "Search pack or song")
            }
            value={filter}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      </div>
      <Selection rows={results} />
      {songs ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th aria-label={t("Seleccionar", "Select")} />
                <th>{t("Canción", "Song")}</th>
                <th>{t("Artista", "Artist")}</th>
                <th>Charter</th>
                <th>
                  <span className="sr-only">{t("Descarga", "Download")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Pick row={r} />
                  </td>
                  <td>
                    <div className="flex items-center gap-4">
                      <Image
                        unoptimized
                        width={54}
                        height={54}
                        alt=""
                        src={r.imagen!}
                      />
                      <strong>{r.cancion}</strong>
                    </div>
                  </td>
                  <td>{r.artista}</td>
                  <td>{r.charter}</td>
                  <td>
                    <Direct className="mini" row={r}>
                      <Download size={18} /> {t("Descargar", "Download")}
                    </Direct>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="packs">
          {results.map((r) => (
            <article key={r.id}>
              <Image
                unoptimized
                src={r.imagen!}
                alt=""
                width={480}
                height={480}
              />
              <label className="pickPack">
                <Pick row={r} />
                <strong>{r.nombre}</strong>
              </label>
              <details>
                <summary>{t("Lista de canciones", "Track list")}</summary>
                <ol>
                  {r.lista_canciones
                    ?.split("\n")
                    .filter((line) => line.trim())
                    .map((track, i) => (
                      <li key={i}>{track}</li>
                    ))}
                </ol>
              </details>
              <Direct className="btn" row={r}>
                <Download size={18} />
                {t("Descargar pack", "Download pack")}
              </Direct>
            </article>
          ))}
        </div>
      )}
      {!results.length && (
        <div className="empty">
          {rows.length
            ? t(
                "Sin resultados. Prueba con otro nombre.",
                "No matches. Try another name.",
              )
            : songs
              ? t(
                  "Todavía no hay canciones disponibles.",
                  "No songs available yet.",
                )
              : t(
                  "Todavía no hay packs disponibles.",
                  "No packs available yet.",
                )}
        </div>
      )}
    </main>
  );
}
