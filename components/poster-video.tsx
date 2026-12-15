"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useLanguage } from "./language";

export default function PosterVideo() {
  const { t } = useLanguage();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const toggle = useRef<() => void>(() => {});

  useEffect(() => {
    const clip = video.current!;
    let timer: number | undefined;
    let stopped = false;
    let disposed = false;

    function play() {
      if (disposed || stopped || document.hidden || clip.error) return;
      clip.muted = true;
      clip.play().catch(() => {
        if (!disposed && !document.hidden && !stopped) {
          stopped = true;
          setPlaying(false);
          setPaused(true);
        }
      });
    }
    function schedule() {
      window.clearTimeout(timer);
      if (!stopped && !document.hidden) timer = window.setTimeout(play, 2000);
    }
    function ended() {
      setPlaying(false);
      schedule();
    }
    function visibility() {
      window.clearTimeout(timer);
      if (document.hidden) clip.pause();
      else if (clip.currentTime > 0 && !clip.ended) play();
      else schedule();
    }
    toggle.current = () => {
      stopped = !stopped;
      setPaused(stopped);
      if (stopped) clip.pause();
      else play();
    };
    clip.addEventListener("ended", ended);
    document.addEventListener("visibilitychange", visibility);
    schedule();
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
      clip.removeEventListener("ended", ended);
      clip.pause();
    };
  }, []);

  return (
    <>
      <div
        className={playing ? "poster-film visible-film" : "poster-film"}
        aria-hidden="true"
      >
        <video
          ref={video}
          src="/ghm.mp4"
          muted
          playsInline
          preload="metadata"
          onPlaying={() => setPlaying(true)}
          onError={() => setPlaying(false)}
        />
      </div>
      {(playing || paused) && (
        <button
          type="button"
          className="film-control"
          aria-label={
            paused
              ? t("Reanudar video", "Resume video")
              : t("Pausar video", "Pause video")
          }
          onClick={() => toggle.current()}
        >
          {paused ? <Play size={17} /> : <Pause size={17} />}
        </button>
      )}
    </>
  );
}
