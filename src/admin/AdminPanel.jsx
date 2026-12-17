import { useState, useEffect, useRef } from "react";
import { Reorder } from "motion/react";
import { COLORS } from "../constants/colors";
import { API_AUTH } from "../config";
import { apiFetch, getToken, clearToken, login, logout, ApiError } from "./api";
import { validateProperty } from "./validate";
import { uploadPhotos } from "./photos";
import { label, inputClass, inputError, btn, btnPrimary, btnDanger, money } from "./styles";
import { Field, ReorderRow, Handle, MoveButtons, Badge } from "./ui";
import { useConfirm } from "./useConfirm";

const TIPOS = [
  ["CASA", "Casa"],
  ["DEPARTAMENTO", "Departamento"],
  ["LOCAL", "Local"],
  ["OFICINA", "Oficina"],
  ["TERRENO", "Terreno"],
  ["COCHERA", "Cochera"],
  ["OTRO", "Otro"],
];

const EMPTY = {
  title: "",
  property_type: "CASA",
  operation_type: "SALE",
  description: "",
  location: "",
  price: "",
  currency: "USD",
  total_area: "",
  covered_area: "",
  rooms: "",
  bedrooms: "",
  bathrooms: "",
  toilettes: "0",
  garages: "0",
  age_status: "USED",
  age_years: "0",
  featured: false,
  is_active: true,
};

