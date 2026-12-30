import Image from "next/image";

const W = 190;
const H = 234;

const css = `
  .av-root { position: relative; width: ${W}px; height: ${H}px; }
  .av-layer { position: absolute; inset: 0; }
  .av-upper { transform-origin: 70.4% 41.7%; animation: avUpper 0.9s ease-in-out infinite; }
  .av-fore  { transform-origin: 87.5% 32.3%; animation: avFore 0.9s ease-in-out infinite; }
  .av-left  { transform-origin: 24.6% 58.6%; animation: avLeft 3s ease-in-out infinite; }
  @keyframes avUpper { 0%,100% { transform: rotate(-2deg); } 50% { transform: rotate(3deg); } }
  @keyframes avFore  { 0%,100% { transform: rotate(-17deg); } 50% { transform: rotate(15deg); } }
  @keyframes avLeft  { 0%,100% { transform: rotate(-2.5deg); } 50% { transform: rotate(3deg); } }
  .av-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .av-lid { transform-box: fill-box; transform-origin: 50% 0%; transform: scaleY(0); animation: avBlink 3.6s infinite; }
  @keyframes avBlink {
    0%, 92%, 100% { transform: scaleY(0); }
    95.5% { transform: scaleY(1); }
  }
  .av-mouth { opacity: 0; transition: opacity 0.18s ease; }
  .icm-icon-spin .av-mouth { opacity: 1; }
  @media (prefers-reduced-motion: reduce) {
    .av-upper, .av-fore, .av-left, .av-lid { animation: none; }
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
      <Layer src="/images/avatar-arm-l.png" className="av-left" priority />
      <div className="av-layer av-upper">
        <Image src="/images/avatar-arm-r-upper.png" alt="" aria-hidden="true" fill sizes={`${W}px`} style={{ objectFit: "contain" }} priority />
        <div className="av-layer av-fore">
          <Image src="/images/avatar-arm-r-fore.png" alt="" aria-hidden="true" fill sizes={`${W}px`} style={{ objectFit: "contain" }} priority />
        </div>
      </div>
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
