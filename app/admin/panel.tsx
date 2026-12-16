"use client";
import { useLanguage } from "@/components/language";

import { useState } from "react";
import { fields, Section, Item, size } from "@/lib/catalog";
import { Plus, LogOut, Trash2, Pencil } from "lucide-react";
import { translateError } from "@/lib/errors";
import Image from "next/image";

const spanish = {
  artista: "Artista",
  cancion: "Canción",
  charter: "Charter",
  link_descarga: "Google Drive · Enlace al archivo público",
  nombre: "Nombre",
  lista_canciones: "Lista de canciones (una por línea)",
  descarga: "Google Drive · Enlace al archivo público",
  version: "Versión",
};
export default function Panel({
  data,
  initial = "canciones",
}: {
  initial?: Section;
  data?: Record<Section, Item[]>;
}) {
  const { english, t } = useLanguage();
  const labels = english
    ? {
        artista: "Artist",
        cancion: "Song",
        charter: "Charter",
        link_descarga: "Google Drive · Public file URL",
        nombre: "Name",
        lista_canciones: "Track list (one song per line)",
        descarga: "Google Drive · Public file URL",
        version: "Version",
      }
    : spanish;
  const names = {
    canciones: t("Canciones", "Songs"),
    packs: "Packs",
    descargas: t("Descargas", "Downloads"),
  };
  const [section, select] = useState<Section>(initial);
  const [item, set] = useState<Item | null>(null);
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [weight, weigh] = useState("");
  const apps = section === "descargas";
  function edit(row: Item | null) {
    report("");
    set(row);
    weigh("");
  }
  async function send(action: string, form = new FormData()) {
    wait(true);
    report("");
    form.set("section", section);
    try {
      const response = await fetch("/api/admin?action=" + action, {
        method: "POST",
        body: form,
      });
      if (!response.ok) {
        const { error } = await response.json();
        report(english ? translateError(error) : error);
        wait(false);
        return;
      }
      window.location.replace(
        action === "save" || action === "delete"
          ? "/admin?tab=" + section
          : "/admin",
      );
    } catch {
      report(
        t(
          "No se pudo completar la operación. Revisa tu conexión.",
          "Request failed. Check your connection.",
        ),
      );
      wait(false);
    }
  }
  const warning = error && <p role="alert">{error}</p>;
  if (!data)
    return (
      <main className="wrap page">
        <form
          className="editor login"
          onSubmit={(e) => {
            e.preventDefault();
            send("login", new FormData(e.currentTarget));
          }}
        >
          <h2>{t("Administración", "Administration")}</h2>
          <label>
            {t("Usuario", "Username")}
            <input required name="usuario" autoComplete="username" />
          </label>
          <label>
            {t("Contraseña", "Password")}
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
            />
          </label>
          {warning}
          <button className="btn" disabled={busy}>
            {t("Iniciar sesión", "Sign in")}
          </button>
        </form>
      </main>
    );
  return (
    <main className="wrap page">
      <div className="heading">
        <h2>{t("Administración", "Administration")}</h2>
        <button className="mini" disabled={busy} onClick={() => send("logout")}>
          <LogOut size={16} />
          {t("Salir", "Sign out")}
        </button>
      </div>
      <div className="tabs">
        {(Object.keys(fields) as Section[]).map((s) => (
          <button
            key={names[s]}
            disabled={busy}
            aria-pressed={s === section}
            onClick={() => {
              select(s);
              edit(null);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {!item ? (
        <>
          <button
            className="btn"
            disabled={busy}
            onClick={() => edit({ id: 0 })}
          >
            <Plus size={18} />
            {apps
              ? t("Agregar descarga", "Add download")
              : section === "packs"
                ? t("Agregar pack", "Add pack")
                : t("Agregar canción", "Add song")}
          </button>
          {warning}
        </>
      ) : (
        <form
          className="editor"
          key={item.id}
          onSubmit={(e) => {
            e.preventDefault();
            send("save", new FormData(e.currentTarget));
          }}
        >
          <h3>
            {item.id ? t("Editar", "Edit") : t("Agregar", "Add")} ·{" "}
            {names[section]}
          </h3>
          <input type="hidden" name="id" value={item.id} />
          {section === "canciones" && (
            <label>
              {t(
                "Apple Music · Enlace o ID de la canción (opcional)",
                "Apple Music · Song URL or ID (optional)",
              )}
              <input
                name="apple_music_id"
                defaultValue={item.apple_music_id}
                placeholder={t(
                  "Vacío para buscar por artista y canción",
                  "Leave blank to search by artist and song",
                )}
              />
            </label>
          )}
          {fields[section].map((k) => (
            <label key={k}>
              {labels[k]}
              {k === "lista_canciones" ? (
                <textarea
                  name={k}
                  rows={6}
                  maxLength={15000}
                  required
                  defaultValue={item[k]}
                />
              ) : (
                <input
                  name={k}
                  maxLength={k.includes("descarga") ? 2048 : 200}
                  type={k.includes("descarga") ? "url" : "text"}
                  required
                  defaultValue={item[k]}
                />
              )}
            </label>
          ))}
          <label>
            {apps
              ? t(
                  "Archivo ZIP o EXE (máx. 256 MB)",
                  "ZIP or EXE file (up to 256 MB)",
                )
              : t("Portada (máx. 5 MB)", "Cover (up to 5 MB)")}
            {item.id
              ? t(" · Opcional para reemplazar", " · Optional replacement")
              : ""}
            <input
              name="file"
              required={!item.id}
              type="file"
              accept={apps ? ".zip,.exe" : "image/jpeg,image/png,image/webp"}
              onChange={(e) =>
                weigh(e.target.files?.[0] ? size(e.target.files[0].size) : "")
              }
            />
          </label>
          {weight && (
            <p>
              {t("Peso del archivo", "File size")} · {weight}
            </p>
          )}
          {warning}
          <div className="actions">
            <button className="btn" disabled={busy}>
              {busy ? t("Guardando…", "Saving…") : t("Guardar", "Save")}
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={busy}
              onClick={() => edit(null)}
            >
              {t("Cancelar", "Cancel")}
            </button>
          </div>
        </form>
      )}
      <section className="records">
        {data[section].map((r, i) => (
          <div className="record" key={r.id}>
            {r.imagen && (
              <Image unoptimized alt="" width={56} height={56} src={r.imagen} />
            )}
            <div className="flex-1">
              <strong>{r.nombre || r.cancion}</strong>
              <p>
                {apps ? (
                  <a href={"/download/" + r.archivo}>
                    v{r.version} · {size(r.peso!)}{" "}
                    {i === 0 ? t("· En portada", "· On homepage") : ""}
                  </a>
                ) : r.artista ? (
                  r.artista + " · " + r.charter
                ) : (
                  r.lista_canciones
                )}
              </p>
            </div>
            <button
              disabled={busy}
              aria-label={t("Editar", "Edit")}
              onClick={() => {
                edit(r);
                window.scrollTo(0, 0);
              }}
            >
              <Pencil size={20} />
            </button>
            <button
              disabled={busy || !!item}
              aria-label={t("Eliminar", "Delete")}
              onClick={() => {
                if (
                  confirm(
                    t("¿Eliminar ", "Delete ") + (r.nombre || r.cancion) + "?",
                  )
                ) {
                  const f = new FormData();
                  f.set("id", String(r.id));
                  send("delete", f);
                }
              }}
            >
              <Trash2 size={20} />
            </button>
          </div>
        ))}
        {!data[section].length && (
          <p>{t("Sin registros.", "No entries yet.")}</p>
        )}
      </section>
    </main>
  );
}
