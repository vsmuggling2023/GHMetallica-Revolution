"use client";
import { useLanguage } from "./language";
import PosterVideo from "./poster-video";
import { Direct } from "./downloads";
import Link from "next/link";
import Image from "next/image";
import { Item, size } from "@/lib/catalog";
import { Download } from "lucide-react";
export default function Poster({
  app,
  songs,
  packs,
}: {
  app?: Item;
  songs: Item[];
  packs: Item[];
}) {
  const { t } = useLanguage();
  return (
    <main className="home">
      <section className="poster">
        <PosterVideo />
        <div className="wrap">
          <div className="bill">
            <h1>
              <Image
                priority
                unoptimized
                width={512}
                height={512}
                src="/ghmlogo.png"
                alt="Guitar Hero Metallica Revolution"
              />
              <span>Customs</span>
            </h1>
            <p>
              {t(
                "Con Customs Manager puedes llevar tus canciones de Clone Hero a Guitar Hero: Metallica Recomp y armar una carrera con tus propios temas.",
                "Bring your Clone Hero songs into Guitar Hero: Metallica Recomp with Customs Manager and build a career around your own setlist.",
              )}
            </p>
            {app ? (
              <>
                <a
                  className="btn release"
                  href={"/download/" + app.archivo}
                  title={app.nombre}
                  download
                >
                  <Download />
                  {t("Descargar", "Download")} Customs Manager
                </a>
                <small>
                  Windows · v{app.version?.replace(/^v/i, "")} ·{" "}
                  {app.archivo?.split(".").pop()?.toUpperCase()} (
                  {size(app.peso!)})
                </small>
              </>
            ) : (
              <p>{t("Próximamente", "Coming soon")}</p>
            )}
          </div>
        </div>
      </section>
      <div className="wrap library">
        {(
          [
            ["canciones", songs],
            ["packs", packs],
          ] as const
        ).map(([key, items]) => {
          const single = key === "canciones";
          return (
            <section key={key}>
              <div className="library-title">
                <h2>
                  <Link href={"/" + key}>
                    {single ? t("Canciones", "Songs") : "Packs"}
                  </Link>
                </h2>
                <Link href={"/" + key}>
                  {single
                    ? t("Ver todas", "View all")
                    : t("Ver todos", "View all")}{" "}
                  ›
                </Link>
              </div>
              {items.length ? (
                items.map((row) => (
                  <Direct className="entry" key={row.id} row={row}>
                    <Image
                      width={44}
                      height={44}
                      src={row.imagen!}
                      unoptimized
                      alt=""
                    />
                    <div>
                      <strong>{row.cancion || row.nombre}</strong>
                      <p>
                        {single
                          ? row.artista
                          : row.lista_canciones
                              ?.split("\n")
                              .filter(Boolean)
                              .join(" · ")}
                      </p>
                    </div>
                    <Download size={17} />
                  </Direct>
                ))
              ) : (
                <p className="help">
                  {single
                    ? t(
                        "¿Ya tienes temas de Clone Hero? Abre la carpeta de la canción en Customs Manager y elige «Convertir e instalar canción».",
                        "Already have Clone Hero songs? Open a song folder in Customs Manager and select “Convert and install song”.",
                      )
                    : t(
                        "Para instalar un pack, elige «Importar .ghmpack» en Customs Manager y selecciona el archivo que descargaste.",
                        "To install a pack, choose “Import .ghmpack” in Customs Manager and select the file you downloaded.",
                      )}
                </p>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
