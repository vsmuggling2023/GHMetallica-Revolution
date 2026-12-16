export const fields = {
  canciones: ["artista", "cancion", "charter", "link_descarga"],
  packs: ["nombre", "lista_canciones", "descarga"],
  descargas: ["nombre", "version"],
} as const;
export type Section = keyof typeof fields;
export type Item = {
  id: number;
  imagen?: string;
  apple_music_id?: string;
  peso?: number;
  archivo?: string;
} & Partial<Record<(typeof fields)[Section][number], string>>;
export function size(n: number) {
  return n < 1024
    ? n + " B"
    : n < 1048576
      ? (n / 1024).toFixed(1) + " KB"
      : (n / 1048576).toFixed(2) + " MB";
}
