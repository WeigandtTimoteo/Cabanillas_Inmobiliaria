# Cabanillas Servicios Inmobiliarios: frontend

Sitio de Cabanillas Servicios Inmobiliarios (Córdoba, Argentina) con catálogo de propiedades y un panel de control en `/admin`.

## Stack

- React 19 + Vite
- Tailwind CSS v4
- motion (animaciones y reordenamiento con arrastre, también en celular)

## Configuración

Todo lo de contacto (WhatsApp, mail) y la URL del backend está en un solo lugar: [src/config.js](src/config.js).

La única variable de entorno es `VITE_API_URL`, la dirección base del backend sin barra final:

```
VITE_API_URL=https://cabanillas-api.vercel.app
```

En desarrollo, copiá `.env.example` a `.env.local`.

## Desarrollo

```powershell
npm install
npm run dev
```

Para ver el catálogo, la API tiene que estar corriendo (ver el README de `ci_api`, en `npm run dev` del backend).

## Panel de control (`/admin`)

- Ingreso con usuario de staff del backend.
- **Listado:** arrastrá las tarjetas para cambiar el orden de la web, publicar u ocultar, y destacar en la home.
- **Editor:** crear o editar propiedades. Incluye:
  - sugerencias de título y borrador de descripción según los datos cargados;
  - autocompletado de ubicaciones ya usadas;
  - avisos de ficha incompleta (sin fotos, descripción corta, superficie cubierta mayor a la total, etc.).
- **Fotos:** subida de varias a la vez (se achican automáticamente), arrastre para ordenar (la primera es la portada) y borrado.

## Deploy gratis en Vercel

1. Importar el repo en Vercel (framework: Vite).
2. En **Settings → Environment Variables** cargar `VITE_API_URL` con la dirección del backend.
3. Deploy. El archivo [vercel.json](vercel.json) redirige todas las rutas a `index.html`, así `/admin` funciona al recargar.
4. En el backend, agregar el dominio de Vercel a `DJANGO_CORS_ORIGINS` (ver el README de `ci_api`).
