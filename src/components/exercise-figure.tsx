"use client";

import type { MovementPattern, MuscleGroup } from "@/lib/training-plan";

import styles from "./exercise-figure.module.css";

// Iconos animados por arquetipo de movimiento. Cada figura es un esqueleto
// articulado: los huesos se animan por sus extremos (SMIL) entre dos poses,
// de modo que las articulaciones quedan siempre conectadas y la repeticion se
// lee con claridad (la sentadilla baja, el press sube, la bisagra se inclina...).

const DUR = 1.7;

// Joint con dos poses: [xInicio, yInicio, xFin, yFin].
type J = [number, number, number, number];

// Joint estatico (misma pose) y joint en movimiento.
const s = (x: number, y: number): J => [x, y, x, y];
const m = (xa: number, ya: number, xb: number, yb: number): J => [xa, ya, xb, yb];

function Anim({ attr, from, to, dur }: { attr: string; from: number; to: number; dur: number }) {
  return (
    <animate
      attributeName={attr}
      values={`${from};${to};${from}`}
      dur={`${dur}s`}
      calcMode="spline"
      keyTimes="0;0.5;1"
      keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
      repeatCount="indefinite"
    />
  );
}

function Bone({ a, b, dur = DUR }: { a: J; b: J; dur?: number }) {
  return (
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={styles.limb}>
      <Anim attr="x1" from={a[0]} to={a[2]} dur={dur} />
      <Anim attr="y1" from={a[1]} to={a[3]} dur={dur} />
      <Anim attr="x2" from={b[0]} to={b[2]} dur={dur} />
      <Anim attr="y2" from={b[1]} to={b[3]} dur={dur} />
    </line>
  );
}

function Plate({ p, r = 4.5, dur = DUR }: { p: J; r?: number; dur?: number }) {
  return (
    <circle cx={p[0]} cy={p[1]} r={r} className={styles.plate}>
      <Anim attr="cx" from={p[0]} to={p[2]} dur={dur} />
      <Anim attr="cy" from={p[1]} to={p[3]} dur={dur} />
    </circle>
  );
}

function Head({ p, r = 6, dur = DUR }: { p: J; r?: number; dur?: number }) {
  return (
    <circle cx={p[0]} cy={p[1]} r={r} className={styles.head}>
      <Anim attr="cx" from={p[0]} to={p[2]} dur={dur} />
      <Anim attr="cy" from={p[1]} to={p[3]} dur={dur} />
    </circle>
  );
}

const FLOOR = <line x1={14} y1={94} x2={86} y2={94} className={styles.floor} />;

