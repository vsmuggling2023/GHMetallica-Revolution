"use client";
import { useLanguage } from "@/components/language";

import { QueueButton } from "./downloads";
import Image from "next/image";
import Link from "next/link";

import { usePathname } from "next/navigation";
export default function Header() {
  const { english, change, t } = useLanguage();
  const pathname = usePathname();
  return (
    <header>
      <div className="wrap bar">
        <Link href="/" className="brand">
          <Image
            src="/ghmlogo.png"
            width={100}
            height={100}
            alt="Guitar Hero Metallica Revolution"
            unoptimized
            priority
          />
        </Link>
        <nav>
          {[
            ["/", t("Inicio", "Home")],
            ["/canciones", t("Canciones", "Songs")],
            ["/packs", "Packs"],
          ].map(([href, title]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              {title}
            </Link>
          ))}
        </nav>
        <QueueButton />
        <div className="switcher">
          <button
            lang="es"
            aria-label="Español"
            aria-pressed={!english}
            onClick={() => change(false)}
          >
            ES
          </button>{" "}
          /{" "}
          <button
            lang="en"
            aria-label="English"
            aria-pressed={english}
            onClick={() => change(true)}
          >
            EN
          </button>
        </div>
        <a
          className="discord"
          aria-label="Discord"
          href={
            process.env.NEXT_PUBLIC_DISCORD_URL ||
            "https://discord.gg/XQtM5TmNs8"
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg width="21" viewBox="0 0 24 20" fill="currentColor" aria-hidden>
            <path
              fillRule="evenodd"
              d="M5 2 9 1l.6 1.5a16 16 0 0 1 4.8 0L15 1l4 1q4.5 6 4.5 13-2.5 2.5-7 3.5l-1.4-2.2 2.5-1.2-.6-.5a14 14 0 0 1-10 0l-.6.5 2.5 1.2-1.4 2.2Q3 17.5.5 15 .5 8 5 2Zm3 6a2 2.5 0 1 0 .01 0Zm8 0a2 2.5 0 1 0 .01 0Z"
            />
          </svg>
          Discord
        </a>
      </div>
    </header>
  );
}
