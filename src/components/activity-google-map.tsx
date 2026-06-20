"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { RoutePoint } from "@/lib/types";
import styles from "./activity-google-map.module.css";

type GoogleMapsNamespace = {
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => {
    fitBounds: (bounds: unknown) => void;
    addListener: (
      eventName: string,
      handler: (event: { latLng?: { lat: () => number; lng: () => number } }) => void,
    ) => void;
  };
  Polyline: new (options: Record<string, unknown>) => {
    setMap: (map: unknown | null) => void;
  };
  Marker: new (options: Record<string, unknown>) => {
    setMap: (map: unknown | null) => void;
  };
  LatLngBounds: new () => { extend: (point: { lat: number; lng: number }) => void };
  SymbolPath?: {
    CIRCLE: number;
  };
};

declare global {
  interface Window {
    google?: {
      maps: GoogleMapsNamespace;
    };
  }
}

type SegmentSelection = {
  startIndex: number;
  endIndex: number;
};

type ActivityGoogleMapProps = {
  routePoints: RoutePoint[];
  title: string;
  apiKey: string | null;
  selectionMode?: boolean;
  selectedSegment?: SegmentSelection | null;
  onSelectedSegmentChange?: (selection: SegmentSelection | null) => void;
};

let googleMapsPromise: Promise<GoogleMapsNamespace> | null = null;