function scene(pattern: MovementPattern) {
  switch (pattern) {
    case "press":
      // Press banca: tumbado, la barra sube y baja sobre el pecho.
      return (
        <>
          {FLOOR}
          <line x1={26} y1={74} x2={74} y2={74} className={styles.bench} />
          <line x1={34} y1={74} x2={34} y2={88} className={styles.bench} />
          <line x1={66} y1={74} x2={66} y2={88} className={styles.bench} />
          <Head p={s(22, 66)} />
          <Bone a={s(28, 67)} b={s(58, 67)} />
          <Bone a={s(58, 67)} b={s(70, 74)} />
          <Bone a={s(70, 74)} b={s(70, 88)} />
          <Bone a={s(34, 66)} b={m(40, 62, 40, 52)} />
          <Bone a={m(40, 62, 40, 52)} b={m(46, 58, 46, 36)} />
          <Plate p={m(46, 58, 46, 36)} r={5} />
        </>
      );
    case "overheadPress":
      // Press militar: de pie, la barra sube de los hombros a encima de la cabeza.
      return (
        <>
          {FLOOR}
          <Head p={s(46, 28)} />
          <Bone a={s(46, 38)} b={s(48, 62)} />
          <Bone a={s(48, 62)} b={s(43, 92)} />
          <Bone a={s(48, 62)} b={s(53, 92)} />
          <Bone a={s(46, 40)} b={m(39, 44, 45, 26)} />
          <Bone a={m(39, 44, 45, 26)} b={m(47, 40, 49, 13)} />
          <Plate p={m(47, 40, 49, 13)} r={5} />
        </>
      );
    case "row":
      // Remo: tronco inclinado, la barra se tira hacia el abdomen.
      return (
        <>
          {FLOOR}
          <Head p={s(28, 44)} />
          <Bone a={s(34, 48)} b={s(56, 58)} />
          <Bone a={s(56, 58)} b={s(58, 74)} />
          <Bone a={s(58, 74)} b={s(58, 92)} />
          <Bone a={s(36, 49)} b={m(35, 62, 44, 53)} />
          <Bone a={m(35, 62, 44, 53)} b={m(38, 74, 48, 56)} />
          <Plate p={m(38, 74, 48, 56)} />
        </>
      );
    case "pulldown":
      // Jalon: sentado, la barra baja desde arriba hasta el pecho.
      return (
        <>
          {FLOOR}
          <Head p={s(50, 34)} />
          <Bone a={s(50, 44)} b={s(50, 66)} />
          <Bone a={s(50, 66)} b={s(70, 66)} />
          <Bone a={s(70, 66)} b={s(70, 86)} />
          <Bone a={s(50, 46)} b={m(45, 30, 43, 46)} />
          <Bone a={m(45, 30, 43, 46)} b={m(50, 15, 53, 49)} />
          <Plate p={m(50, 15, 53, 49)} r={5} />
        </>
      );
    case "curl":
      // Curl: de pie, el antebrazo sube hacia el hombro.
      return (
        <>
          {FLOOR}
          <Head p={s(50, 24)} />
          <Bone a={s(50, 34)} b={s(50, 60)} />
          <Bone a={s(50, 60)} b={s(44, 92)} />
          <Bone a={s(50, 60)} b={s(56, 92)} />
          <Bone a={s(50, 36)} b={s(52, 54)} />
          <Bone a={s(52, 54)} b={m(60, 66, 58, 40)} />
          <Plate p={m(60, 66, 58, 40)} />
        </>
      );
    case "lateralRaise":
      // Elevacion lateral: de frente, los brazos suben a los lados.
      return (
        <>
          {FLOOR}
          <Head p={s(50, 24)} />
          <Bone a={s(50, 34)} b={s(50, 62)} />
          <Bone a={s(50, 62)} b={s(44, 92)} />
          <Bone a={s(50, 62)} b={s(56, 92)} />
          <Bone a={s(50, 38)} b={m(43, 50, 36, 39)} />
          <Bone a={m(43, 50, 36, 39)} b={m(40, 62, 25, 39)} />
          <Plate p={m(40, 62, 25, 39)} />
          <Bone a={s(50, 38)} b={m(57, 50, 64, 39)} />
          <Bone a={m(57, 50, 64, 39)} b={m(60, 62, 75, 39)} />
          <Plate p={m(60, 62, 75, 39)} />
        </>
      );
    case "squat":
      // Sentadilla: el cuerpo baja flexionando cadera y rodillas.
      return (
        <>
          {FLOOR}
          <Head p={m(50, 26, 47, 40)} />
          <Bone a={m(50, 36, 47, 50)} b={m(50, 60, 50, 70)} />
          <Bone a={m(50, 60, 50, 70)} b={m(50, 76, 61, 74)} />
          <Bone a={m(50, 76, 61, 74)} b={s(50, 92)} />
          <Plate p={m(50, 36, 47, 50)} r={4} />
        </>
      );
    case "hinge":
      // Peso muerto rumano: la cadera se echa atras y el tronco se inclina.
      return (
        <>
          {FLOOR}
          <Head p={m(50, 26, 72, 44)} />
          <Bone a={m(50, 36, 66, 48)} b={s(50, 60)} />
          <Bone a={s(50, 60)} b={s(50, 76)} />
          <Bone a={s(50, 76)} b={s(48, 92)} />
          <Bone a={m(50, 38, 64, 50)} b={m(56, 58, 60, 76)} />
          <Plate p={m(56, 58, 60, 76)} />
        </>
      );
    case "hipThrust":
      // Hip thrust: hombros apoyados, la cadera sube en puente.
      return (
        <>
          {FLOOR}
          <line x1={16} y1={56} x2={34} y2={56} className={styles.bench} />
          <Head p={s(20, 53)} />
          <Bone a={s(27, 56)} b={m(48, 78, 48, 58)} />
          <Bone a={m(48, 78, 48, 58)} b={m(60, 76, 60, 66)} />
          <Bone a={m(60, 76, 60, 66)} b={s(64, 86)} />
          <Plate p={m(48, 78, 48, 58)} r={5} />
        </>
      );
    case "legExtension":
      // Extension de cuadriceps: sentado, la parte baja de la pierna sube.
      return (
        <>
          {FLOOR}
          <Head p={s(32, 34)} />
          <Bone a={s(32, 44)} b={s(32, 60)} />
          <Bone a={s(32, 60)} b={s(56, 60)} />
          <Bone a={s(56, 60)} b={m(56, 84, 82, 58)} />
          <Plate p={m(56, 84, 82, 58)} />
        </>
      );
    case "calfRaise":
      // Gemelos: el cuerpo sube sobre las puntas de los pies.
      return (
        <>
          {FLOOR}
          <Head p={m(50, 24, 50, 18)} dur={1.2} />
          <Bone a={m(50, 34, 50, 28)} b={m(50, 58, 50, 52)} dur={1.2} />
          <Bone a={m(50, 58, 50, 52)} b={m(50, 76, 50, 70)} dur={1.2} />
          <Bone a={m(50, 76, 50, 70)} b={m(50, 92, 50, 86)} dur={1.2} />
          <Bone a={m(50, 92, 50, 86)} b={s(60, 94)} dur={1.2} />
        </>
      );
    case "core":
      // Plancha: cuerpo recto sobre los antebrazos, sostenido.
      return (
        <>
          {FLOOR}
          <Head p={m(24, 62, 24, 60)} dur={2.6} />
          <Bone a={m(32, 65, 32, 63)} b={m(62, 73, 62, 71)} dur={2.6} />
          <Bone a={m(62, 73, 62, 71)} b={s(82, 88)} dur={2.6} />
          <Bone a={m(32, 65, 32, 63)} b={s(30, 84)} dur={2.6} />
          <Bone a={s(30, 84)} b={s(40, 84)} dur={2.6} />
          <circle cx={47} cy={69} r={3.2} className={styles.corePulse}>
            <Anim attr="opacity" from={0.3} to={1} dur={1.4} />
          </circle>
        </>
      );
    default:
      return FLOOR;
  }
}

