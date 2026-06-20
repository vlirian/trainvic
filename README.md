## Trainvic

App personal para importar y sincronizar entrenamientos de Garmin y Strava.

## Arranque

Instala dependencias y arranca el servidor:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Strava

1. Crea una app en [Strava Developers](https://developers.strava.com/docs/getting-started/).
2. Usa como callback `http://localhost:3000/api/strava/callback`.
3. Crea `.env.local` a partir de `.env.example`.
4. Rellena `STRAVA_CLIENT_ID` y `STRAVA_CLIENT_SECRET`.
5. Reinicia `npm run dev`.

Variables:

```bash
APP_URL=http://localhost:3000
STRAVA_CLIENT_ID=tu_client_id
STRAVA_CLIENT_SECRET=tu_client_secret
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=tu_api_key_de_google_maps
```

## Google Maps

1. Crea una API key en Google Cloud con **Maps JavaScript API** habilitada.
2. Añade `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` en `.env.local`.
3. Reinicia `npm run dev`.

## Qué hace ahora

- Importa `.FIT`, `.GPX` y `.TCX`.
- Conecta con Strava mediante OAuth.
- Sincroniza actividades desde Strava a SQLite local.
- Muestra dashboard, filtros y detalle por actividad.

La base local vive en `data/trainvic.sqlite`.

## Verificación

```bash
npm run lint
npm run build
```

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
