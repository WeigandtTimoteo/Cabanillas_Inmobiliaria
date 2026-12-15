import { useState, useEffect, useRef } from "react";
import { Reorder } from "motion/react";
import { COLORS } from "../constants/colors";
import { API_AUTH } from "../config";
import { apiFetch, getToken, clearToken, login, logout, ApiError } from "./api";
import { shrinkImage, batchFiles } from "./compress";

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

const label = { fontFamily: "Inter, sans-serif", fontSize: "0.72rem", letterSpacing: "0.15em", color: COLORS.muted };
const inputClass =
  "border-b border-white/20 bg-transparent py-2.5 focus:outline-none focus:border-white transition-colors rounded-none text-white font-light text-base w-full";
const btn =
  "uppercase text-xs tracking-widest px-5 py-3 border border-white/20 hover:bg-white hover:text-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const btnPrimary = "uppercase text-xs tracking-widest px-5 py-3 bg-white text-black border border-white hover:bg-neutral-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

const money = (value, currency) => `${currency} ${Number(value || 0).toLocaleString("es-AR")}`;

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
  return <Dashboard onLogout={async () => { await logout(); setLogged(false); }} />;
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
        <div className="flex flex-col gap-2">
          <label style={label} className="uppercase">Usuario</label>
          <input className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </div>
        <div className="flex flex-col gap-2">
          <label style={label} className="uppercase">Contraseña</label>
          <input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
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
        <PropertyEditor
          key={editing}
          propertyId={editing === "new" ? null : editing}
          onBack={() => setEditing(null)}
        />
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

  // Carga (y recarga cuando reloadKey cambia). Los setState van dentro de promesas, no en el cuerpo del efecto.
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

  const load = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const onReorder = (next) => {
    latest.current = next;
    setItems(next);
  };

  const saveOrder = async () => {
    try {
      await apiFetch("properties/reorder/", { method: "POST", body: { ids: latest.current.map((p) => p.id) } });
    } catch (err) {
      setError(err.message);
      load();
    }
  };

  const toggle = async (prop, field) => {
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
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-10">
        <div>
          <p style={label} className="uppercase mb-3">Propiedades</p>
          <h1 style={{ fontFamily: "Lora, serif", fontSize: "clamp(2.2rem, 4.5vw, 3.2rem)" }}>Listado</h1>
          <p className="text-neutral-400 text-sm mt-3">Arrastrá las tarjetas para cambiar el orden de la web. La primera aparece primero.</p>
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
        {visibles.map((p) => (
          <Reorder.Item
            key={p.id}
            value={p}
            onDragEnd={saveOrder}
            className="flex items-center gap-4 border border-white/10 bg-neutral-950 p-3 cursor-grab active:cursor-grabbing select-none"
          >
            <div className="w-24 h-18 sm:w-32 sm:h-24 shrink-0 bg-neutral-900 overflow-hidden" style={{ aspectRatio: "4/3" }}>
              {p.images?.[0] ? (
                <img src={p.images[0].image} alt="" className="w-full h-full object-cover pointer-events-none" draggable={false} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-neutral-500">Sin fotos</div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="truncate" style={{ fontFamily: "Lora, serif", fontSize: "1.15rem" }}>{p.title}</p>
              <p className="text-neutral-400 text-sm truncate">{p.location} · {money(p.price, p.currency)}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <Badge on={p.is_active} onText="Publicada" offText="Oculta" />
                {p.featured && <Badge on onText="Destacada" />}
                {p.warnings?.length > 0 && <Badge warn text={`${p.warnings.length} aviso${p.warnings.length > 1 ? "s" : ""}`} />}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
              <button className={btn} onClick={() => onEdit(p.id)}>Editar</button>
              <button className={btn} onClick={() => toggle(p, "is_active")}>{p.is_active ? "Ocultar" : "Publicar"}</button>
              <button className={btn} onClick={() => toggle(p, "featured")}>{p.featured ? "Quitar destacada" : "Destacar"}</button>
            </div>
          </Reorder.Item>
        ))}
      </Reorder.Group>
    </>
  );
}

function Badge({ on, onText, offText, warn, text }) {
  const content = text || (on ? onText : offText || onText);
  const style = warn
    ? "border-amber-400/60 text-amber-300"
    : on
    ? "border-white/60 text-white"
    : "border-white/20 text-neutral-400";
  return <span className={`text-[0.7rem] uppercase tracking-widest border px-2 py-0.5 ${style}`}>{content}</span>;
}

// ---------- Editor ----------

function PropertyEditor({ propertyId, onBack }) {
  const [form, setForm] = useState(EMPTY);
  const [property, setProperty] = useState(null);
  const [currentId, setCurrentId] = useState(propertyId);
  const [locations, setLocations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("properties/suggestions/").then((d) => setLocations(d.locations || [])).catch(() => {});
    if (propertyId) {
      apiFetch(`properties/${propertyId}/`).then((p) => {
        setProperty(p);
        setForm(fromApi(p));
      }).catch((e) => setError(e.message));
    }
  }, [propertyId]);

  const set = (name) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
  };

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
    price: form.price === "" ? 0 : Number(form.price),
    total_area: Number(form.total_area) || 0,
    covered_area: Number(form.covered_area) || 0,
    rooms: Number(form.rooms) || 0,
    bedrooms: Number(form.bedrooms) || 0,
    bathrooms: Number(form.bathrooms) || 0,
    toilettes: Number(form.toilettes) || 0,
    garages: Number(form.garages) || 0,
    age_years: Number(form.age_years) || 0,
  });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const saved = currentId
        ? await apiFetch(`properties/${currentId}/`, { method: "PATCH", body: payload() })
        : await apiFetch("properties/", { method: "POST", body: payload() });
      setProperty(saved);
      setCurrentId(saved.id);
      setForm(fromApi(saved));
      setMessage(currentId ? "Cambios guardados." : "Propiedad creada. Ahora podés subir las fotos.");
    } catch (err) {
      setError(err.data ? describeErrors(err.data) : err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("¿Borrar esta propiedad y todas sus fotos? No se puede deshacer.")) return;
    try {
      await apiFetch(`properties/${currentId}/`, { method: "DELETE" });
      onBack();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <button onClick={onBack} className="mb-8 text-xs uppercase tracking-widest text-neutral-400 hover:text-white">← Volver al listado</button>

      <h1 className="mb-2" style={{ fontFamily: "Lora, serif", fontSize: "clamp(2rem, 4vw, 2.8rem)" }}>
        {currentId ? "Editar propiedad" : "Nueva propiedad"}
      </h1>

      {property?.warnings?.length > 0 && (
        <div className="border border-amber-400/40 p-4 my-6">
          <p style={label} className="uppercase mb-2 text-amber-300">Sugerencias para completar la ficha</p>
          <ul className="list-disc pl-5 text-sm text-neutral-300 space-y-1">
            {property.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}

      <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mt-8">
        <div className="md:col-span-2 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <label style={label} className="uppercase">Título</label>
            <button type="button" onClick={sugerirTitulo} className="text-xs uppercase tracking-widest underline underline-offset-4 hover:opacity-60">Sugerir título</button>
          </div>
          <input className={inputClass} value={form.title} onChange={set("title")} required maxLength={255} />
        </div>

        <Field label="Tipo de inmueble">
          <select className={inputClass} value={form.property_type} onChange={set("property_type")} style={{ backgroundColor: COLORS.bg }}>
            {TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </Field>
        <Field label="Operación">
          <select className={inputClass} value={form.operation_type} onChange={set("operation_type")} style={{ backgroundColor: COLORS.bg }}>
            <option value="SALE">Venta</option>
            <option value="RENT">Alquiler</option>
          </select>
        </Field>

        <Field label="Ubicación / barrio">
          <input className={inputClass} list="ubicaciones" value={form.location} onChange={set("location")} required />
          <datalist id="ubicaciones">
            {locations.map((l) => <option key={l} value={l} />)}
          </datalist>
        </Field>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Moneda">
            <select className={inputClass} value={form.currency} onChange={set("currency")} style={{ backgroundColor: COLORS.bg }}>
              <option value="USD">USD</option>
              <option value="ARS">ARS</option>
            </select>
          </Field>
          <div className="col-span-2">
            <Field label="Precio">
              <input type="number" min="0" className={inputClass} value={form.price} onChange={set("price")} required />
            </Field>
          </div>
        </div>

        <NumberField label="M² totales" value={form.total_area} onChange={set("total_area")} />
        <NumberField label="M² cubiertos" value={form.covered_area} onChange={set("covered_area")} />
        <NumberField label="Ambientes" value={form.rooms} onChange={set("rooms")} />
        <NumberField label="Dormitorios" value={form.bedrooms} onChange={set("bedrooms")} />
        <NumberField label="Baños" value={form.bathrooms} onChange={set("bathrooms")} />
        <NumberField label="Toilettes" value={form.toilettes} onChange={set("toilettes")} />
        <NumberField label="Cocheras" value={form.garages} onChange={set("garages")} />

        <Field label="Estado">
          <select className={inputClass} value={form.age_status} onChange={set("age_status")} style={{ backgroundColor: COLORS.bg }}>
            <option value="CONSTRUCTION">En construcción</option>
            <option value="NEW">A estrenar</option>
            <option value="USED">Usado</option>
          </select>
        </Field>
        {form.age_status === "USED" && <NumberField label="Años de antigüedad" value={form.age_years} onChange={set("age_years")} />}

        <div className="md:col-span-2 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <label style={label} className="uppercase">Descripción</label>
            <button type="button" onClick={sugerirDescripcion} className="text-xs uppercase tracking-widest underline underline-offset-4 hover:opacity-60">Armar borrador</button>
          </div>
          <textarea rows={6} className={`${inputClass} resize-y`} value={form.description} onChange={set("description")} />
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

        {error && <p className="md:col-span-2 text-red-400 text-sm">{error}</p>}
        {message && <p className="md:col-span-2 text-emerald-300 text-sm">{message}</p>}

        <div className="md:col-span-2 flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex gap-4">
            <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Guardando…" : currentId ? "Guardar cambios" : "Crear propiedad"}</button>
          </div>
          {currentId && <button type="button" onClick={remove} className="text-xs uppercase tracking-widest text-red-400 hover:text-red-300">Borrar propiedad</button>}
        </div>
      </form>

      {currentId && property && (
        <PhotoManager
          propertyId={currentId}
          initialImages={property.images || []}
          onChange={() => {
            apiFetch(`properties/${currentId}/`).then((p) => setProperty(p)).catch(() => {});
          }}
        />
      )}
    </>
  );
}

function Field({ label: text, children }) {
  return (
    <div className="flex flex-col gap-2">
      <label style={label} className="uppercase">{text}</label>
      {children}
    </div>
  );
}

function NumberField({ label: text, value, onChange }) {
  return (
    <Field label={text}>
      <input type="number" min="0" step="any" className={inputClass} value={value} onChange={onChange} />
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

// ---------- Fotos ----------

function PhotoManager({ propertyId, initialImages, onChange }) {
  const [images, setImages] = useState(initialImages);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const latest = useRef(initialImages);
  const inputRef = useRef(null);

  const upload = async (files) => {
    const lista = Array.from(files || []);
    if (lista.length === 0) return;
    setUploading(true);
    setError("");
    const errores = [];
    let subidas = 0;
    try {
      // Se achican en el navegador y se mandan en tandas chicas (límite de Vercel).
      const listas = await Promise.all(lista.map(shrinkImage));
      const tandas = batchFiles(listas);
      for (let i = 0; i < tandas.length; i++) {
        setInfo(`Subiendo tanda ${i + 1} de ${tandas.length}…`);
        const body = new FormData();
        tandas[i].forEach((f) => body.append("images", f));
        const res = await apiFetch(`properties/${propertyId}/images/`, { method: "POST", body }).catch((err) => ({
          creadas: [],
          errores: [{ archivo: `tanda ${i + 1}`, error: err.message }],
        }));
        subidas += res.creadas.length;
        latest.current = [...latest.current, ...res.creadas];
        setImages(latest.current);
        errores.push(...(res.errores || []));
      }
      setInfo(`${subidas} foto${subidas === 1 ? "" : "s"} subida${subidas === 1 ? "" : "s"}.`);
      if (errores.length) setError(errores.map((e) => `${e.archivo}: ${e.error}`).join(" · "));
      onChange();
    } catch (err) {
      setError(err.message);
      setInfo("");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const onReorder = (next) => {
    latest.current = next;
    setImages(next);
  };

  const saveOrder = async () => {
    try {
      await apiFetch(`properties/${propertyId}/images/reorder/`, {
        method: "POST",
        body: { ids: latest.current.map((f) => f.id) },
      });
      setInfo("Orden de fotos guardado. La primera es la portada.");
      onChange();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (foto) => {
    if (!window.confirm("¿Borrar esta foto?")) return;
    try {
      await apiFetch(`images/${foto.id}/`, { method: "DELETE" });
      const nuevas = latest.current.filter((f) => f.id !== foto.id);
      latest.current = nuevas;
      setImages(nuevas);
      onChange();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="mt-16 border-t border-white/10 pt-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <p style={label} className="uppercase mb-2">Fotos</p>
          <h2 style={{ fontFamily: "Lora, serif", fontSize: "1.8rem" }}>Galería</h2>
          <p className="text-neutral-400 text-sm mt-2">Podés elegir varias fotos a la vez. Arrastrá para ordenar; la primera es la portada.</p>
        </div>
        <label className={`${btnPrimary} cursor-pointer text-center ${uploading ? "opacity-40 pointer-events-none" : ""}`}>
          {uploading ? "Subiendo…" : "Subir fotos"}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => upload(e.target.files)}
          />
        </label>
      </div>

      {info && <p className="text-emerald-300 text-sm mb-4">{info}</p>}
      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

      {images.length === 0 ? (
        <div className="border border-dashed border-white/20 p-10 text-center text-neutral-400 text-sm">
          Todavía no hay fotos. Subí las de la propiedad.
        </div>
      ) : (
        <Reorder.Group axis="x" values={images} onReorder={onReorder} className="flex gap-4 overflow-x-auto pb-4">
          {images.map((foto, idx) => (
            <Reorder.Item
              key={foto.id}
              value={foto}
              onDragEnd={saveOrder}
              className="relative shrink-0 w-44 sm:w-52 border border-white/10 bg-neutral-950 cursor-grab active:cursor-grabbing select-none"
            >
              <div className="relative overflow-hidden" style={{ aspectRatio: "4/3" }}>
                <img src={foto.image} alt="" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                {idx === 0 && (
                  <span className="absolute top-2 left-2 bg-white text-black text-[0.65rem] uppercase tracking-widest px-2 py-1">Portada</span>
                )}
              </div>
              <div className="flex items-center justify-between p-2 text-xs text-neutral-400">
                <span>Posición {idx + 1}</span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => remove(foto)}
                  className="uppercase tracking-widest hover:text-red-400"
                >
                  Borrar
                </button>
              </div>
            </Reorder.Item>
          ))}
        </Reorder.Group>
      )}

      <p className="text-xs text-neutral-500 mt-4">
        Las fotos se achican automáticamente al subirlas. Máximo 30 por tanda. Formatos: JPG, PNG o WEBP.
      </p>
    </section>
  );
}