export function ExerciseAnimation({ pattern }: { pattern: MovementPattern }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={styles.animationSvg}
      role="img"
      aria-label="Animacion del ejercicio"
    >
      {scene(pattern)}
    </svg>
  );
}

// ---- Mapa muscular: cuerpo de frente y de espalda con resaltado ----

function regionClass(active: boolean): string {
  return active ? styles.muscleActive : styles.muscleIdle;
}

export function MuscleMap({ muscles }: { muscles: MuscleGroup[] }) {
  const has = (group: MuscleGroup) => muscles.includes(group);

  return (
    <svg
      viewBox="0 0 180 156"
      className={styles.muscleSvg}
      role="img"
      aria-label={`Musculos trabajados: ${muscles.join(", ")}`}
    >
      {/* ---------- FRENTE ---------- */}
      <g transform="translate(6 6)">
        <text x={36} y={150} className={styles.bodyLabel}>
          Frente
        </text>
        <circle cx={36} cy={13} r={9} className={styles.bodyNeutral} />
        <ellipse cx={22} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        <ellipse cx={50} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        <ellipse cx={29} cy={41} rx={7} ry={6} className={regionClass(has("chest"))} />
        <ellipse cx={43} cy={41} rx={7} ry={6} className={regionClass(has("chest"))} />
        <ellipse cx={15} cy={45} rx={4.5} ry={9} className={regionClass(has("biceps"))} />
        <ellipse cx={57} cy={45} rx={4.5} ry={9} className={regionClass(has("biceps"))} />
        <ellipse cx={12} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        <ellipse cx={60} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        <rect x={30} y={49} width={12} height={24} rx={4} className={regionClass(has("abs"))} />
        <ellipse cx={29} cy={92} rx={6.5} ry={16} className={regionClass(has("quads"))} />
        <ellipse cx={43} cy={92} rx={6.5} ry={16} className={regionClass(has("quads"))} />
        <ellipse cx={29} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
        <ellipse cx={43} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
      </g>

      {/* ---------- ESPALDA ---------- */}
      <g transform="translate(96 6)">
        <text x={36} y={150} className={styles.bodyLabel}>
          Espalda
        </text>
        <circle cx={36} cy={13} r={9} className={styles.bodyNeutral} />
        <ellipse cx={22} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        <ellipse cx={50} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        <rect x={26} y={34} width={20} height={24} rx={6} className={regionClass(has("back"))} />
        <ellipse cx={15} cy={45} rx={4.5} ry={9} className={regionClass(has("triceps"))} />
        <ellipse cx={57} cy={45} rx={4.5} ry={9} className={regionClass(has("triceps"))} />
        <ellipse cx={12} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        <ellipse cx={60} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        <ellipse cx={29} cy={64} rx={7} ry={6} className={regionClass(has("glutes"))} />
        <ellipse cx={43} cy={64} rx={7} ry={6} className={regionClass(has("glutes"))} />
        <ellipse cx={29} cy={92} rx={6.5} ry={16} className={regionClass(has("hamstrings"))} />
        <ellipse cx={43} cy={92} rx={6.5} ry={16} className={regionClass(has("hamstrings"))} />
        <ellipse cx={29} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
        <ellipse cx={43} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
      </g>
    </svg>
  );
}
