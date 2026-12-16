export function appleId(value: string) {
  const valid = (id: string | null | undefined) =>
    id && /^[1-9]\d{0,15}$/.test(id) ? id : null;
  if (valid(value)) return value;
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "music.apple.com")
    return null;
  return valid(
    url.searchParams.get("i") ||
      url.pathname.match(/\/song\/(?:[^/]+\/)?(\d+)\/?$/)?.[1],
  );
}
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
type Track = {
  trackName: string;
  artistName: string;
  previewUrl?: string;
  trackViewUrl: string;
  kind: string;
};
export function findTrack(
  tracks: Track[],
  artist: string,
  title: string,
  id: string,
) {
  for (const track of tracks) {
    if (track.kind !== "song" || !track.previewUrl || !track.trackViewUrl)
      continue;
    if (
      id
        ? appleId(track.trackViewUrl) !== id
        : normalize(track.artistName) !== normalize(artist) ||
          normalize(track.trackName) !== normalize(title)
    )
      continue;
    const url = new URL(track.trackViewUrl);
    if (url.hostname !== "music.apple.com" || url.protocol !== "https:")
      continue;
    url.searchParams.delete("uo");
    if (!track.previewUrl.startsWith("https://")) continue;
    return { link: url.href, previewUrl: track.previewUrl };
  }
  return null;
}
