"use client";

import { useEffect, useState } from "react";

const DEFAULT_WORDS = ["Visitas", "Ventas"];

export default function RotatingWord({ words = DEFAULT_WORDS, white = false }: { words?: string[]; white?: boolean }) {
  const WORDS = words;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2600);
    return () => clearInterval(id);
  }, [WORDS.length]);

  return (
    <>
      <style>{`
        .rot-word { display: inline-grid; perspective: 600px; vertical-align: bottom; }
        .rot-word > span {
          grid-area: 1 / 1;
          color: #FF1414;
          text-shadow: 0 0 12px rgba(255,20,20,0.7), 0 0 32px rgba(255,20,20,0.45);
          transition: transform 0.7s ease, opacity 0.7s ease;
          transform-origin: 50% 50%;
          backface-visibility: hidden;
        }
        .rot-word.rot-white > span { color: #fff; font-weight: 700; text-shadow: 0 0 10px rgba(255,255,255,0.55), 0 0 26px rgba(255,255,255,0.25); }
        .rot-word > span.rot-out { opacity: 0; transform: rotateX(90deg); }
        .rot-word > span.rot-in { opacity: 1; transform: rotateX(0deg); }
        @media (prefers-reduced-motion: reduce) {
          .rot-word > span { transition: none; }
        }
      `}</style>
      <span className={white ? "rot-word rot-white" : "rot-word"} aria-label={WORDS.join(" / ")}>
        {WORDS.map((w, i) => (
          <span key={w} aria-hidden={i !== index} className={i === index ? "rot-in" : "rot-out"}>
            {w}
          </span>
        ))}
      </span>
    </>
  );
}
