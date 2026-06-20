"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import styles from "./garmin-export-panel.module.css";
import { formatDistance, formatDuration } from "@/lib/format";

type GarminSegmentItem = {
  id: string;
  name: string;
  bestDurationSeconds: number | null;
  latestDurationSeconds: number | null;
  distanceMeters: number | null;
  elevationGainMeters: number | null;
};

type GarminSegmentsResponse =
  | {
      ok: true;
      count: number;
      generatedAt: string;
      segments: GarminSegmentItem[];
    }
  | {
      error?: string;
    };

const BASE_URL_STORAGE_KEY = "loveleo-garmin-export-base-url";
const TOKEN_STORAGE_KEY = "loveleo-garmin-export-token";
const DEVICE_STORAGE_KEY = "loveleo-garmin-export-device";
const INSTALL_STATE_STORAGE_KEY = "loveleo-garmin-install-state";
const DEVICE_OPTIONS = [
  { value: "edge850", label: "Edge 850" },
  { value: "edge840", label: "Edge 840" },
  { value: "edge830", label: "Edge 830" },
  { value: "edge530", label: "Edge 530" },
  { value: "edge1040", label: "Edge 1040" },
  { value: "edge1050", label: "Edge 1050" },
  { value: "edgeexplore2", label: "Edge Explore 2" },
] as const;
type GuideMethod = "script" | "usb" | "openmtp" | "troubleshoot";

type GarminInstallState = {
  lastVerifiedUrl: string;
  downloadedDevices: string[];
  configuredDevices: string[];
  installedDevices: string[];
  addedFieldDevices: string[];
};

const DEFAULT_INSTALL_STATE: GarminInstallState = {
  lastVerifiedUrl: "",
  downloadedDevices: [],
  configuredDevices: [],
  installedDevices: [],
  addedFieldDevices: [],
};

function buildEndpointUrl(baseUrl: string, token: string): string {
  const cleanBase = baseUrl.trim();
  if (!cleanBase) {
    return "";
  }

  try {
    const url = new URL(cleanBase);
    if (token.trim()) {
      url.searchParams.set("token", token.trim());
    } else {
      url.searchParams.delete("token");
    }
    return url.toString();
  } catch {
    return cleanBase;
  }
}

function looksLocalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "0.0.0.0"
    );
  } catch {
    return false;
  }
}

