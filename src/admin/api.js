import { API_ADMIN, API_AUTH } from "../config";

const TOKEN_KEY = "cabanillas_admin_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// Llamada autenticada. `body` puede ser un objeto (JSON) o un FormData (archivos).
export async function apiFetch(path, { method = "GET", body, base = API_ADMIN } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Token ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body; // el navegador pone el Content-Type con el boundary
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${base}${path}`, { method, headers, body: payload });
  let data = null;
  if (res.status !== 204) {
    data = await res.json().catch(() => null);
  }
  if (!res.ok) {
    const msg = data?.detail || "No se pudo completar la acción.";
    throw new ApiError(msg, res.status, data);
  }
  return data;
}

export function login(username, password) {
  return apiFetch("login/", { method: "POST", body: { username, password }, base: API_AUTH }).then((data) => {
    saveToken(data.token);
    return data;
  });
}

export function logout() {
  return apiFetch("logout/", { method: "POST", base: API_AUTH })
    .catch(() => {})
    .finally(clearToken);
}
