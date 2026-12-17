// Validación de la ficha. Devuelve { campo: "mensaje" } solo con los errores que bloquean guardar.
// Lo que es solo una sugerencia (descripción corta, sin fotos...) lo muestra el servidor como avisos.

const isWhole = (v) => Number.isInteger(Number(v));
const num = (v) => (v === "" || v === null || v === undefined ? NaN : Number(v));

export function validateProperty(f) {
  const e = {};

  if (!f.title || !f.title.trim()) e.title = "Ponele un título.";
  else if (f.title.trim().length < 3) e.title = "El título es muy corto (mínimo 3 letras).";

  if (!f.location || !f.location.trim()) e.location = "Indicá la zona o barrio.";

  const price = num(f.price);
  if (Number.isNaN(price)) e.price = "Ingresá el precio.";
  else if (price <= 0) e.price = "El precio tiene que ser mayor a cero.";

  const total = num(f.total_area);
  if (Number.isNaN(total)) e.total_area = "Ingresá los m² totales.";
  else if (total <= 0) e.total_area = "Los m² totales tienen que ser mayores a cero.";

  const covered = num(f.covered_area);
  if (f.covered_area !== "" && !Number.isNaN(covered)) {
    if (covered < 0) e.covered_area = "No puede ser negativo.";
    else if (!Number.isNaN(total) && covered > total) e.covered_area = "No puede superar los m² totales.";
  }

  const rooms = num(f.rooms);
  if (Number.isNaN(rooms)) e.rooms = "Indicá la cantidad de ambientes.";
  else if (!isWhole(rooms) || rooms < 1) e.rooms = "Tiene que ser un número entero, mínimo 1.";

  const bedrooms = num(f.bedrooms);
  if (f.bedrooms !== "" && !Number.isNaN(bedrooms)) {
    if (!isWhole(bedrooms) || bedrooms < 0) e.bedrooms = "Tiene que ser un número entero, 0 o más.";
    else if (!Number.isNaN(rooms) && bedrooms > rooms) e.bedrooms = "No puede superar los ambientes.";
  }

  const enteros = [
    ["bathrooms", "Baños"],
    ["toilettes", "Toilettes"],
    ["garages", "Cocheras"],
    ["age_years", "Años de antigüedad"],
  ];
  for (const [campo] of enteros) {
    const v = num(f[campo]);
    if (f[campo] !== "" && !Number.isNaN(v) && (!isWhole(v) || v < 0)) {
      e[campo] = "Tiene que ser un número entero, 0 o más.";
    }
  }

  if (f.description && f.description.length > 10000) e.description = "La descripción es demasiado larga.";

  return e;
}