function buildDefaultBaseUrl(): string {
  if (typeof window === "undefined") {
    return "";
  }

  return `${window.location.origin}/api/garmin/segments`;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function readInstallState(): GarminInstallState {
  if (typeof window === "undefined") {
    return DEFAULT_INSTALL_STATE;
  }

  try {
    const raw = window.localStorage.getItem(INSTALL_STATE_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_INSTALL_STATE;
    }

    const parsed = JSON.parse(raw) as Partial<GarminInstallState>;
    return {
      lastVerifiedUrl: typeof parsed.lastVerifiedUrl === "string" ? parsed.lastVerifiedUrl : "",
      downloadedDevices: Array.isArray(parsed.downloadedDevices) ? parsed.downloadedDevices : [],
      configuredDevices: Array.isArray(parsed.configuredDevices) ? parsed.configuredDevices : [],
      installedDevices: Array.isArray(parsed.installedDevices) ? parsed.installedDevices : [],
      addedFieldDevices: Array.isArray(parsed.addedFieldDevices) ? parsed.addedFieldDevices : [],
    };
  } catch {
    return DEFAULT_INSTALL_STATE;
  }
}

export function GarminExportPanel() {
  const [baseUrl, setBaseUrl] = useState("");
  const [token, setToken] = useState("");
  const [selectedDevice, setSelectedDevice] = useState<(typeof DEVICE_OPTIONS)[number]["value"]>("edge850");
  const [selectedGuideMethod, setSelectedGuideMethod] = useState<GuideMethod>("script");
  const [isChecking, setIsChecking] = useState(false);
  const [installState, setInstallState] = useState<GarminInstallState>(DEFAULT_INSTALL_STATE);
  const [feedback, setFeedback] = useState(
    "Prepara aquí la URL que leerá tu Edge 850 desde la app Connect IQ.",
  );
  const [checkResult, setCheckResult] = useState<{
    count: number;
    generatedAt: string;
    sample: GarminSegmentItem[];
  } | null>(null);

  useEffect(() => {
    const fallback = buildDefaultBaseUrl();
    const storedBaseUrl = window.localStorage.getItem(BASE_URL_STORAGE_KEY)?.trim();
    const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY)?.trim() ?? "";
    const storedDevice = window.localStorage.getItem(DEVICE_STORAGE_KEY)?.trim() ?? "edge850";

    setBaseUrl(storedBaseUrl && storedBaseUrl.length > 0 ? storedBaseUrl : fallback);
    setToken(storedToken);
    setSelectedDevice(
      DEVICE_OPTIONS.some((option) => option.value === storedDevice)
        ? (storedDevice as (typeof DEVICE_OPTIONS)[number]["value"])
        : "edge850",
    );
    setInstallState(readInstallState());
  }, []);

  useEffect(() => {
    if (!baseUrl) {
      return;
    }
    window.localStorage.setItem(BASE_URL_STORAGE_KEY, baseUrl);
  }, [baseUrl]);

  useEffect(() => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }, [token]);

  useEffect(() => {
    window.localStorage.setItem(DEVICE_STORAGE_KEY, selectedDevice);
  }, [selectedDevice]);

  useEffect(() => {
    window.localStorage.setItem(INSTALL_STATE_STORAGE_KEY, JSON.stringify(installState));
  }, [installState]);

  const finalUrl = useMemo(() => buildEndpointUrl(baseUrl, token), [baseUrl, token]);
  const selectedDeviceLabel = useMemo(
    () => DEVICE_OPTIONS.find((device) => device.value === selectedDevice)?.label ?? "Edge 850",
    [selectedDevice],
  );
  const downloadUrl = useMemo(
    () => `/api/garmin/prg?device=${encodeURIComponent(selectedDevice)}`,
    [selectedDevice],
  );
  const installCommand = useMemo(
    () => `./scripts/install-garmin-segments.sh ${selectedDevice}`,
    [selectedDevice],
  );
  const prgFileName = useMemo(
    () => `TrainvicSegments-${selectedDevice}.prg`,
    [selectedDevice],
  );
  const deviceDestinationPath = useMemo(() => "GARMIN/Apps/TrainvicSegments.prg", []);
  const connectIqSnippet = useMemo(() => {
    const lines = [
      `const API_BASE_URL = "${baseUrl || "https://tu-dominio.com/api/garmin/segments"}";`,
      `const API_TOKEN = "${token}";`,
    ];
    return lines.join("\n");
  }, [baseUrl, token]);
  const qrUrl = useMemo(() => {
    if (!finalUrl) {
      return "";
    }
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(finalUrl)}`;
  }, [finalUrl]);
  const localWarning = useMemo(() => looksLocalUrl(baseUrl), [baseUrl]);
  const hasValidEndpointUrl = useMemo(() => isHttpUrl(finalUrl), [finalUrl]);
  const endpointVerified = installState.lastVerifiedUrl === finalUrl && finalUrl.length > 0;
  const downloadedForDevice = installState.downloadedDevices.includes(selectedDevice);
  const configuredForDevice = installState.configuredDevices.includes(selectedDevice);
  const installedForDevice = installState.installedDevices.includes(selectedDevice);
  const addedFieldForDevice = installState.addedFieldDevices.includes(selectedDevice);

  const toggleDeviceState = useCallback(
    (key: "downloadedDevices" | "configuredDevices" | "installedDevices" | "addedFieldDevices") => {
      setInstallState((current) => {
        const list = current[key];
        const exists = list.includes(selectedDevice);

        return {
          ...current,
          [key]: exists
            ? list.filter((device) => device !== selectedDevice)
            : [...list, selectedDevice],
        };
      });
    },
    [selectedDevice],
  );

  const assistantSteps = useMemo(
    () => [
      {
        id: "url",
        label: "Endpoint listo",
        description: hasValidEndpointUrl
          ? finalUrl
          : "Usa una URL http/https válida accesible desde tu móvil o red local.",
        done: hasValidEndpointUrl,
        manual: false,
      },
      {
        id: "verify",
        label: "Endpoint comprobado",
        description: endpointVerified
          ? checkResult
            ? `${checkResult.count} segmento(s) detectado(s) y listos para Garmin.`
            : "La URL actual ya fue validada."
          : "Pulsa “Probar endpoint” para validar que el JSON responde bien.",
        done: endpointVerified,
        manual: false,
      },
      {
        id: "download",
        label: "PRG descargado",
        description: `${prgFileName} preparado para ${selectedDeviceLabel}.`,
        done: downloadedForDevice,
        manual: true,
        onToggle: () => toggleDeviceState("downloadedDevices"),
      },
      {
        id: "ciq",
        label: "Config Connect IQ pegada",
        description: "Marca este paso cuando hayas pegado API_BASE_URL y API_TOKEN en TrainvicSegmentsApp.mc.",
        done: configuredForDevice,
        manual: true,
        onToggle: () => toggleDeviceState("configuredDevices"),
      },
      {
        id: "install",
        label: "Instalado en el Garmin",
        description: "Marca este paso cuando el PRG ya esté copiado o instalado en el Edge.",
        done: installedForDevice,
        manual: true,
        onToggle: () => toggleDeviceState("installedDevices"),
      },
      {
        id: "field",
        label: "Data field añadido",
        description: "Confirma cuando hayas añadido el campo a una pantalla de datos del perfil de actividad.",
        done: addedFieldForDevice,
        manual: true,
        onToggle: () => toggleDeviceState("addedFieldDevices"),
      },
    ],
    [
      addedFieldForDevice,
      checkResult,
      configuredForDevice,
      downloadedForDevice,
      endpointVerified,
      finalUrl,
      hasValidEndpointUrl,
      installedForDevice,
      prgFileName,
      selectedDeviceLabel,
      toggleDeviceState,
    ],
  );
  const completedSteps = assistantSteps.filter((step) => step.done).length;
  const progressPercent = Math.round((completedSteps / assistantSteps.length) * 100);
  const nextAction = useMemo(() => {
    const pending = assistantSteps.find((step) => !step.done);
    return pending ? pending.description : "Todo listo. Ya puedes usar tus segmentos en vivo durante el entrenamiento.";
  }, [assistantSteps]);
  const guideMethods = useMemo(
    () => [
      {
        id: "script" as const,
        label: "Script Mac",
        title: "Instalación automática desde terminal",
        description: `La vía más rápida si tu ${selectedDeviceLabel} aparece montado en el Mac.`,
        steps: [
          `Descarga ${prgFileName} o deja el binario generado dentro del proyecto.`,
          "Conecta el Garmin por USB y espera a que aparezca su almacenamiento.",
          `Ejecuta ${installCommand} desde la raíz del proyecto.`,
          "Expulsa el dispositivo de forma segura, reinícialo y añade el data field en una pantalla.",
        ],
        actionLabel: "Copiar comando",
        actionValue: installCommand,
        actionCopyLabel: "comando de instalación",
        footer:
          "Si el script compila pero no detecta el dispositivo, pasa al método USB/MTP y copia el PRG manualmente.",
      },
      {
        id: "usb" as const,
        label: "USB / MTP",
        title: "Copia manual del PRG en el Garmin",
        description: "Útil cuando el dispositivo se monta como almacenamiento o lo ves desde Android File Transfer.",
        steps: [
          `Descarga ${prgFileName} desde este panel.`,
          "Abre el almacenamiento del Garmin y entra en la carpeta GARMIN/Apps.",
          `Copia el archivo como ${deviceDestinationPath}.`,
          "Desconecta el Garmin, reinícialo y revisa en pantallas de datos Connect IQ.",
        ],
        actionLabel: "Copiar ruta destino",
        actionValue: deviceDestinationPath,
        actionCopyLabel: "ruta destino",
        footer:
          "Si al reconectar desaparece el archivo, suele indicar firma, compatibilidad o copia en carpeta incorrecta.",
      },
      {
        id: "openmtp" as const,
        label: "OpenMTP",
        title: "Instalación con OpenMTP o Android File Transfer",
        description: "Recomendado en Mac si Finder no monta bien el Edge pero el dispositivo sí expone MTP.",
        steps: [
          "Abre OpenMTP y selecciona el Garmin cuando aparezca en la barra lateral.",
          "Navega hasta GARMIN/Apps o GARMIN/APPS según el dispositivo.",
          `Arrastra ${prgFileName} y renómbralo a TrainvicSegments.prg si fuese necesario.`,
          "Cierra OpenMTP, desconecta con seguridad y reinicia el Edge para que indexe la app.",
        ],
        actionLabel: "Copiar nombre PRG",
        actionValue: "TrainvicSegments.prg",
        actionCopyLabel: "nombre PRG",
        footer:
          "Si OpenMTP no detecta el Edge, cambia el cable USB o prueba otro puerto antes de repetir la copia.",
      },
      {
        id: "troubleshoot" as const,
        label: "Problemas",
        title: "Qué revisar si no aparece en el Garmin",
        description: "Checklist rápido para cuando el archivo se copia pero la app no sale en Connect IQ.",
        steps: [
          "Asegúrate de usar el PRG del modelo correcto y no uno de otro Edge.",
          "Comprueba que el archivo final se llama exactamente TrainvicSegments.prg.",
          "Copia el PRG dentro de GARMIN/Apps o GARMIN/APPS, no en NewFiles ni en Downloads.",
          "Tras copiar, expulsa el dispositivo y reinícialo por completo antes de comprobar pantallas de datos.",
        ],
        actionLabel: "Copiar checklist",
        actionValue:
          "1. Modelo correcto\n2. Nombre TrainvicSegments.prg\n3. Carpeta GARMIN/Apps\n4. Reinicio completo",
        actionCopyLabel: "checklist de diagnóstico",
        footer:
          "Garmin Express puede ayudar a reconocer el dispositivo, pero la instalación manual del PRG sigue haciéndose por almacenamiento/MTP.",
      },
    ],
    [deviceDestinationPath, installCommand, prgFileName, selectedDeviceLabel],
  );
  const activeGuide = guideMethods.find((method) => method.id === selectedGuideMethod) ?? guideMethods[0];

  useEffect(() => {
    if (installState.lastVerifiedUrl && finalUrl !== installState.lastVerifiedUrl) {
      setCheckResult(null);
    }
  }, [finalUrl, installState.lastVerifiedUrl]);

  async function copyValue(value: string, label: string) {
    if (!value) {
      setFeedback(`No hay ${label.toLowerCase()} para copiar todavía.`);
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setFeedback(`${label} copiada al portapapeles.`);
    } catch {
      setFeedback(`No se pudo copiar ${label.toLowerCase()}.`);
    }
  }

  async function testEndpoint() {
    if (!finalUrl) {
      setFeedback("Pon primero una URL válida para probar la exportación.");
      return;
    }

    setIsChecking(true);
    setFeedback("Comprobando endpoint de segmentos para Garmin...");

    try {
      const response = await fetch(finalUrl, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as GarminSegmentsResponse | null;

      if (!response.ok || !payload || !("ok" in payload) || payload.ok !== true) {
        setCheckResult(null);
        setFeedback(
          payload && "error" in payload
            ? payload.error ?? "No se pudo validar el endpoint."
            : "No se pudo validar el endpoint.",
        );
        return;
      }

      setCheckResult({
        count: payload.count,
        generatedAt: payload.generatedAt,
        sample: payload.segments.slice(0, 3),
      });
      setInstallState((current) => ({
        ...current,
        lastVerifiedUrl: finalUrl,
      }));
      setFeedback(`Endpoint correcto. ${payload.count} segmento(s) listos para Garmin.`);
    } catch {
      setCheckResult(null);
      setFeedback(
        "No se pudo comprobar la URL. Si usas otro dominio o localhost, revisa que sea accesible desde fuera.",
      );
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{selectedDeviceLabel}</p>
          <h3>Exportar segmentos personalizados</h3>
        </div>
        <div className={styles.statusChips}>
          <span className={styles.chip}>Data field Connect IQ</span>
          <span className={styles.chip}>Endpoint JSON en vivo</span>
        </div>
      </div>

      <p className={styles.copy}>
        La app Garmin de este proyecto lee tus segmentos personalizados desde esta URL. Aquí la
        dejas preparada, la validas y la copias con el formato correcto.
      </p>

      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={styles.grid}>
            <label className={styles.field}>
              <span>URL base del endpoint</span>
              <input
                type="text"
                className={styles.input}
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.currentTarget.value)}
                placeholder="https://tu-dominio.com/api/garmin/segments"
              />
            </label>

            <label className={styles.field}>
              <span>Token opcional</span>
              <input
                type="text"
                className={styles.input}
                value={token}
                onChange={(event) => setToken(event.currentTarget.value)}
                placeholder="GARMIN_SEGMENTS_TOKEN"
              />
            </label>

            <label className={styles.field}>
              <span>Dispositivo Garmin</span>
              <select
                className={styles.input}
                value={selectedDevice}
                onChange={(event) =>
                  setSelectedDevice(event.currentTarget.value as (typeof DEVICE_OPTIONS)[number]["value"])
                }
              >
                {DEVICE_OPTIONS.map((device) => (
                  <option key={device.value} value={device.value}>
                    {device.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {localWarning ? (
            <div className={styles.warning}>
              <strong>Atención:</strong> `localhost` no le servirá al móvil Garmin Connect. Usa una
              URL pública o la IP local real de tu Mac en la misma Wi-Fi.
            </div>
          ) : null}

          <div className={styles.actions}>
            <button type="button" className={styles.primaryButton} onClick={() => void testEndpoint()}>
              {isChecking ? "Comprobando..." : "Probar endpoint"}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => void copyValue(finalUrl, "URL final")}
            >
              Copiar URL final
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => {
                if (finalUrl) {
                  window.open(finalUrl, "_blank", "noopener,noreferrer");
                }
              }}
            >
              Abrir JSON
            </button>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => {
                setBaseUrl(buildDefaultBaseUrl());
                setInstallState((current) => ({
                  ...current,
                  lastVerifiedUrl: "",
                }));
                setFeedback("Se ha restaurado la URL actual de esta web.");
              }}
            >
              Usar URL actual
            </button>
            <a
              href={downloadUrl}
              className={styles.secondaryButton}
              download={prgFileName}
              onClick={() => {
                setInstallState((current) => ({
                  ...current,
                  downloadedDevices: current.downloadedDevices.includes(selectedDevice)
                    ? current.downloadedDevices
                    : [...current.downloadedDevices, selectedDevice],
                }));
                setFeedback(`Descargando ${prgFileName} para ${selectedDeviceLabel}.`);
              }}
            >
              Descargar .prg
            </a>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => void copyValue(installCommand, "comando de instalación")}
            >
              Copiar comando
            </button>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => void copyValue(connectIqSnippet, "bloque Connect IQ")}
            >
              Copiar bloque CIQ
            </button>
          </div>

          <div className={styles.assistantCard}>
            <div className={styles.assistantHeader}>
              <div>
                <span className={styles.assistantEyebrow}>Asistente de instalación</span>
                <h4>Checklist Garmin para {selectedDeviceLabel}</h4>
              </div>
              <div className={styles.progressMeta}>
                <strong>{completedSteps}/{assistantSteps.length}</strong>
                <span>{progressPercent}% completado</span>
              </div>
            </div>

            <div className={styles.progressTrack} aria-hidden="true">
              <span className={styles.progressBar} style={{ width: `${progressPercent}%` }} />
            </div>

            <p className={styles.nextAction}>
              <strong>Siguiente paso:</strong> {nextAction}
            </p>

            <div className={styles.stepList}>
              {assistantSteps.map((step, index) => (
                <article
                  key={step.id}
                  className={`${styles.stepCard} ${step.done ? styles.stepCardDone : ""}`}
                >
                  <div className={styles.stepStatus} aria-hidden="true">
                    {step.done ? "✓" : index + 1}
                  </div>
                  <div className={styles.stepBody}>
                    <strong>{step.label}</strong>
                    <small>{step.description}</small>
                  </div>
                  {step.manual ? (
                    <button
                      type="button"
                      className={`${styles.stepToggle} ${step.done ? styles.stepToggleDone : ""}`}
                      onClick={step.onToggle}
                    >
                      {step.done ? "Hecho" : "Marcar"}
                    </button>
                  ) : (
                    <span className={`${styles.autoTag} ${step.done ? styles.autoTagDone : ""}`}>
                      {step.done ? "Auto OK" : "Auto"}
                    </span>
                  )}
                </article>
              ))}
            </div>
          </div>

          <div className={styles.guideCard}>
            <div className={styles.guideHeader}>
              <div>
                <span className={styles.guideEyebrow}>Guia de instalacion</span>
                <h4>Como llevarlo a tu {selectedDeviceLabel}</h4>
              </div>
              <button
                type="button"
                className={styles.guideAction}
                onClick={() => void copyValue(activeGuide.actionValue, activeGuide.actionCopyLabel)}
              >
                {activeGuide.actionLabel}
              </button>
            </div>

            <div className={styles.guideTabs} role="tablist" aria-label="Metodos de instalacion Garmin">
              {guideMethods.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedGuideMethod === method.id}
                  className={`${styles.guideTab} ${
                    selectedGuideMethod === method.id ? styles.guideTabActive : ""
                  }`}
                  onClick={() => setSelectedGuideMethod(method.id)}
                >
                  {method.label}
                </button>
              ))}
            </div>

            <div className={styles.guidePanel} role="tabpanel">
              <div className={styles.guideLead}>
                <strong>{activeGuide.title}</strong>
                <p>{activeGuide.description}</p>
              </div>

              <ol className={styles.guideSteps}>
                {activeGuide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>

              <div className={styles.guideMeta}>
                <article className={styles.guideMetaCard}>
                  <span>Archivo</span>
                  <code>{prgFileName}</code>
                </article>
                <article className={styles.guideMetaCard}>
                  <span>Destino</span>
                  <code>{deviceDestinationPath}</code>
                </article>
                <article className={styles.guideMetaCard}>
                  <span>Modelo activo</span>
                  <code>{selectedDeviceLabel}</code>
                </article>
              </div>

              <p className={styles.guideFooter}>{activeGuide.footer}</p>
            </div>
          </div>

          <div className={styles.codeBlocks}>
            <article className={styles.codeCard}>
              <span>API_BASE_URL</span>
              <code>{baseUrl || "https://tu-dominio.com/api/garmin/segments"}</code>
            </article>
            <article className={styles.codeCard}>
              <span>API_TOKEN</span>
              <code>{token || "(vacío si no usas token)"}</code>
            </article>
            <article className={styles.codeCard}>
              <span>PRG listo para instalar</span>
              <code>{prgFileName}</code>
            </article>
            <article className={styles.codeCard}>
              <span>Comando en tu Mac</span>
              <code>{installCommand}</code>
            </article>
            <article className={styles.codeCard}>
              <span>Bloque Connect IQ</span>
              <code>{connectIqSnippet}</code>
            </article>
          </div>

          <p className={styles.feedback}>{feedback}</p>

          {checkResult ? (
            <div className={styles.result}>
              <div className={styles.resultStats}>
                <article>
                  <span>Segmentos detectados</span>
                  <strong>{checkResult.count}</strong>
                </article>
                <article>
                  <span>Generado</span>
                  <strong>{new Date(checkResult.generatedAt).toLocaleString("es-ES")}</strong>
                </article>
              </div>

              <div className={styles.sampleList}>
                {checkResult.sample.map((segment) => (
                  <div key={segment.id} className={styles.sampleCard}>
                    <strong>{segment.name}</strong>
                    <small>
                      {formatDistance(segment.distanceMeters)} ·{" "}
                      {segment.elevationGainMeters
                        ? `${Math.round(segment.elevationGainMeters)} m+`
                        : "Sin desnivel"}{" "}
                      · PB {formatDuration(segment.bestDurationSeconds)}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className={styles.side}>
          <div className={styles.qrCard}>
            <p className={styles.sideTitle}>QR de referencia</p>
            {qrUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="QR del endpoint Garmin" className={styles.qrImage} />
                <small>
                  Útil para revisar la URL en el móvil. La app Garmin no escanea el QR directamente,
                  pero te sirve para verificarla rápido.
                </small>
              </>
            ) : (
              <small>Introduce una URL válida para generar el QR.</small>
            )}
          </div>

          <div className={styles.stepsCard}>
            <p className={styles.sideTitle}>Pasos rápidos</p>
            <ol className={styles.steps}>
              <li>
                Copia <code>API_BASE_URL</code> y <code>API_TOKEN</code>.
              </li>
              <li>
                Edita la app Garmin en{" "}
                <code>garmin/connectiq/trainvic-segments/source/TrainvicSegmentsApp.mc</code>.
              </li>
              <li>
                Descarga o instala <code>{prgFileName}</code> para tu {selectedDeviceLabel}.
              </li>
              <li>Añade el data field a una pantalla de datos y sal a entrenar.</li>
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
