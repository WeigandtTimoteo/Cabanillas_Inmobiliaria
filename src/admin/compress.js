// Achica las fotos en el navegador antes de subirlas. Así cada tanda entra en el límite
// de 4,5 MB por pedido de Vercel, aunque el celular saque fotos de 8 MB.

const MAX_SIDE = 1600;
const SKIP_UNDER_BYTES = 700 * 1024; // chicas: se suben tal cual
export const BATCH_LIMIT_BYTES = 3.5 * 1024 * 1024;

export async function shrinkImage(file) {
  if (!file.type.startsWith("image/") || file.size < SKIP_UNDER_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg" });
  } catch {
    return file; // si el navegador no puede leerla, va como está y el servidor decide
  }
}

// Agrupa archivos en tandas que no superen el límite de tamaño.
export function batchFiles(files, limit = BATCH_LIMIT_BYTES) {
  const batches = [];
  let current = [];
  let size = 0;
  for (const f of files) {
    if (current.length && size + f.size > limit) {
      batches.push(current);
      current = [];
      size = 0;
    }
    current.push(f);
    size += f.size;
  }
  if (current.length) batches.push(current);
  return batches;
}
