"use client";
import { useState, useRef, useMemo, useEffect, useEffectEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowUp, Search, Download } from "lucide-react";
import { useLanguage } from "@/components/language";
import { useManager, Pick, Direct } from "@/components/downloads";
import type { Item } from "@/lib/catalog";
import SongPreview from "./song-preview";
import styles from "./setlist.module.css";

const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export default function Setlist({ rows }: { rows: Item[] }) {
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
    return rows
      .filter((r) =>
        fold([r.cancion, r.artista, r.charter].join(" ")).includes(query),
      )
      .sort(
        (a, b) =>
          (artist ? compare(a.artista!, b.artista!) : 0) ||
          compare(a.cancion!, b.cancion!),
      );
  }, [filter, artist, rows, english]);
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
          {t("Descarga de canciones", "Song downloads")}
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
          {!!rows.length && (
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
                        <Pick row={r} />
                        <button
                          data-track
                          tabIndex={i === index ? 0 : -1}
                          aria-expanded={i === index}
                          className={styles.track}
                          onClick={() => move(i)}
                        >
                          {r.cancion}: <span>{r.artista}</span>
                        </button>
                        {i === index && (
                          <>
                            <div className={styles.meta}>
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
                            <SongPreview
                              key={JSON.stringify([
                                r.id,
                                r.apple_music_id,
                                r.artista,
                                r.cancion,
                              ])}
                              appleId={r.apple_music_id}
                              id={r.id}
                              title={r.artista + " – " + r.cancion}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={styles.empty}>
              <p>
                {rows.length
                  ? t("Sin resultados", "No results")
                  : t("Aún no hay canciones", "No songs yet")}
              </p>
              {rows.length > 0 && (
                <button onClick={() => search("")}>
                  {t("Limpiar búsqueda", "Clear search")}
                </button>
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
        <button
          disabled={!current || busy}
          onClick={() => toggle([current], !marked(current))}
        >
          {current && marked(current)
            ? t("Quitar de descargas", "Remove from downloads")
            : t("Añadir a descargas", "Add to downloads")}
        </button>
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
