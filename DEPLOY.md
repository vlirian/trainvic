# Desplegar trainvic

La app usa **better-sqlite3** (SQLite en un archivo local), así que necesita un
**servidor Node con disco persistente**: Railway, Render, Fly.io o un VPS.
No funciona en Vercel/Netlify (serverless: el disco es efímero y se perderían
los datos).

El repo ya incluye configuración lista para cada host: `railway.json`,
`render.yaml` y `fly.toml` (más el `Dockerfile`). El host hace el health check
en `/api/health`, que está exento del gate de contraseña.

## Antes de empezar

- El acceso está protegido por contraseña (Basic Auth). **Define `APP_PASSWORD`**
  en el host; si lo dejas vacío, la app queda pública.
- La base de datos vive en `TRAINVIC_DATA_DIR` (por defecto `/data` en el
  contenedor). Monta ahí un **volumen persistente** o perderás los datos al
  reiniciar.
- Empieza con una base de datos **vacía**: importarás/sincronizarás tus
  actividades desde la app ya desplegada. Los paneles basados en localStorage
  (peso, nutrición, reto, plan) viven en tu navegador.

## Variables de entorno

| Variable | Para qué | Ejemplo |
|---|---|---|
| `APP_PASSWORD` | Contraseña de acceso (obligatoria en prod) | `una-clave-larga` |
| `APP_USERNAME` | Usuario del Basic Auth (opcional) | `victor` |
| `APP_URL` | URL pública | `https://trainvic.up.railway.app` |
| `TRAINVIC_DATA_DIR` | Carpeta del volumen para la DB | `/data` |
| `STRAVA_CLIENT_ID` / `STRAVA_CLIENT_SECRET` | Strava | — |
| `STRAVA_REDIRECT_URI` | Callback de Strava (opcional si usas `APP_URL`) | `https://.../api/strava/callback` |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Mapas (opcional) | — |
| `GARMIN_SEGMENTS_TOKEN` | Segmentos Garmin (opcional) | — |

Tras desplegar, en tu app de Strava (https://www.strava.com/settings/api)
pon como **Authorization Callback Domain** el dominio nuevo.

## Railway (recomendado, más simple)

1. Sube el repo a GitHub (rama actual) y crea un proyecto en railway.app → *Deploy from GitHub*.
2. Railway detecta el `Dockerfile` automáticamente.
3. En *Variables*, añade las de la tabla (al menos `APP_PASSWORD` y `APP_URL`).
4. En *Settings → Volumes*, crea un volumen montado en `/data`.
5. Deploy. Abre la URL, introduce usuario/contraseña y listo.

## Render

1. New → *Web Service* desde el repo. Runtime: **Docker**.
2. Añade un **Disk** montado en `/data` (1 GB sobra).
3. Variables de entorno como en la tabla.
4. Deploy.

## Fly.io

1. `fly launch` (detecta el Dockerfile, no despliegues aún).
2. `fly volumes create trainvic_data --size 1`
3. En `fly.toml` monta el volumen en `/data`:
   ```toml
   [mounts]
     source = "trainvic_data"
     destination = "/data"
   ```
4. `fly secrets set APP_PASSWORD=... APP_URL=https://tu-app.fly.dev STRAVA_CLIENT_ID=... STRAVA_CLIENT_SECRET=...`
5. `fly deploy`

## Probar la imagen en local (opcional)

```bash
docker build -t trainvic .
docker run -p 3000:3000 -e APP_PASSWORD=test -v trainvic_data:/data trainvic
```
