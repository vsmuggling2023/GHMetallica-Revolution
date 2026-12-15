export function driveFile(link: string) {
  try {
    const url = new URL(link);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "drive.google.com" ||
      url.username ||
      url.password ||
      url.port
    )
      return null;
    const id =
      url.pathname.match(
        /^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/(?:view|preview|edit)?)?$/,
      )?.[1] ??
      (/^\/(open|uc|download)$/.test(url.pathname)
        ? url.searchParams.get("id")
        : null);
    const key = url.searchParams.get("resourcekey");
    if (
      !id ||
      !/^[-\w]{10,200}$/.test(id) ||
      (key && !/^[-\w]{1,200}$/.test(key))
    )
      return null;
    return { id, key };
  } catch {
    return null;
  }
}
export const driveError =
  "Usa un enlace público a un archivo de Google Drive, no a una carpeta.";
