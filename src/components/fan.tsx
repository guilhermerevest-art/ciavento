"use client";

import { useEffect, useRef, useState } from "react";

// Mesma pá da logo, centrada na origem.
const BLADE = "M-6-120C27-232 122-312 207-312C267-310 322-288 369-260C247-262 122-215 52-108A119 119 0 0 0-6-120Z";

export function FanDrawing({ bladesRef }: { bladesRef?: React.Ref<SVGGElement> }) {
  return (
    <svg viewBox="-170 -170 340 340" className="fan" aria-hidden="true">
      <circle r="160" className="fan-back" />
      <g ref={bladesRef} className="fan-blades">
        {[0, 90, 180, 270].map((angle) => (
          <path key={angle} d={BLADE} transform={`rotate(${angle}) scale(0.33)`} />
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