function loadGoogleMaps(apiKey: string): Promise<GoogleMapsNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps solo se carga en el navegador."));
  }

  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById("trainvic-google-maps-script") as
      | HTMLScriptElement
      | null;

    if (existing) {
      existing.addEventListener(
        "load",
        () => {
          if (window.google?.maps) {
            resolve(window.google.maps);
          } else {
            reject(new Error("Google Maps no se inicializo correctamente."));
          }
        },
        { once: true },
      );
      existing.addEventListener("error", () => reject(new Error("No se pudo cargar Google Maps.")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.id = "trainvic-google-maps-script";
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.addEventListener("load", () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error("Google Maps no se inicializo correctamente."));
      }
    });
    script.addEventListener("error", () => reject(new Error("No se pudo cargar Google Maps.")));
    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function haversineMeters(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const radius = 6_371_000;
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const deltaLat = toRadians(to.lat - from.lat);
  const deltaLon = toRadians(to.lng - from.lng);

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function ActivityGoogleMap({
  routePoints,
  title,
  apiKey,
  selectionMode = false,
  selectedSegment = null,
  onSelectedSegmentChange,
}: ActivityGoogleMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<{ addListener: (name: string, cb: (event: { latLng?: { lat: () => number; lng: () => number } }) => void) => void } | null>(null);
  const mapsRef = useRef<GoogleMapsNamespace | null>(null);
  const highlightPolylineRef = useRef<{ setMap: (map: unknown | null) => void } | null>(null);
  const markerRefs = useRef<Array<{ setMap: (map: unknown | null) => void }>>([]);
  const clickIndexesRef = useRef<number[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const path = useMemo(
    () =>
      routePoints
        .map((point) =>
          typeof point.lat === "number" && typeof point.lon === "number"
            ? { lat: point.lat, lng: point.lon }
            : null,
        )
        .filter((point): point is { lat: number; lng: number } => point !== null),
    [routePoints],
  );

  useEffect(() => {
    if (!apiKey || path.length < 2 || !mapRef.current) {
      return;
    }

    let cancelled = false;

    void loadGoogleMaps(apiKey)
      .then((maps) => {
        if (cancelled || !mapRef.current) {
          return;
        }

        const map = new maps.Map(mapRef.current, {
          mapTypeId: "terrain",
          disableDefaultUI: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: "greedy",
        });

        const bounds = new maps.LatLngBounds();
        path.forEach((point) => bounds.extend(point));
        map.fitBounds(bounds);

        new maps.Polyline({
          path,
          map,
          geodesic: true,
          strokeColor: "#f97316",
          strokeOpacity: 0.95,
          strokeWeight: 4,
        });

        const symbolPath = maps.SymbolPath?.CIRCLE;

        new maps.Marker({
          map,
          position: path[0],
          title: `${title} - inicio`,
          icon:
            symbolPath !== undefined
              ? {
                  path: symbolPath,
                  fillColor: "#0f766e",
                  fillOpacity: 1,
                  strokeColor: "#f8fafc",
                  strokeWeight: 1.5,
                  scale: 6,
                }
              : undefined,
        });

        new maps.Marker({
          map,
          position: path[path.length - 1],
          title: `${title} - fin`,
          icon:
            symbolPath !== undefined
              ? {
                  path: symbolPath,
                  fillColor: "#f97316",
                  fillOpacity: 1,
                  strokeColor: "#f8fafc",
                  strokeWeight: 1.5,
                  scale: 6,
                }
              : undefined,
        });

        if (selectionMode) {
          map.addListener("click", (event) => {
            const lat = event.latLng?.lat();
            const lng = event.latLng?.lng();

            if (typeof lat !== "number" || typeof lng !== "number") {
              return;
            }

            let nearestIndex = 0;
            let nearestDistance = Number.POSITIVE_INFINITY;

            for (let index = 0; index < path.length; index += 1) {
              const distance = haversineMeters({ lat, lng }, path[index]);
              if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestIndex = index;
              }
            }

            const next = [...clickIndexesRef.current, nearestIndex].slice(-2);
            clickIndexesRef.current = next;

            if (next.length === 2) {
              const [left, right] = next[0] <= next[1] ? [next[0], next[1]] : [next[1], next[0]];
              onSelectedSegmentChange?.({
                startIndex: left,
                endIndex: right,
              });
            }
          });
        }

        mapsRef.current = maps;
        mapInstanceRef.current = map;
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey, path, selectionMode, title, onSelectedSegmentChange]);

  useEffect(() => {
    if (!selectedSegment || !mapInstanceRef.current || !mapsRef.current || path.length < 2) {
      if (highlightPolylineRef.current) {
        highlightPolylineRef.current.setMap(null);
      }
      markerRefs.current.forEach((marker) => marker.setMap(null));
      markerRefs.current = [];
      highlightPolylineRef.current = null;
      return;
    }

    const start = Math.max(0, Math.min(selectedSegment.startIndex, path.length - 1));
    const end = Math.max(0, Math.min(selectedSegment.endIndex, path.length - 1));

    if (end <= start) {
      return;
    }

    const maps = mapsRef.current;
    const map = mapInstanceRef.current;
    const segmentPath = path.slice(start, end + 1);

    if (highlightPolylineRef.current) {
      highlightPolylineRef.current.setMap(null);
    }
    markerRefs.current.forEach((marker) => marker.setMap(null));
    markerRefs.current = [];

    highlightPolylineRef.current = new maps.Polyline({
      path: segmentPath,
      map,
      geodesic: true,
      strokeColor: "#22d3ee",
      strokeOpacity: 1,
      strokeWeight: 6,
    });

    const symbolPath = maps.SymbolPath?.CIRCLE;
    const startMarker = new maps.Marker({
      map,
      position: segmentPath[0],
      title: "Inicio del segmento",
      icon:
        symbolPath !== undefined
          ? {
              path: symbolPath,
              fillColor: "#22d3ee",
              fillOpacity: 1,
              strokeColor: "#f8fafc",
              strokeWeight: 1.2,
              scale: 7,
            }
          : undefined,
    });
    const endMarker = new maps.Marker({
      map,
      position: segmentPath[segmentPath.length - 1],
      title: "Fin del segmento",
      icon:
        symbolPath !== undefined
          ? {
              path: symbolPath,
              fillColor: "#06b6d4",
              fillOpacity: 1,
              strokeColor: "#f8fafc",
              strokeWeight: 1.2,
              scale: 7,
            }
          : undefined,
    });

    markerRefs.current = [startMarker, endMarker];
  }, [selectedSegment, path]);

  if (!apiKey) {
    return (
      <div className={styles.messageBox}>
        <strong>Google Maps no esta configurado.</strong>
        <p>
          Añade <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> en tu <code>.env.local</code> para ver
          el trazado real sobre mapa.
        </p>
      </div>
    );
  }

  if (path.length < 2) {
    return (
      <div className={styles.messageBox}>
        <strong>Este entreno no tiene ruta GPS suficiente.</strong>
        <p>Necesitamos al menos dos puntos para dibujar el trayecto en Google Maps.</p>
      </div>
    );
  }

  return (
    <div className={styles.mapWrap}>
      <div ref={mapRef} className={styles.mapCanvas} />
      {selectionMode ? (
        <div className={styles.selectHelp}>
          Modo seleccion activo: haz click en mapa para inicio y fin del tramo.
        </div>
      ) : null}
      {status === "loading" ? <div className={styles.overlay}>Cargando mapa...</div> : null}
      {status === "error" ? (
        <div className={styles.overlay}>No se pudo cargar Google Maps con esta configuración.</div>
      ) : null}
    </div>
  );
}
