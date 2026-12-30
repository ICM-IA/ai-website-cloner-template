import Image from "next/image";

const W = 190;
const H = 234;

const css = `
  .av-root { position: relative; width: ${W}px; height: ${H}px; }
  .av-layer { position: absolute; inset: 0; }
  .av-arml {
    position: absolute;
    left: -3.5211%; top: 54.2857%; width: 33.4507%; height: 32.1429%;
    background: url(/images/avatar-arm-l-strip.png) 0% 0% / 1600% 100% no-repeat;
    animation: avWaveL 2.6s steps(15) infinite alternate;
  }
  @keyframes avWaveL { from { background-position: 0% 0%; } to { background-position: 100% 0%; } }
  .av-arm {
    position: absolute;
    left: 66.9014%; top: 4.2857%; width: 42.2535%; height: 41.4286%;
    background: url(/images/avatar-arm-strip.png) 0% 0% / 2400% 100% no-repeat;
    animation: avWave 0.8s steps(23) infinite alternate;
  }
  @keyframes avWave { from { background-position: 0% 0%; } to { background-position: 100% 0%; } }
  .av-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .av-lid { transform-box: fill-box; transform-origin: 50% 0%; transform: scaleY(0); animation: avBlink 3.6s infinite; }
  @keyframes avBlink {
    0%, 92%, 100% { transform: scaleY(0); }
    95.5% { transform: scaleY(1); }
  }
  .av-mouth { opacity: 0; transition: opacity 0.18s ease; }
  .icm-icon-spin .av-mouth { opacity: 1; }
  @media (prefers-reduced-motion: reduce) {
    .av-arm, .av-arml, .av-lid { animation: none; }
  }
`;

function Layer({ src, className = "", priority = false }: { src: string; className?: string; priority?: boolean }) {
  return (
    <div className={`av-layer ${className}`}>
      <Image src={src} alt="" aria-hidden="true" fill sizes={`${W}px`} style={{ objectFit: "contain" }} priority={priority} />
    </div>
  );
}

export default function AvatarMascot() {
  return (
    <div className="av-root" role="img" aria-label="ICM-IA">
      <style>{css}</style>
      <Layer src="/images/avatar-base.png" priority />
      <div className="av-arml" aria-hidden="true" />
      <div className="av-arm" aria-hidden="true" />
      <svg className="av-svg" viewBox="0 0 568 700" aria-hidden="true">
        <defs>
          <linearGradient id="avLidL" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#C31615" />
            <stop offset="1" stopColor="#A70C0F" />
          </linearGradient>
          <linearGradient id="avLidR" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#DE2624" />
            <stop offset="1" stopColor="#D21A17" />
          </linearGradient>
        </defs>
        <ellipse className="av-lid" cx="232" cy="339" rx="38" ry="40" fill="url(#avLidL)" />
        <ellipse className="av-lid" cx="341" cy="326" rx="42" ry="42" fill="url(#avLidR)" />
        <g className="av-mouth">
          <path d="M256 377 Q290 364 328 372 Q320 416 292 416 Q264 414 256 377Z" fill="#5A0A0E" />
          <path d="M262 378 Q291 369 323 375 Q320 384 292 384 Q268 384 262 378Z" fill="#F4EEEE" />
          <ellipse cx="293" cy="403" rx="15" ry="8" fill="#E5606B" />
        </g>
      </svg>
    </div>
  );
}
