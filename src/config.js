// Configuración central: teléfono, mail y API. Cambiar acá, no en cada componente.

// Base del backend, sin barra final. Se define en Vercel (o en .env.local para desarrollo).
const RAW_API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
export const API_BASE = RAW_API.replace(/\/+$/, "");

export const API_PROPERTIES = `${API_BASE}/api/properties/`;
export const API_ADMIN = `${API_BASE}/api/admin/`;
export const API_AUTH = `${API_BASE}/api/auth/`;

export const CONTACT = {
  whatsapp: "5493513348375",
  email: "cabanillasinmobiliaria@gmail.com",
};

export function whatsappLink(message = "") {
  return `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function gmailComposeLink({ subject = "", body = "" } = {}) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: CONTACT.email,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}
