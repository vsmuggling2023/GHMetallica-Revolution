"use client";
import { useEffect, useState, useRef } from "react";
import { Play, X } from "lucide-react";
import { useLanguage } from "@/components/language";
import styles from "./setlist.module.css";
type Preview = { link: string; embed: string };
export default function SongPreview({
  id,
  title,
}: {
  id: number;
  title: string;
}) {
  const { t } = useLanguage();
  const [track, setTrack] = useState<Preview | null>(null);
  const [open, setOpen] = useState(false);
  const player = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/itunes?id=" + id, {
          signal: controller.signal,
        });
        if (res.ok) setTrack(await res.json());
      } catch {
        /* The catalog and downloads remain usable without Apple. */
      }
    }, 550);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id]);
  useEffect(() => {
    if (open) player.current?.scrollIntoView({ block: "nearest" });
  }, [open]);
  if (!track) return null;
  return (
    <div className={styles.preview} ref={player}>
      <div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={16} /> : <Play size={15} fill="currentColor" />}
          {open
            ? t("Cerrar previa", "Close preview")
            : t("Escuchar previa", "Listen to preview")}
        </button>
        <a href={track.link} target="_blank" rel="noreferrer">
          Apple Music ↗
        </a>
      </div>
      {open && (
        <iframe
          src={track.embed}
          title={"Apple Music · " + title}
          allow="autoplay *; encrypted-media *; fullscreen *"
          height="175"
          width="100%"
        />
      )}
    </div>
  );
}
