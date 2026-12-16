import { driveError } from "./drive";
const messages: Record<string, string> = {
  "La imagen supera los 5 MB.": "The image exceeds 5 MB.",
  "No se pudo leer la portada.": "Could not read the cover image.",
  "Origen inválido.": "Invalid origin.",
  "Inicia sesión de nuevo.": "Please sign in again.",
  "Tamaño de solicitud inválido.": "Invalid request size.",
  "Acceso denegado. Verifica los datos o espera 30 segundos.":
    "Access denied. Check your credentials or wait 30 seconds.",
  "Sección inválida.": "Invalid section.",
  "ID inválido.": "Invalid ID.",
  "No se encontró el registro.": "Entry not found.",
  "Enlace de Apple Music inválido.": "Invalid Apple Music track link.",
  [driveError]: "Use a public Google Drive file link, not a folder.",
  "Sube un EXE o ZIP válido de hasta 256 MB.":
    "Upload a valid EXE or ZIP up to 256 MB.",
  "Falta el archivo.": "Select a file.",
  "Operación inválida.": "Invalid operation.",
  "No se pudo guardar. Revisa la configuración del servidor.":
    "Save failed. Check your server settings.",
};
export function translateError(error: string) {
  return messages[error] || "Check the form fields and try again.";
}
