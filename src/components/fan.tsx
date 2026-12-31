"use client";

import { useEffect, useRef, useState } from "react";

const BLADE = "M-6,-16 C-34,-44 -46,-96 -20,-132 C2,-152 44,-140 54,-112 C62,-82 34,-46 10,-14 Z";

export function FanDrawing({ bladesRef }: { bladesRef?: React.Ref<SVGGElement> }) {
  return (
    <svg viewBox="-170 -170 340 340" className="fan" aria-hidden="true">
      <circle r="160" className="fan-back" />
      <g ref={bladesRef} className="fan-blades">
        {[0, 120, 240].map((angle) => (
          <path key={angle} d={BLADE} transform={`rotate(${angle})`} />
        ))}
      </g>
      <g className="fan-grille">
        {[62, 94, 126, 160].map((r) => (
          <circle key={r} r={r} />
        ))}
        {Array.from({ length: 18 }, (_, i) => (
          <line key={i} y1="-34" y2="-160" transform={`rotate(${i * 20})`} />
        ))}
      </g>
      <circle r="32" className="fan-hub" />
    </svg>
  );
}

// Voltas por segundo em cada posição da chave.
const SPEEDS = [0, 0.45, 0.9, 1.6];

/** Ventilador com a chave 0-1-2-3. Acelera e desacelera aos poucos, como o de verdade. */
export function InteractiveFan() {
  const blades = useRef<SVGGElement>(null);
  const motion = useRef({ angle: 0, velocity: 0 });
  const [speed, setSpeed] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setSpeed(1), 400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const m = motion.current;
      const target = SPEEDS[speed]!;
      m.velocity += (target - m.velocity) * Math.min(dt * 1.4, 1);
      m.angle = (m.angle + m.velocity * 360 * dt) % 360;
      blades.current?.setAttribute("transform", `rotate(${m.angle.toFixed(2)})`);
      if (target > 0 || m.velocity > 0.004) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [speed]);

  return (
    <div className="fan-stage">
      <FanDrawing bladesRef={blades} />
      <div className="fan-switch" role="group" aria-label="Velocidade do ventilador">
        {SPEEDS.map((_, i) => (
          <button key={i} type="button" aria-pressed={speed === i} onClick={() => setSpeed(i)}>
            {i}
          </button>
        ))}
      </div>
    </div>
  );
}