export default function AdminPanel() {
  const [checking, setChecking] = useState(() => Boolean(getToken()));
  const [logged, setLogged] = useState(false);

  useEffect(() => {
    if (!getToken()) return;
    apiFetch("me/", { base: API_AUTH })
      .then(() => setLogged(true))
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <Shell><p style={label}>Cargando…</p></Shell>;
  if (!logged) return <LoginScreen onLogin={() => setLogged(true)} />;
  return (
    <Dashboard
      onLogout={async () => {
        await logout();
        setLogged(false);
      }}
    />
  );
}

function Shell({ children, right }) {
  return (
    <div style={{ backgroundColor: COLORS.bg, color: COLORS.text, fontFamily: "Inter, sans-serif" }} className="min-h-screen w-full">
      <header className="border-b border-white/10 px-4 sm:px-8 md:px-12 py-5 flex items-center justify-between gap-4">
        <a href="/" className="text-sm tracking-widest uppercase hover:opacity-60" style={{ fontFamily: "Lora, serif" }}>
          Cabanillas · Panel
        </a>
        <div className="flex items-center gap-4">{right}</div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-8 md:px-12 py-8 md:py-12">{children}</main>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(username, password);
      onLogin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <form onSubmit={submit} className="max-w-sm mx-auto flex flex-col gap-8 mt-16">
        <h1 style={{ fontFamily: "Lora, serif", fontSize: "2.4rem" }}>Ingresar</h1>
        <Field label="Usuario">
          <input className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </Field>
        <Field label="Contraseña">
          <input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </Field>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button type="submit" disabled={busy || !username || !password} className={btnPrimary}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </Shell>
  );
}

function Dashboard({ onLogout }) {
  const [editing, setEditing] = useState(null); // null = lista, "new" o id
  return (
    <Shell
      right={
        <>
          <a href="/" className="text-xs uppercase tracking-widest opacity-60 hover:opacity-100">Ver web</a>
          <button onClick={onLogout} className="text-xs uppercase tracking-widest opacity-60 hover:opacity-100">Salir</button>
        </>
      }
    >
      {editing === null ? (
        <PropertyList onNew={() => setEditing("new")} onEdit={(id) => setEditing(id)} />
      ) : (
        <PropertyEditor key={editing} propertyId={editing === "new" ? null : editing} onBack={() => setEditing(null)} />
      )}
    </Shell>
  );
}

// ---------- Listado ----------

function PropertyList({ onNew, onEdit }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const latest = useRef([]);
  const { ask, dialog } = useConfirm();

  useEffect(() => {
    let vivo = true;
    apiFetch("properties/")
      .then((data) => {
        if (!vivo) return;
        latest.current = data;
        setItems(data);
      })
      .catch((err) => vivo && setError(err.message))
      .finally(() => vivo && setLoading(false));
    return () => {
      vivo = false;
    };
  }, [reloadKey]);

  const onReorder = (next) => {
    latest.current = next;
    setItems(next);
  };

  const saveOrder = async () => {
    try {
      await apiFetch("properties/reorder/", { method: "POST", body: { ids: latest.current.map((p) => p.id) } });
    } catch (err) {
      setError(err.message);
      setLoading(true);
      setReloadKey((k) => k + 1);
    }
  };

  // Mueve una propiedad una posición (-1 arriba, +1 abajo) y guarda el orden.
  const moveItem = (id, delta) => {
    const arr = [...latest.current];
    const i = arr.findIndex((p) => p.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    latest.current = arr;
    setItems(arr);
    saveOrder();
  };

  const toggle = async (prop, field) => {
    if (field === "is_active" && prop.is_active) {
      const ok = await ask({
        title: "¿Ocultar esta propiedad?",
        message: "Deja de verse en la web, pero sigue en el panel y podés publicarla de nuevo cuando quieras.",
        confirmLabel: "Sí, ocultar",
      });
      if (!ok) return;
    }
    try {
      const updated = await apiFetch(`properties/${prop.id}/`, { method: "PATCH", body: { [field]: !prop[field] } });
      setItems((prev) => prev.map((p) => (p.id === prop.id ? { ...p, ...updated } : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const visibles = items.filter((p) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    return `${p.title} ${p.location}`.toLowerCase().includes(q);
  });

  return (
    <>
      {dialog}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-10">
        <div>
          <p style={label} className="uppercase mb-3">Propiedades</p>
          <h1 style={{ fontFamily: "Lora, serif", fontSize: "clamp(2.2rem, 4.5vw, 3.2rem)" }}>Listado</h1>
          <p className="text-neutral-400 text-sm mt-3">Cambiá el orden con las flechas o arrastrando el ⋮⋮. La primera aparece primero en la web.</p>
        </div>
        <button onClick={onNew} className={btnPrimary}>+ Nueva propiedad</button>
      </div>

      <input
        className={`${inputClass} mb-8 max-w-sm`}
        placeholder="Buscar por título o zona"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />

      {error && <p className="text-red-400 text-sm mb-6">{error}</p>}
      {loading && <p style={label}>Cargando…</p>}
      {!loading && items.length === 0 && <p className="text-neutral-400">Todavía no hay propiedades. Creá la primera.</p>}

      <Reorder.Group axis="y" values={items} onReorder={filter ? () => {} : onReorder} className="flex flex-col gap-3">
        {visibles.map((p, idx) => (
          <ReorderRow key={p.id} value={p} onDragEnd={saveOrder} className="border border-white/10 bg-neutral-950 p-3 select-none">
            {(startDrag) => (
              <div className="flex gap-3 items-start">
                <div className="flex flex-col gap-1 shrink-0">
                  <Handle startDrag={startDrag} label="propiedad" />
                  <MoveButtons
                    label="propiedad"
                    disableUp={!!filter || idx === 0}
                    disableDown={!!filter || idx === visibles.length - 1}
                    onUp={() => moveItem(p.id, -1)}
                    onDown={() => moveItem(p.id, 1)}
                  />
                </div>
                <div className="w-20 sm:w-32 shrink-0 bg-neutral-900 overflow-hidden" style={{ aspectRatio: "4/3" }}>
                  {p.images?.[0] ? (
                    <img src={p.images[0].image} alt="" className="w-full h-full object-cover pointer-events-none" draggable={false} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[0.65rem] text-neutral-500">Sin fotos</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate" style={{ fontFamily: "Lora, serif", fontSize: "1.1rem" }}>{p.title}</p>
                  <p className="text-neutral-400 text-sm truncate">{p.location} · {money(p.price, p.currency)}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge on={p.is_active} onText="Publicada" offText="Oculta" />
                    {p.featured && <Badge on onText="Destacada" />}
                    {p.warnings?.length > 0 && <Badge warn text={`${p.warnings.length} aviso${p.warnings.length > 1 ? "s" : ""}`} />}
                  </div>
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mt-3">
                    <button className={btn} onClick={() => onEdit(p.id)}>Editar</button>
                    <button className={btn} onClick={() => toggle(p, "is_active")}>{p.is_active ? "Ocultar" : "Publicar"}</button>
                    <button className={btn} onClick={() => toggle(p, "featured")}>{p.featured ? "Quitar destacada" : "Destacar"}</button>
                  </div>
                </div>
              </div>
            )}
          </ReorderRow>
        ))}
      </Reorder.Group>
    </>
  );
}

// ---------- Editor (alta y edición) ----------

const serverItem = (img) => ({ key: `s${img.id}`, kind: "server", id: img.id, src: img.image });
const stagedItem = (file) => ({
  key: `f${Math.random().toString(36).slice(2)}`,
  kind: "staged",
  file,
  src: URL.createObjectURL(file),
});

function PropertyEditor({ propertyId, onBack }) {
  const [currentId, setCurrentId] = useState(propertyId);
  const [form, setForm] = useState(EMPTY);
  const [baseline, setBaseline] = useState(EMPTY);
  const [property, setProperty] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [locations, setLocations] = useState([]);
  const [touched, setTouched] = useState({});
  const [submitTried, setSubmitTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const latest = useRef([]);
  const fileInput = useRef(null);
  const { ask, dialog } = useConfirm();

  const errors = validateProperty(form);
  const stagedCount = photos.filter((p) => p.kind === "staged").length;
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline) || stagedCount > 0;

  useEffect(() => {
    apiFetch("properties/suggestions/").then((d) => setLocations(d.locations || [])).catch(() => {});
    if (!propertyId) return;
    let vivo = true;
    apiFetch(`properties/${propertyId}/`)
      .then((p) => {
        if (!vivo) return;
        const f = fromApi(p);
        setProperty(p);
        setForm(f);
        setBaseline(f);
        latest.current = p.images.map(serverItem);
        setPhotos(latest.current);
      })
      .catch((e) => vivo && setLoadError(e.message));
    return () => {
      vivo = false;
    };
  }, [propertyId]);

  // Avisa si se intenta cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const avisar = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [dirty]);

  const set = (name) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
  };
  const touch = (name) => setTouched((t) => ({ ...t, [name]: true }));
  const shown = (name) => (submitTried || touched[name] ? errors[name] : undefined);
  const field = (name, extra = {}) => ({
    id: `campo-${name}`,
    name,
    value: form[name],
    onChange: set(name),
    onBlur: () => touch(name),
    "aria-invalid": Boolean(shown(name)),
    className: `${inputClass} ${shown(name) ? inputError : ""}`,
    ...extra,
  });

  const sugerirTitulo = () => {
    const tipo = TIPOS.find(([v]) => v === form.property_type)?.[1] || "Propiedad";
    const amb = form.rooms ? `${form.rooms} ambiente${Number(form.rooms) > 1 ? "s" : ""}` : "";
    const zona = form.location ? `en ${form.location}` : "";
    setForm((f) => ({ ...f, title: [tipo, amb, zona].filter(Boolean).join(" ") }));
  };

  const sugerirDescripcion = () => {
    const tipo = (TIPOS.find(([v]) => v === form.property_type)?.[1] || "propiedad").toLowerCase();
    const op = form.operation_type === "RENT" ? "en alquiler" : "en venta";
    const partes = [
      `${cap(tipo)} ${op} en ${form.location || "una zona muy buscada"}.`,
      form.rooms && `${form.rooms} ambientes${form.bedrooms ? `, ${form.bedrooms} dormitorios` : ""}${form.bathrooms ? `, ${form.bathrooms} baño${Number(form.bathrooms) > 1 ? "s" : ""}` : ""}.`,
      form.total_area && `Superficie total de ${form.total_area} m²${form.covered_area ? ` con ${form.covered_area} m² cubiertos` : ""}.`,
      Number(form.garages) > 0 && `Cuenta con ${form.garages} cochera${Number(form.garages) > 1 ? "s" : ""}.`,
      "Escribí acá los detalles que la hacen especial: estado, orientación, extras y zona.",
    ].filter(Boolean);
    setForm((f) => ({ ...f, description: partes.join(" ") }));
  };

  const payload = () => ({
    ...form,
    price: Number(form.price) || 0,
    total_area: Number(form.total_area) || 0,
    covered_area: Number(form.covered_area) || 0,
    rooms: Number(form.rooms) || 0,
    bedrooms: Number(form.bedrooms) || 0,
    bathrooms: Number(form.bathrooms) || 0,
    toilettes: Number(form.toilettes) || 0,
    garages: Number(form.garages) || 0,
    age_years: Number(form.age_years) || 0,
  });

  const refreshProperty = async (id) => {
    try {
      setProperty(await apiFetch(`properties/${id}/`));
    } catch {
      // los avisos se actualizan en la próxima visita
    }
  };

  // Sube las fotos elegidas antes de crear la propiedad (o reintenta las que fallaron).
  const flushStaged = async (id) => {
    const pendientes = latest.current.filter((p) => p.kind === "staged");
    if (pendientes.length === 0) return;
    setUploading(true);
    try {
      const { creadas, fallidos, errores } = await uploadPhotos(id, pendientes.map((p) => p.file), setInfo);
      const restantes = pendientes.filter((p) => fallidos.includes(p.file));
      pendientes
        .filter((p) => !fallidos.includes(p.file))
        .forEach((p) => URL.revokeObjectURL(p.src));
      const nuevas = [...latest.current.filter((p) => p.kind === "server"), ...creadas.map(serverItem), ...restantes];
      latest.current = nuevas;
      setPhotos(nuevas);
      setInfo(creadas.length ? `${creadas.length} foto${creadas.length === 1 ? "" : "s"} subida${creadas.length === 1 ? "" : "s"}.` : "");
      if (errores.length) {
        setError(
          `No se pudieron subir ${restantes.length} foto${restantes.length === 1 ? "" : "s"}: ${errores.map((e) => `${e.archivo}: ${e.error}`).join(" · ")}`,
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSubmitTried(true);
    setError("");
    setMessage("");
    const campos = Object.keys(errors);
    if (campos.length) {
      setError("Revisá los campos marcados en rojo.");
      document.getElementById(`campo-${campos[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSaving(true);
    try {
      const creando = !currentId;
      const saved = creando
        ? await apiFetch("properties/", { method: "POST", body: payload() })
        : await apiFetch(`properties/${currentId}/`, { method: "PATCH", body: payload() });
      setCurrentId(saved.id);
      const f = fromApi(saved);
      setForm(f);
      setBaseline(f);
      setSubmitTried(false);
      setTouched({});
      if (creando) {
        setMessage("Propiedad creada.");
        await flushStaged(saved.id);
      } else {
        setMessage("Cambios guardados.");
      }
      await refreshProperty(saved.id);
    } catch (err) {
      setError(err.data ? describeErrors(err.data) : err.message);
    } finally {
      setSaving(false);
    }
  };

  // Agrega fotos: si la propiedad ya existe se suben al momento; si no, quedan listas para subir al crearla.
  const addFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (fileInput.current) fileInput.current.value = "";
    if (files.length === 0) return;
    setError("");
    if (!currentId) {
      const nuevas = [...latest.current, ...files.map(stagedItem)];
      latest.current = nuevas;
      setPhotos(nuevas);
      return;
    }
    setUploading(true);
    try {
      const { creadas, fallidos, errores } = await uploadPhotos(currentId, files, setInfo);
      const nuevas = [...latest.current, ...creadas.map(serverItem)];
      latest.current = nuevas;
      setPhotos(nuevas);
      setInfo(creadas.length ? `${creadas.length} foto${creadas.length === 1 ? "" : "s"} subida${creadas.length === 1 ? "" : "s"}.` : "");
      if (errores.length) {
        setError(
          `${fallidos.length} foto${fallidos.length === 1 ? "" : "s"} no se pudieron subir: ${errores.map((e) => `${e.archivo}: ${e.error}`).join(" · ")}`,
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const persistOrder = async () => {
    const lista = latest.current;
    if (!currentId || lista.some((p) => p.kind !== "server")) return;
    try {
      const ordenadas = await apiFetch(`properties/${currentId}/images/reorder/`, {
        method: "POST",
        body: { ids: lista.map((p) => p.id) },
      });
      setInfo("Orden de fotos guardado. La primera es la portada.");
      setProperty((prev) => (prev ? { ...prev, images: ordenadas } : prev));
    } catch (err) {
      setError(err.message);
    }
  };

  const onReorder = (next) => {
    latest.current = next;
    setPhotos(next);
  };

  const moveFoto = (key, delta) => {
    const arr = [...latest.current];
    const i = arr.findIndex((p) => p.key === key);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    latest.current = arr;
    setPhotos(arr);
    persistOrder();
  };

  const removeFoto = async (foto) => {
    const ok = await ask({
      title: "¿Borrar esta foto?",
      message:
        foto.kind === "server"
          ? "Se borra de la galería y de la web. No se puede deshacer."
          : "Se quita de la lista de fotos para subir.",
      confirmLabel: "Sí, borrar foto",
      danger: true,
    });
    if (!ok) return;
    if (foto.kind === "server") {
      try {
        await apiFetch(`images/${foto.id}/`, { method: "DELETE" });
      } catch (err) {
        setError(err.message);
        return;
      }
    } else {
      URL.revokeObjectURL(foto.src);
    }
    const nuevas = latest.current.filter((p) => p.key !== foto.key);
    latest.current = nuevas;
    setPhotos(nuevas);
    if (currentId) refreshProperty(currentId);
  };

  // Salir del editor: si hay cambios sin guardar, pide confirmación.
  const leave = async () => {
    if (dirty) {
      const ok = await ask({
        title: "¿Salir sin guardar?",
        message: "Tenés cambios que no guardaste. Si salís ahora, se pierden.",
        confirmLabel: "Sí, salir",
        cancelLabel: "Seguir editando",
        danger: true,
      });
      if (!ok) return;
    }
    onBack();
  };

  const removeProperty = async () => {
    const ok = await ask({
      title: "¿Borrar esta propiedad?",
      message: "Se borran la ficha y todas sus fotos, en la web y en el panel. No se puede deshacer.",
      confirmLabel: "Sí, borrar propiedad",
      danger: true,
    });
    if (!ok) return;
    try {
      await apiFetch(`properties/${currentId}/`, { method: "DELETE" });
      onBack();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loadError) {
    return (
      <>
        <button onClick={onBack} className="mb-8 text-xs uppercase tracking-widest text-neutral-400 hover:text-white">← Volver al listado</button>
        <p className="text-red-400">{loadError}</p>
      </>
    );
  }

  const fieldErrorCount = submitTried ? Object.keys(errors).length : 0;

  return (
    <>
      {dialog}
      <button onClick={leave} className="mb-8 text-xs uppercase tracking-widest text-neutral-400 hover:text-white">← Volver al listado</button>

      <h1 className="mb-2" style={{ fontFamily: "Lora, serif", fontSize: "clamp(2rem, 4vw, 2.8rem)" }}>
        {currentId ? "Editar propiedad" : "Nueva propiedad"}
      </h1>
      {dirty && <p className="text-amber-300 text-xs uppercase tracking-widest mt-2">Cambios sin guardar</p>}

      {property?.warnings?.length > 0 && (
        <div className="border border-amber-400/40 p-4 my-6">
          <p style={label} className="uppercase mb-2 text-amber-300">Sugerencias para completar la ficha</p>
          <ul className="list-disc pl-5 text-sm text-neutral-300 space-y-1">
            {property.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}

      <form onSubmit={save} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mt-8">
        <div className="md:col-span-2">
          <Field label="Título" error={shown("title")}>
            <div className="flex justify-end -mb-1">
              <button type="button" onClick={sugerirTitulo} className="text-xs uppercase tracking-widest underline underline-offset-4 hover:opacity-60">Sugerir título</button>
            </div>
            <input {...field("title", { maxLength: 255 })} />
          </Field>
        </div>

        <Field label="Tipo de inmueble">
          <select {...field("property_type")} style={{ backgroundColor: COLORS.bg }}>
            {TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </Field>
        <Field label="Operación">
          <select {...field("operation_type")} style={{ backgroundColor: COLORS.bg }}>
            <option value="SALE">Venta</option>
            <option value="RENT">Alquiler</option>
          </select>
        </Field>

        <Field label="Ubicación / barrio" error={shown("location")}>
          <input {...field("location", { list: "ubicaciones" })} />
          <datalist id="ubicaciones">
            {locations.map((l) => <option key={l} value={l} />)}
          </datalist>
        </Field>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Moneda">
            <select {...field("currency")} style={{ backgroundColor: COLORS.bg }}>
              <option value="USD">USD</option>
              <option value="ARS">ARS</option>
            </select>
          </Field>
          <div className="col-span-2">
            <Field label="Precio" error={shown("price")}>
              <input type="number" inputMode="decimal" min="0" {...field("price")} />
            </Field>
          </div>
        </div>

        <NumberField label="M² totales" error={shown("total_area")} {...field("total_area", { min: 0, step: "any" })} />
        <NumberField label="M² cubiertos" error={shown("covered_area")} {...field("covered_area", { min: 0, step: "any" })} />
        <NumberField label="Ambientes" error={shown("rooms")} {...field("rooms", { min: 0, step: 1 })} />
        <NumberField label="Dormitorios" error={shown("bedrooms")} {...field("bedrooms", { min: 0, step: 1 })} />
        <NumberField label="Baños" error={shown("bathrooms")} {...field("bathrooms", { min: 0, step: 1 })} />
        <NumberField label="Toilettes" error={shown("toilettes")} {...field("toilettes", { min: 0, step: 1 })} />
        <NumberField label="Cocheras" error={shown("garages")} {...field("garages", { min: 0, step: 1 })} />

        <Field label="Estado">
          <select {...field("age_status")} style={{ backgroundColor: COLORS.bg }}>
            <option value="CONSTRUCTION">En construcción</option>
            <option value="NEW">A estrenar</option>
            <option value="USED">Usado</option>
          </select>
        </Field>
        {form.age_status === "USED" && (
          <NumberField label="Años de antigüedad" error={shown("age_years")} {...field("age_years", { min: 0, step: 1 })} />
        )}

        <div className="md:col-span-2">
          <Field label="Descripción" error={shown("description")}>
            <div className="flex justify-end -mb-1">
              <button type="button" onClick={sugerirDescripcion} className="text-xs uppercase tracking-widest underline underline-offset-4 hover:opacity-60">Armar borrador</button>
            </div>
            <textarea rows={6} {...field("description")} className={`${inputClass} resize-y ${shown("description") ? inputError : ""}`} />
          </Field>
        </div>

        <div className="md:col-span-2 flex flex-wrap gap-8">
          <label className="flex items-center gap-3 text-sm cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={set("is_active")} className="w-4 h-4 accent-white" />
            Publicada en la web
          </label>
          <label className="flex items-center gap-3 text-sm cursor-pointer">
            <input type="checkbox" checked={form.featured} onChange={set("featured")} className="w-4 h-4 accent-white" />
            Destacada en la home
          </label>
        </div>

        {fieldErrorCount > 0 && (
          <p className="md:col-span-2 text-red-400 text-sm">Hay {fieldErrorCount} campo{fieldErrorCount > 1 ? "s" : ""} para revisar.</p>
        )}
        {error && <p className="md:col-span-2 text-red-400 text-sm">{error}</p>}
        {message && <p className="md:col-span-2 text-emerald-300 text-sm">{message}</p>}

        <div className="md:col-span-2 flex flex-col-reverse sm:flex-row gap-4 justify-between">
          <div className="flex flex-col-reverse sm:flex-row gap-4">
            <button type="button" onClick={leave} className={btn}>Cancelar</button>
            <button type="submit" disabled={saving || uploading} className={btnPrimary}>
              {saving
                ? "Guardando…"
                : currentId
                  ? "Guardar cambios"
                  : stagedCount
                    ? `Crear y subir ${stagedCount} foto${stagedCount > 1 ? "s" : ""}`
                    : "Crear propiedad"}
            </button>
          </div>
          {currentId && (
            <button type="button" onClick={removeProperty} className={btnDanger}>Borrar propiedad</button>
          )}
        </div>
      </form>

      <section className="mt-16 border-t border-white/10 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
          <div>
            <p style={label} className="uppercase mb-2">Fotos</p>
            <h2 style={{ fontFamily: "Lora, serif", fontSize: "1.8rem" }}>Galería</h2>
            <p className="text-neutral-400 text-sm mt-2">
              {currentId
                ? "Las fotos se suben al momento. Ordenalas con las flechas o el ⋮⋮; la primera es la portada."
                : "Podés elegir las fotos ahora: se suben al crear la propiedad. La primera es la portada."}
            </p>
          </div>
          <label className={`${btnPrimary} cursor-pointer ${uploading ? "opacity-40 pointer-events-none" : ""}`}>
            {uploading ? "Subiendo…" : "Elegir fotos"}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
          </label>
        </div>

        {info && <p className="text-emerald-300 text-sm mb-4">{info}</p>}
        {currentId && stagedCount > 0 && (
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <p className="text-amber-300 text-sm">{stagedCount} foto{stagedCount > 1 ? "s" : ""} sin subir todavía.</p>
            <button type="button" disabled={uploading} onClick={() => flushStaged(currentId)} className={btn}>Reintentar subida</button>
          </div>
        )}

        {photos.length === 0 ? (
          <div className="border border-dashed border-white/20 p-10 text-center text-neutral-400 text-sm">
            Todavía no hay fotos. Elegí las de la propiedad.
          </div>
        ) : (
          <Reorder.Group axis="y" values={photos} onReorder={onReorder} className="flex flex-col gap-3">
            {photos.map((foto, idx) => (
              <ReorderRow key={foto.key} value={foto} onDragEnd={persistOrder} className="flex gap-3 border border-white/10 bg-neutral-950 p-2 select-none">
                {(startDrag) => (
                  <>
                    <div className="flex flex-col gap-1 shrink-0">
                      <Handle startDrag={startDrag} label="foto" />
                      <MoveButtons
                        label="foto"
                        disableUp={idx === 0}
                        disableDown={idx === photos.length - 1}
                        onUp={() => moveFoto(foto.key, -1)}
                        onDown={() => moveFoto(foto.key, 1)}
                      />
                    </div>
                    <div className="relative w-28 sm:w-40 shrink-0 overflow-hidden bg-neutral-900" style={{ aspectRatio: "4/3" }}>
                      <img src={foto.src} alt="" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                      {idx === 0 && (
                        <span className="absolute top-1 left-1 bg-white text-black text-[0.6rem] uppercase tracking-widest px-1.5 py-0.5">Portada</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-sm">Posición {idx + 1}</p>
                        {foto.kind === "staged" && <p className="text-xs text-amber-300 mt-1">Sin subir todavía</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFoto(foto)}
                        className="self-start uppercase text-xs tracking-widest text-red-400 hover:text-red-300 py-2"
                      >
                        Borrar foto
                      </button>
                    </div>
                  </>
                )}
              </ReorderRow>
            ))}
          </Reorder.Group>
        )}

        <p className="text-xs text-neutral-500 mt-4">
          Las fotos se achican automáticamente antes de subirlas. Máximo 30 por tanda. Formatos: JPG, PNG o WEBP.
        </p>
      </section>
    </>
  );
}

function NumberField({ label: text, error, ...inputProps }) {
  return (
    <Field label={text} error={error}>
      <input type="number" inputMode="decimal" {...inputProps} />
    </Field>
  );
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fromApi(p) {
  const out = { ...EMPTY };
  Object.keys(EMPTY).forEach((k) => {
    if (p[k] !== undefined && p[k] !== null) out[k] = p[k];
  });
  out.price = p.price ?? "";
  return out;
}

function describeErrors(data) {
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([campo, msgs]) => `${campo}: ${Array.isArray(msgs) ? msgs.join(" ") : msgs}`)
    .join(" · ");
}
