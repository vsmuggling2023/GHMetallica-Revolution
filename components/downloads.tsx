"use client";
import { createContext, useContext, useRef, useState, useEffect } from "react";
import { Download, X, ListPlus } from "lucide-react";
import { Item, size } from "@/lib/catalog";
import { driveFile } from "@/lib/drive";
import { useLanguage } from "./language";

import { collect, type Entry } from "@/lib/collect";
function entry(row: Item): Entry {
  const song = !!row.link_descarga;
  return {
    key: (song ? "canciones" : "packs") + "-" + row.id,
    title: song ? row.artista + " - " + row.cancion : row.nombre!,
    link: (row.link_descarga || row.descarga)!,
  };
}
type Manager = {
  items: Entry[];
  busy: boolean;
  show: () => void;
  toggle: (rows: Item[], add: boolean) => void;
  start: (rows?: Item[]) => void;
};
const Context = createContext<Manager | null>(null);
export function useManager() {
  return useContext(Context)!;
}
export function QueueButton() {
  const { items, show, busy } = useManager();
  const { t } = useLanguage();
  return (
    <button
      className="queueButton"
      onClick={show}
      aria-label={t("Descargas", "Downloads") + " (" + items.length + ")"}
    >
      <Download size={18} />
      <span>
        {busy ? t("Descargando", "Downloading") : t("Descargas", "Downloads")}
      </span>{" "}
      {items.length || ""}
    </button>
  );
}
export function Pick({ row }: { row: Item }) {
  const { items, toggle, busy } = useManager();
  const item = entry(row);
  const { t } = useLanguage();
  return (
    <input
      type="checkbox"
      aria-label={t("Seleccionar ", "Select ") + item.title}
      disabled={busy}
      checked={items.some((i) => i.key === item.key)}
      onChange={(e) => toggle([row], e.target.checked)}
    />
  );
}
export function Selection({ rows }: { rows: Item[] }) {
  const { items, toggle, busy, start } = useManager();
  const { t } = useLanguage();
  if (!rows.length && !items.length) return null;
  const keys = new Set(items.map((i) => i.key));
  const all = !!rows.length && rows.every((r) => keys.has(entry(r).key));
  return (
    <div className="selection">
      <label>
        <input
          type="checkbox"
          disabled={busy || !rows.length}
          checked={all}
          onChange={(e) => toggle(rows, e.target.checked)}
        />
        {t("Seleccionar resultados", "Select results")}
      </label>
      <button
        className="mini"
        disabled={!items.length || busy}
        onClick={() => start()}
      >
        <Download size={16} />
        {t("Descargar selección", "Download selection")} ({items.length})
      </button>
    </div>
  );
}
export function Direct({
  row,
  children,
  className,
}: {
  row: Item;
  children: React.ReactNode;
  className: string;
}) {
  const { start, busy, toggle, items, show } = useManager();
  const marked = items.some((i) => i.key === entry(row).key);
  return (
    <button
      className={className}
      onClick={() => {
        if (busy) show();
        else if (items.length && !items.every((i) => i.blob)) {
          if (!marked) toggle([row], true);
          show();
        } else start([row]);
      }}
    >
      {children}
      {!!items.length && !items.every((i) => i.blob) && !marked && !busy && (
        <ListPlus size={16} />
      )}
    </button>
  );
}
export function Downloads({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [items, set] = useState<Entry[]>([]);
  const [busy, wait] = useState(false);
  const [progress, update] = useState({ key: "", bytes: 0, total: 0 });
  const [result, finish] = useState<{ url: string; name: string } | null>(null);
  const [error, report] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  function show() {
    dialog.current?.showModal();
  }
  function change(next: Entry[]) {
    set(next);
    finish(null);
    report(false);
  }
  function toggle(rows: Item[], add: boolean) {
    const map = new Map((result && add ? [] : items).map((i) => [i.key, i]));
    for (const row of rows) {
      const e = entry(row);
      if (!add) map.delete(e.key);
      else if (!map.has(e.key)) map.set(e.key, e);
    }
    change([...map.values()]);
  }
  async function start(rows?: Item[]) {
    if (active.current) return;
    const batch = (rows ? rows.map(entry) : items).map((i) => ({
      ...i,
      failed: false,
    }));
    if (!batch.length) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    change(batch.map((i) => ({ ...i })));
    wait(true);
    show();
    try {
      const output = await collect(batch, signal, update, set);
      if (!output) return;
      const { blob, name } = output;
      const url = URL.createObjectURL(blob);
      finish({ url, name });
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
    } catch {
      if (!signal.aborted) report(true);
    } finally {
      active.current = null;
      wait(false);
      update({ key: "", bytes: 0, total: 0 });
    }
  }
  const ready = items.filter((i) => i.blob).length;
  return (
    <Context.Provider value={{ items, busy, show, toggle, start }}>
      {children}
      <dialog
        aria-label={t("Descargas", "Downloads")}
        ref={dialog}
        className="manager"
      >
        <div className="heading">
          <h2>
            {t("Descargas", "Downloads")} · {ready}/{items.length}
          </h2>
          <button
            onClick={() => dialog.current?.close()}
            aria-label={t("Cerrar", "Close")}
          >
            <X />
          </button>
        </div>
        {!items.length && (
          <p>
            {t(
              "Marca canciones y packs para descargarlos juntos.",
              "Select songs and packs to download them together.",
            )}
          </p>
        )}
        {items.map((item) => (
          <div className="record" key={item.key}>
            <div className="flex-1">
              <strong>{item.title}</strong>
              {item.blob ? (
                <p>
                  ✓ {item.filename} · {size(item.blob.size)}
                </p>
              ) : item.failed ? (
                <p role="alert">
                  {t(
                    "Drive no entregó el archivo. Revisa el acceso o la cuota.",
                    "Drive could not serve this file. Check access or quota.",
                  )}{" "}
                  {driveFile(item.link) && (
                    <a href={item.link} target="_blank" rel="noreferrer">
                      Google Drive ↗
                    </a>
                  )}
                </p>
              ) : progress.key === item.key ? (
                <p>
                  {size(progress.bytes)}{" "}
                  {progress.total > 0 && "/ " + size(progress.total)}
                  <progress
                    value={
                      progress.total
                        ? progress.bytes / progress.total
                        : undefined
                    }
                  />
                </p>
              ) : (
                <p>{t("En espera", "Queued")}</p>
              )}
            </div>
            <button
              disabled={busy}
              aria-label={t("Quitar ", "Remove ") + item.title}
              onClick={() => change(items.filter((i) => i.key !== item.key))}
            >
              <X size={17} />
            </button>
          </div>
        ))}
        {error && (
          <p role="alert">
            {t(
              "No se pudo crear el archivo. Prueba con menos elementos.",
              "Could not create the file. Try fewer items.",
            )}
          </p>
        )}
        {busy && !progress.key && (
          <p>{t("Preparando archivo…", "Preparing file…")}</p>
        )}
        {!!items.length && (
          <div className="actions">
            {busy ? (
              <button className="btn" onClick={() => active.current?.abort()}>
                {t("Detener", "Stop")}
              </button>
            ) : (
              <>
                <button className="mini" onClick={() => change([])}>
                  {t("Vaciar", "Clear")}
                </button>
                {result ? (
                  <a className="btn" href={result.url} download={result.name}>
                    {t("Guardar otra vez", "Save again")}
                  </a>
                ) : (
                  <button className="btn" onClick={() => start()}>
                    {items.some((i) => i.failed)
                      ? t("Reintentar", "Retry")
                      : items.length > 1
                        ? t("Descargar ZIP", "Download ZIP")
                        : t("Descargar", "Download")}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </dialog>
    </Context.Provider>
  );
}
