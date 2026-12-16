"use client";
import { useState, useRef, useMemo, useEffect, useEffectEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowUp, Search, Skull, Download } from "lucide-react";
import { useLanguage } from "@/components/language";
import { useManager, Pick, Direct } from "@/components/downloads";
import type { Item } from "@/lib/catalog";
import styles from "./setlist.module.css";

const sample: Item[] = [
  ["A Rite of Passage (Live in Santiago)", "Dream Theater, 2026"],
  ["Ace of Spades", "Motörhead, 2008"],
  ["Albatross", "Corrosion of Conformity, 1994"],
  ["All Nightmare Long", "Metallica, 2008"],
  ["Am I Evil?", "Diamond Head, 1982"],
  ["Armed and Ready", "Michael Schenker Group, 1980"],
  ["Battery", "Metallica, 1986"],
].map(([cancion, artista], i) => ({ id: i + 1, cancion, artista }));
const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export default function Setlist({
  rows,
  preview,
}: {
  rows: Item[];
  preview: boolean;
}) {
  const { t, english } = useLanguage();
  const { items, busy, toggle, start, show } = useManager();
  const [filter, search] = useState("");
  const [artist, sort] = useState(false);
  const [active, focus] = useState<number>();
  const viewport = useRef<HTMLDivElement>(null);
  const sounds = useRef<Record<"up" | "down", HTMLAudioElement> | null>(null);
  useEffect(() => {
    const pair = {
      up: new Audio("/sound/up.ogg"),
      down: new Audio("/sound/down.ogg"),
    };
    sounds.current = pair;
    return () => {
      pair.up.pause();
      pair.down.pause();
      sounds.current = null;
    };
  }, []);
  const results = useMemo(() => {
    const query = fold(filter.trim());
    const compare = new Intl.Collator(english ? "en" : "es", {
      sensitivity: "base",
      numeric: true,
    }).compare;
    return (preview ? sample : rows)
      .filter((r) =>
        fold([r.cancion, r.artista, r.charter].join(" ")).includes(query),
      )
      .sort(
        (a, b) =>
          (artist ? compare(a.artista!, b.artista!) : 0) ||
          compare(a.cancion!, b.cancion!),
      );
  }, [filter, artist, rows, preview, english]);
  const index = Math.max(
    0,
    results.findIndex((r) => r.id === active),
  );
  const current = results[index];
  const selected = new Set(items.map((i) => i.key));
  const marked = (row: Item) => selected.has("canciones-" + row.id);
  const all = !!results.length && results.every(marked);
  const move = (next: number, keyboard = false, direction = next - index) => {
    const row = results[next];
    if (!row) return;
    if (next !== index && sounds.current) {
      const audio = sounds.current[direction < 0 ? "up" : "down"];
      sounds.current.up.pause();
      sounds.current.down.pause();
      audio.currentTime = 0;
      void audio.play().catch(() => {
        /* Keep navigation available if playback is blocked. */
      });
    }
    focus(row.id);
    requestAnimationFrame(() => {
      const target =
        viewport.current?.querySelectorAll<HTMLButtonElement>(
          "button[data-track]",
        )[next];
      if (keyboard) target?.focus({ preventScroll: true });
      target?.closest("tr")?.scrollIntoView({ block: "nearest" });
    });
  };
  const navigate = useEffectEvent((event: KeyboardEvent) => {
    if (
      !current ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      document.querySelector("dialog[open]")
    )
      return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (
      event.target instanceof HTMLElement &&
      event.target.closest(
        "textarea,select,[contenteditable=true],input:not([type=range]):not([type=checkbox])",
      )
    )
      return;
    event.preventDefault();
    const direction = event.key === "ArrowUp" ? -1 : 1;
    move(
      (index + direction + results.length) % results.length,
      true,
      direction,
    );
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => navigate(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <main className={styles.stage}>
      <div className={styles.paper}>
        <h1>{t("Repertorio", "Setlist")}</h1>
        <div className={styles.stripe}>
          {preview
            ? t("Ejemplo · Guitar Hero", "Sample · Guitar Hero")
            : "Guitar Hero"}
        </div>
        <div className={styles.tools}>
          <label>
            <Search size={17} />
            <input
              type="search"
              aria-label={t("Buscar canciones", "Search songs")}
              placeholder={t(
                "Canción, artista o charter",
                "Song, artist or charter",
              )}
              value={filter}
              onKeyDown={(e) => {
                if (current && (e.key === "Enter" || e.key === "ArrowDown")) {
                  e.preventDefault();
                  move(index, true);
                }
              }}
              onChange={(e) => {
                search(e.target.value);
                focus(undefined);
                viewport.current?.scrollTo(0, 0);
              }}
            />
          </label>
          {!preview && !!rows.length && (
            <button
              disabled={busy || !results.length}
              onClick={() => toggle(results, !all)}
            >
              {all
                ? t("Desmarcar todas", "Deselect all")
                : t("Marcar todas", "Select all")}
            </button>
          )}
          <span className={styles.keys}>↑ ↓ {t("Navegar", "Navigate")}</span>
          <output>
            {current ? index + 1 : 0} / {results.length}
          </output>
        </div>
        <div
          className={styles.list}
          ref={viewport}
          onKeyDown={(e) => {
            if (!current) return;
            const target = e.target as HTMLElement;
            const position = target.closest("tr")?.rowIndex ?? index;

            if (
              e.key === " " &&
              target.hasAttribute("data-track") &&
              !e.repeat &&
              !preview &&
              !busy
            ) {
              e.preventDefault();
              toggle([results[position]], !marked(results[position]));
            }
          }}
        >
          {current ? (
            <table aria-label={t("Canciones", "Songs")}>
              <tbody>
                {results.map((r, i) => (
                  <tr
                    key={r.id}
                    className={i === index ? styles.active : undefined}
                  >
                    <td>
                      <div className={styles.row}>
                        {!preview && <Pick row={r} />}
                        <button
                          data-track
                          tabIndex={i === index ? 0 : -1}
                          aria-expanded={i === index}
                          className={styles.track}
                          onClick={() => move(i)}
                        >
                          {r.cancion}: <span>{r.artista}</span>
                        </button>
                        {i === index &&
                          (preview ? (
                            <div className={styles.skulls} aria-hidden="true">
                              {[0, 1, 2, 3, 4].map((n) => (
                                <Skull key={n} />
                              ))}
                            </div>
                          ) : (
                            <div className={styles.meta}>
                              <Skull aria-hidden size={26} />
                              {r.imagen && (
                                <Image
                                  src={r.imagen}
                                  width={48}
                                  height={48}
                                  unoptimized
                                  alt=""
                                />
                              )}
                              <span>Charter · {r.charter}</span>
                              <Direct row={r} className={styles.get}>
                                <Download size={16} />
                                {t("Descargar", "Download")}
                              </Direct>
                            </div>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={styles.empty}>
              <Skull size={58} strokeWidth={1.6} />
              <p>
                {rows.length || preview
                  ? t("Sin resultados", "No results")
                  : t("Aún no hay canciones", "No songs yet")}
              </p>
              {rows.length || preview ? (
                <button onClick={() => search("")}>
                  {t("Limpiar búsqueda", "Clear search")}
                </button>
              ) : (
                <Link href="/canciones?demo=1">
                  {t("Ver repertorio de ejemplo", "Preview sample setlist")}
                </Link>
              )}
            </div>
          )}
        </div>
        {results.length > 1 && (
          <div className={styles.rail}>
            <button
              aria-label={t("Anterior", "Previous")}

              onClick={() =>
                move((index - 1 + results.length) % results.length, false, -1)
              }
            >
              <ArrowUp />
            </button>
            <input
              aria-label={t("Posición", "Position")}
              type="range"
              min={0}
              max={results.length - 1}
              value={index}
              onChange={(e) => move(Number(e.target.value))}
            />
            <button
              aria-label={t("Siguiente", "Next")}

              onClick={() => move((index + 1) % results.length, false, 1)}
            >
              <ArrowDown />
            </button>
          </div>
        )}
      </div>
      <div className={styles.controls}>
        {preview ? (
          <Link href="/canciones">
            {t("Salir del ejemplo", "Exit preview")}
          </Link>
        ) : (
          <button
            disabled={!current || busy}
            onClick={() => toggle([current], !marked(current))}
          >
            {current && marked(current)
              ? t("Quitar canción", "Remove song")
              : t("Añadir canción", "Add song")}
          </button>
        )}
        <Link href="/">{t("Atrás", "Back")}</Link>
        <button
          aria-pressed={artist}
          onClick={() => {
            sort(!artist);
            focus(undefined);
            viewport.current?.scrollTo(0, 0);
          }}
        >
          {artist
            ? t("Ordenar por canción", "Sort by song")
            : t("Ordenar por artista", "Sort by artist")}
        </button>
        <button onClick={() => (items.length && !busy ? start() : show())}>
          {t("Descargas", "Downloads")} ({items.length})
        </button>
      </div>
    </main>
  );
}
