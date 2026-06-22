"use client";

import type { MovementPattern, MuscleGroup } from "@/lib/training-plan";

import styles from "./exercise-figure.module.css";

// Iconos animados por arquetipo de movimiento. Son esquematicos (un monigote
// con la parte clave en movimiento), no reproducciones anatomicas exactas.

const FLOOR = <line x1={16} y1={96} x2={84} y2={96} className={styles.floor} />;

function Barbell({ className }: { className?: string }) {
  return (
    <g className={className}>
      <line x1={28} y1={0} x2={72} y2={0} className={styles.bar} />
      <circle cx={28} cy={0} r={5} className={styles.plate} />
      <circle cx={72} cy={0} r={5} className={styles.plate} />
    </g>
  );
}

function scene(pattern: MovementPattern) {
  switch (pattern) {
    case "press":
      // Press horizontal: empuje del torso, la barra va y vuelve al frente.
      return (
        <>
          {FLOOR}
          <circle cx={50} cy={20} r={8} className={styles.head} />
          <line x1={50} y1={28} x2={50} y2={60} className={styles.limb} />
          <line x1={50} y1={60} x2={40} y2={92} className={styles.limb} />
          <line x1={50} y1={60} x2={60} y2={92} className={styles.limb} />
          <g className={styles.pressX} style={{ transformOrigin: "50px 38px" }}>
            <line x1={50} y1={38} x2={68} y2={42} className={styles.limb} />
            <line x1={50} y1={38} x2={68} y2={34} className={styles.limb} />
            <g transform="translate(68 38) rotate(90)">
              <Barbell />
            </g>
          </g>
        </>
      );
    case "overheadPress":
      return (
        <>
          {FLOOR}
          <circle cx={50} cy={30} r={8} className={styles.head} />
          <line x1={50} y1={38} x2={50} y2={66} className={styles.limb} />
          <line x1={50} y1={66} x2={40} y2={92} className={styles.limb} />
          <line x1={50} y1={66} x2={60} y2={92} className={styles.limb} />
          <g className={styles.ohpY}>
            <line x1={50} y1={42} x2={36} y2={18} className={styles.limb} />
            <line x1={50} y1={42} x2={64} y2={18} className={styles.limb} />
            <g transform="translate(0 18)">
              <Barbell />
            </g>
          </g>
        </>
      );
    case "row":
      return (
        <>
          {FLOOR}
          <circle cx={40} cy={26} r={8} className={styles.head} />
          <line x1={40} y1={34} x2={56} y2={56} className={styles.limb} />
          <line x1={56} y1={56} x2={50} y2={92} className={styles.limb} />
          <line x1={56} y1={56} x2={64} y2={92} className={styles.limb} />
          <g className={styles.rowX}>
            <line x1={48} y1={44} x2={60} y2={64} className={styles.limb} />
            <g transform="translate(60 66) rotate(90)">
              <Barbell />
            </g>
          </g>
        </>
      );
    case "pulldown":
      return (
        <>
          {FLOOR}
          <circle cx={50} cy={40} r={8} className={styles.head} />
          <line x1={50} y1={48} x2={50} y2={74} className={styles.limb} />
          <line x1={50} y1={74} x2={42} y2={92} className={styles.limb} />
          <line x1={50} y1={74} x2={58} y2={92} className={styles.limb} />
          <g className={styles.pullY} style={{ transformOrigin: "50px 30px" }}>
            <line x1={50} y1={44} x2={36} y2={22} className={styles.limb} />
            <line x1={50} y1={44} x2={64} y2={22} className={styles.limb} />
            <g transform="translate(0 18)">
              <Barbell />
            </g>
          </g>
        </>
      );
    case "curl":
      return (
        <>
          {FLOOR}
          <circle cx={50} cy={20} r={8} className={styles.head} />
          <line x1={50} y1={28} x2={50} y2={62} className={styles.limb} />
          <line x1={50} y1={62} x2={42} y2={92} className={styles.limb} />
          <line x1={50} y1={62} x2={58} y2={92} className={styles.limb} />
          {/* brazos: el antebrazo gira en el codo */}
          <line x1={50} y1={34} x2={38} y2={54} className={styles.limb} />
          <line x1={50} y1={34} x2={62} y2={54} className={styles.limb} />
          <g className={styles.curlL} style={{ transformOrigin: "38px 54px" }}>
            <line x1={38} y1={54} x2={44} y2={40} className={styles.limb} />
            <circle cx={44} cy={40} r={4} className={styles.plate} />
          </g>
          <g className={styles.curlR} style={{ transformOrigin: "62px 54px" }}>
            <line x1={62} y1={54} x2={56} y2={40} className={styles.limb} />
            <circle cx={56} cy={40} r={4} className={styles.plate} />
          </g>
        </>
      );
    case "lateralRaise":
      return (
        <>
          {FLOOR}
          <circle cx={50} cy={20} r={8} className={styles.head} />
          <line x1={50} y1={28} x2={50} y2={62} className={styles.limb} />
          <line x1={50} y1={62} x2={42} y2={92} className={styles.limb} />
          <line x1={50} y1={62} x2={58} y2={92} className={styles.limb} />
          <g className={styles.raiseL} style={{ transformOrigin: "50px 34px" }}>
            <line x1={50} y1={34} x2={30} y2={46} className={styles.limb} />
            <circle cx={30} cy={46} r={4} className={styles.plate} />
          </g>
          <g className={styles.raiseR} style={{ transformOrigin: "50px 34px" }}>
            <line x1={50} y1={34} x2={70} y2={46} className={styles.limb} />
            <circle cx={70} cy={46} r={4} className={styles.plate} />
          </g>
        </>
      );
    case "squat":
      return (
        <>
          {FLOOR}
          <g className={styles.squatY}>
            <circle cx={50} cy={26} r={8} className={styles.head} />
            <line x1={50} y1={34} x2={50} y2={58} className={styles.limb} />
            <line x1={36} y1={36} x2={64} y2={36} className={styles.bar} />
            <line x1={50} y1={58} x2={40} y2={74} className={styles.limb} />
            <line x1={40} y1={74} x2={42} y2={92} className={styles.limb} />
            <line x1={50} y1={58} x2={60} y2={74} className={styles.limb} />
            <line x1={60} y1={74} x2={58} y2={92} className={styles.limb} />
          </g>
        </>
      );
    case "hinge":
      return (
        <>
          {FLOOR}
          <line x1={50} y1={58} x2={44} y2={92} className={styles.limb} />
          <line x1={50} y1={58} x2={56} y2={92} className={styles.limb} />
          <g className={styles.hinge} style={{ transformOrigin: "50px 58px" }}>
            <circle cx={50} cy={22} r={8} className={styles.head} />
            <line x1={50} y1={30} x2={50} y2={58} className={styles.limb} />
            <line x1={50} y1={40} x2={50} y2={64} className={styles.limb} />
            <g transform="translate(50 66) rotate(90)">
              <Barbell />
            </g>
          </g>
        </>
      );
    case "hipThrust":
      return (
        <>
          {FLOOR}
          {/* puente de gluteo: hombros fijos, la cadera sube */}
          <circle cx={24} cy={64} r={7} className={styles.head} />
          <g className={styles.hipY}>
            <line x1={24} y1={66} x2={56} y2={62} className={styles.limb} />
            <line x1={56} y1={62} x2={62} y2={84} className={styles.limb} />
            <line x1={62} y1={84} x2={72} y2={84} className={styles.limb} />
            <line x1={40} y1={56} x2={56} y2={56} className={styles.bar} />
          </g>
        </>
      );
    case "legExtension":
      return (
        <>
          {FLOOR}
          {/* sentado: la parte baja de la pierna sube */}
          <circle cx={30} cy={46} r={8} className={styles.head} />
          <line x1={30} y1={54} x2={30} y2={70} className={styles.limb} />
          <line x1={30} y1={70} x2={52} y2={70} className={styles.limb} />
          <g className={styles.legExt} style={{ transformOrigin: "52px 70px" }}>
            <line x1={52} y1={70} x2={52} y2={92} className={styles.limb} />
            <circle cx={52} cy={92} r={4} className={styles.plate} />
          </g>
        </>
      );
    case "calfRaise":
      return (
        <>
          {FLOOR}
          <g className={styles.calfY}>
            <circle cx={50} cy={22} r={8} className={styles.head} />
            <line x1={50} y1={30} x2={50} y2={60} className={styles.limb} />
            <line x1={50} y1={60} x2={44} y2={88} className={styles.limb} />
            <line x1={50} y1={60} x2={56} y2={88} className={styles.limb} />
          </g>
        </>
      );
    case "core":
      // Plancha: cuerpo horizontal sostenido con leve oscilacion.
      return (
        <>
          {FLOOR}
          <g className={styles.plank}>
            <circle cx={26} cy={64} r={7} className={styles.head} />
            <line x1={32} y1={66} x2={72} y2={74} className={styles.limb} />
            <line x1={36} y1={67} x2={34} y2={88} className={styles.limb} />
            <line x1={72} y1={74} x2={70} y2={88} className={styles.limb} />
            <circle cx={50} cy={70} r={3.2} className={styles.corePulse} />
          </g>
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
        {/* hombros */}
        <ellipse cx={22} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        <ellipse cx={50} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        {/* pecho */}
        <ellipse cx={29} cy={41} rx={7} ry={6} className={regionClass(has("chest"))} />
        <ellipse cx={43} cy={41} rx={7} ry={6} className={regionClass(has("chest"))} />
        {/* biceps */}
        <ellipse cx={15} cy={45} rx={4.5} ry={9} className={regionClass(has("biceps"))} />
        <ellipse cx={57} cy={45} rx={4.5} ry={9} className={regionClass(has("biceps"))} />
        {/* antebrazos (neutro) */}
        <ellipse cx={12} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        <ellipse cx={60} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        {/* abdomen */}
        <rect x={30} y={49} width={12} height={24} rx={4} className={regionClass(has("abs"))} />
        {/* cuadriceps */}
        <ellipse cx={29} cy={92} rx={6.5} ry={16} className={regionClass(has("quads"))} />
        <ellipse cx={43} cy={92} rx={6.5} ry={16} className={regionClass(has("quads"))} />
        {/* gemelos (frente) */}
        <ellipse cx={29} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
        <ellipse cx={43} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
      </g>

      {/* ---------- ESPALDA ---------- */}
      <g transform="translate(96 6)">
        <text x={36} y={150} className={styles.bodyLabel}>
          Espalda
        </text>
        <circle cx={36} cy={13} r={9} className={styles.bodyNeutral} />
        {/* hombros (post.) */}
        <ellipse cx={22} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        <ellipse cx={50} cy={30} rx={7} ry={5} className={regionClass(has("shoulders"))} />
        {/* espalda */}
        <rect x={26} y={34} width={20} height={24} rx={6} className={regionClass(has("back"))} />
        {/* triceps */}
        <ellipse cx={15} cy={45} rx={4.5} ry={9} className={regionClass(has("triceps"))} />
        <ellipse cx={57} cy={45} rx={4.5} ry={9} className={regionClass(has("triceps"))} />
        {/* antebrazos (neutro) */}
        <ellipse cx={12} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        <ellipse cx={60} cy={62} rx={3.6} ry={8} className={styles.bodyNeutral} />
        {/* gluteos */}
        <ellipse cx={29} cy={64} rx={7} ry={6} className={regionClass(has("glutes"))} />
        <ellipse cx={43} cy={64} rx={7} ry={6} className={regionClass(has("glutes"))} />
        {/* femoral */}
        <ellipse cx={29} cy={92} rx={6.5} ry={16} className={regionClass(has("hamstrings"))} />
        <ellipse cx={43} cy={92} rx={6.5} ry={16} className={regionClass(has("hamstrings"))} />
        {/* gemelos */}
        <ellipse cx={29} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
        <ellipse cx={43} cy={122} rx={4.6} ry={12} className={regionClass(has("calves"))} />
      </g>
    </svg>
  );
}
