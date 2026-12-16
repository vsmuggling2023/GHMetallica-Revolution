"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { Play, Pause } from "lucide-react";
import { useLanguage } from "@/components/language";
import styles from "./setlist.module.css";
type Preview = { link: string; previewUrl: string };
export default function SongPreview({
  id,
  title,
  appleId,
}: {
  id: number;
  title: string;
  appleId?: string;
}) {
  const { t } = useLanguage();
  const [track, setTrack] = useState<Preview | null | undefined>();
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [playError, setPlayError] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const attachPlayer = useCallback((audio: HTMLAudioElement | null) => {
    if (!audio) return;
    player.current = audio;
    return () => {
      player.current = null;
      audio.pause();
    };
  }, []);

  function togglePlayback() {
    const audio = player.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setPlayError(false);
    if (audio.error) audio.load();
    audio.play().catch((error) => {
      if (player.current === audio && error.name !== "AbortError")
        setPlayError(true);
    });
  }
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          "/api/itunes?id=" +
            id +
            "&audio=1&v=" +
            encodeURIComponent(appleId || title),
          {
            signal: controller.signal,
          },
        );
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!controller.signal.aborted) setTrack(data);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, 550);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, appleId, title, attempt]);
  if (!track)
    return (
      <div className={styles.preview} role="status">
        <div>
          {failed ? (
            <button
              type="button"
              onClick={() => {
                setFailed(false);
                retry((n) => n + 1);
              }}
            >
              {t("Reintentar previa", "Retry preview")}
            </button>
          ) : track === null ? (
            t("Sin previa en Apple Music", "No Apple Music preview")
          ) : (
            t("Buscando previa…", "Looking for preview…")
          )}
        </div>
      </div>
    );
  return (
    <div className={styles.preview}>
      <audio
        ref={attachPlayer}
        src={track.previewUrl}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setPlayError(true);
        }}
      />
      <div>
        <button type="button" onClick={togglePlayback}>
          {playing ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" />
          )}
          {playing ? t("Pausar", "Pause") : t("Escuchar", "Listen")}
        </button>
        {playError && (
          <span role="status">
            {t(
              "No se pudo reproducir la previa. Intenta de nuevo.",
              "Preview failed. Try again.",
            )}
          </span>
        )}
        <a href={track.link} target="_blank" rel="noreferrer">
          Apple Music ↗
        </a>
      </div>
    </div>
  );
}
