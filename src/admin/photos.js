import { apiFetch } from "./api";
import { shrinkImage, batchFiles } from "./compress";

// Sube fotos a una propiedad ya creada. Las achica, las manda en tandas y devuelve:
//  - creadas: fotos guardadas, en el orden en que se subieron
//  - fallidos: archivos originales que no se pudieron subir (para reintentar)
//  - errores: mensajes para mostrar
export async function uploadPhotos(propertyId, files, onInfo) {
  const pairs = await Promise.all(files.map(async (orig) => ({ orig, sent: await shrinkImage(orig) })));
  const origOf = new Map(pairs.map((p) => [p.sent, p.orig]));
  const tandas = batchFiles(pairs.map((p) => p.sent));

  const creadas = [];
  const fallidos = [];
  const errores = [];

  for (let i = 0; i < tandas.length; i++) {
    const batch = tandas[i];
    onInfo?.(`Subiendo tanda ${i + 1} de ${tandas.length}…`);
    const body = new FormData();
    batch.forEach((f) => body.append("images", f));
    try {
      const res = await apiFetch(`properties/${propertyId}/images/`, { method: "POST", body });
      creadas.push(...res.creadas);
      // Los errores del servidor vienen con el nombre del archivo enviado: lo devolvemos a la lista de reintento.
      const sinUsar = [...batch];
      for (const err of res.errores || []) {
        const idx = sinUsar.findIndex((f) => f.name === err.archivo);
        if (idx >= 0) {
          fallidos.push(origOf.get(sinUsar[idx]));
          sinUsar.splice(idx, 1);
        }
        errores.push(err);
      }
    } catch (err) {
      fallidos.push(...batch.map((f) => origOf.get(f)));
      errores.push({ archivo: `tanda ${i + 1}`, error: err.message });
    }
  }
  return { creadas, fallidos, errores };
}
