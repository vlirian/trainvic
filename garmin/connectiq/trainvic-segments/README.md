# Trainvic Segments (Garmin Connect IQ)

Campo de datos para Garmin que muestra en vivo:
- segmento más cercano (inicio),
- segmento activo,
- distancia al final del segmento,
- referencia de mejor tiempo (PB).

## 1) Backend en Trainvic

Ya está incluido el endpoint:
- `GET /api/garmin/segments`

Formato de respuesta:
- `segments[]` con `start/end` (lat/lon), `bestDurationSeconds`, `latestDurationSeconds`.

Si configuras `GARMIN_SEGMENTS_TOKEN` en `.env.local`, el endpoint pedirá token:
- query `?token=...`
- o header `x-trainvic-token`

## 2) Configuración en el proyecto Connect IQ

Edita:
- `source/TrainvicSegmentsApp.mc`

Constantes:
- `API_BASE_URL`: URL de tu servidor Trainvic accesible desde el móvil Garmin Connect.
- `API_TOKEN`: token si activaste `GARMIN_SEGMENTS_TOKEN`.

Ejemplo:
- `API_BASE_URL = "https://tu-dominio.com/api/garmin/segments"`
- `API_TOKEN = "tu_token_seguro"`

## 3) Compilar

Con Connect IQ SDK instalado:

```bash
monkeyc -f monkey.jungle -o bin/TrainvicSegments.prg -d fenix7
```

## 3.1) Instalación automática (recomendada)

Desde la raíz de este repo:

```bash
./scripts/install-garmin-segments.sh edge840
```

Este script:
- compila el data field,
- detecta el Garmin montado por USB,
- copia el `.prg` a la carpeta `Apps`.

Si no detecta el dispositivo, te deja el `.prg` compilado y te indica cómo copiarlo.

## 4) Probar en simulador

```bash
connectiq
```

Luego carga `bin/TrainvicSegments.prg` en el simulador.

## 5) Instalar en dispositivo

Puedes instalar el `.prg` desde el SDK / Express o generar paquete final para publicación.

## Notas

- Esta primera versión es un MVP funcional para segmentos personalizados de Trainvic.
- Siguiente mejora recomendada: lógica de “snap” más robusta por rumbo/velocidad y pantalla específica por tipo de dispositivo (Fenix/Edge).
