// Original illustrations for the home page. Flat shapes in the site's blues,
// with small warm accents so the teens and details stand out.

const SKIN_LIGHT = "#f1c6a2";
const SKIN_DARK = "#8d5a3b";
const NAVY = "#0b1f4d";
const BLUE = "#2563eb";
const SKY = "#bfdbfe";
const SKY_DEEP = "#93c5fd";
const PAPER = "#f8fbff";
const AMBER = "#fbbf24";
const GREEN = "#22c55e";

function Line({ x, y, w, color = SKY_DEEP }: { x: number; y: number; w: number; color?: string }) {
  return <rect x={x} y={y} width={w} height="5" rx="2.5" fill={color} />;
}

export function HeroArt() {
  return (
    <svg viewBox="0 0 520 440" role="img" aria-label="Two teens with a laptop, a resume, and a job listing" className="h-auto w-full">
      <circle cx="270" cy="235" r="195" fill={SKY} />
      <circle cx="450" cy="80" r="40" fill={SKY_DEEP} opacity="0.7" />
      <circle cx="62" cy="352" r="30" fill={SKY_DEEP} opacity="0.6" />
      <circle cx="480" cy="330" r="14" fill={AMBER} />
      <circle cx="40" cy="120" r="10" fill={AMBER} opacity="0.9" />

      {/* Teen on the left, at the laptop */}
      <rect x="92" y="262" width="110" height="130" rx="46" fill={BLUE} />
      <circle cx="147" cy="228" r="36" fill={SKIN_LIGHT} />
      <path d="M110 224c-4-34 26-50 52-44 20 4 30 20 24 44-8-14-22-22-40-20-14 2-26 8-36 20z" fill="#3b2a20" />
      <circle cx="136" cy="232" r="3" fill={NAVY} />
      <circle cx="160" cy="232" r="3" fill={NAVY} />
      <path d="M138 246q10 8 20 0" stroke={NAVY} strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="112" y="330" width="170" height="14" rx="7" fill={NAVY} />
      <rect x="134" y="282" width="120" height="52" rx="8" fill={NAVY} />
      <rect x="140" y="288" width="108" height="40" rx="5" fill={PAPER} />
      <Line x={150} y={296} w={60} />
      <Line x={150} y={308} w={80} color={SKY} />
      <Line x={150} y={318} w={46} color={SKY} />
      <path d="M92 360h30v32h-30z" fill={SKIN_LIGHT} />

      {/* Teen on the right, with a backpack */}
      <rect x="330" y="252" width="96" height="140" rx="42" fill={AMBER} />
      <rect x="318" y="268" width="26" height="92" rx="13" fill={NAVY} />
      <circle cx="382" cy="214" r="34" fill={SKIN_DARK} />
      <circle cx="356" cy="196" r="14" fill="#1f1410" />
      <circle cx="372" cy="186" r="15" fill="#1f1410" />
      <circle cx="392" cy="186" r="15" fill="#1f1410" />
      <circle cx="408" cy="198" r="14" fill="#1f1410" />
      <circle cx="371" cy="218" r="3" fill="#1f1410" />
      <circle cx="394" cy="218" r="3" fill="#1f1410" />
      <path d="M372 232q10 8 22 0" stroke="#1f1410" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="402" y="296" width="26" height="14" rx="7" fill={SKIN_DARK} transform="rotate(-30 415 303)" />

      {/* Floating resume card */}
      <g transform="translate(40 40) rotate(-5 66 50)">
        <rect width="136" height="104" rx="12" fill={PAPER} stroke={SKY_DEEP} strokeWidth="2" />
        <circle cx="26" cy="26" r="12" fill={SKY_DEEP} />
        <Line x={46} y={18} w={70} color={BLUE} />
        <Line x={46} y={30} w={48} />
        <Line x={16} y={54} w={100} color={SKY} />
        <Line x={16} y={68} w={84} color={SKY} />
        <Line x={16} y={82} w={60} color={SKY} />
        <circle cx="122" cy="94" r="14" fill={GREEN} />
        <path d="M115 94l5 5 9-10" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Floating job card */}
      <g transform="translate(332 36) rotate(4 80 50)">
        <rect width="156" height="100" rx="12" fill={PAPER} stroke={SKY_DEEP} strokeWidth="2" />
        <rect x="14" y="14" width="46" height="16" rx="8" fill="#dcfce7" />
        <rect x="66" y="14" width="46" height="16" rx="8" fill={SKY} />
        <Line x={14} y={44} w={96} color={NAVY} />
        <Line x={14} y={58} w={72} />
        <rect x="14" y="74" width="62" height="18" rx="6" fill={BLUE} />
        <Line x={24} y={80} w={42} color="#dbeafe" />
      </g>

      {/* Map pin */}
      <g transform="translate(236 118)">
        <path d="M24 0C11 0 1 10 1 23c0 17 23 35 23 35s23-18 23-35C47 10 37 0 24 0z" fill={BLUE} />
        <circle cx="24" cy="23" r="9" fill={PAPER} />
      </g>
    </svg>
  );
}

export function ResumeArt() {
  return (
    <svg viewBox="0 0 160 110" role="img" aria-label="A resume with a pencil" className="h-auto w-full">
      <rect x="6" y="8" width="148" height="96" rx="48" fill={SKY} />
      <g transform="translate(42 10)">
        <rect width="76" height="92" rx="9" fill={PAPER} stroke={SKY_DEEP} strokeWidth="2" />
        <circle cx="20" cy="22" r="9" fill={SKY_DEEP} />
        <Line x={34} y={16} w={32} color={BLUE} />
        <Line x={34} y={27} w={22} />
        <Line x={12} y={46} w={52} color={SKY} />
        <Line x={12} y={58} w={44} color={SKY} />
        <Line x={12} y={70} w={52} color={SKY} />
      </g>
      <g transform="translate(112 54) rotate(40)">
        <rect width="10" height="44" rx="3" fill={AMBER} />
        <path d="M0 44h10l-5 10z" fill={SKIN_LIGHT} />
        <rect width="10" height="8" rx="3" fill="#f472b6" />
      </g>
    </svg>
  );
}

export function RulesArt() {
  return (
    <svg viewBox="0 0 160 110" role="img" aria-label="A shield with a check mark and a clock" className="h-auto w-full">
      <rect x="6" y="8" width="148" height="96" rx="48" fill={SKY} />
      <path d="M80 14l32 12v26c0 22-14 38-32 46-18-8-32-24-32-46V26z" fill={BLUE} />
      <path d="M66 58l10 10 20-22" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(112 62)">
        <circle cx="16" cy="16" r="16" fill={AMBER} />
        <path d="M16 7v10l7 4" stroke={NAVY} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function JobsArt() {
  return (
    <svg viewBox="0 0 160 110" role="img" aria-label="A magnifying glass over job listings" className="h-auto w-full">
      <rect x="6" y="8" width="148" height="96" rx="48" fill={SKY} />
      <g transform="translate(36 20)">
        <rect width="70" height="30" rx="8" fill={PAPER} stroke={SKY_DEEP} strokeWidth="2" />
        <Line x={10} y={9} w={36} color={NAVY} />
        <Line x={10} y={19} w={24} />
        <rect y="38" width="70" height="30" rx="8" fill={PAPER} stroke={SKY_DEEP} strokeWidth="2" />
        <Line x={10} y={47} w={30} color={NAVY} />
        <Line x={10} y={57} w={40} />
      </g>
      <circle cx="104" cy="56" r="20" fill="#dbeafe" fillOpacity="0.7" stroke={NAVY} strokeWidth="6" />
      <path d="M118 72l18 18" stroke={NAVY} strokeWidth="9" strokeLinecap="round" />
      <circle cx="132" cy="28" r="9" fill={AMBER} />
    </svg>
  );
}

export function ApplyArt() {
  return (
    <svg viewBox="0 0 160 110" role="img" aria-label="A paper plane and a check mark" className="h-auto w-full">
      <rect x="6" y="8" width="148" height="96" rx="48" fill={SKY} />
      <path d="M36 62L124 24 92 90 76 66z" fill={BLUE} />
      <path d="M76 66l48-42-34 56z" fill={NAVY} opacity="0.35" />
      <path d="M36 62l40 4" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
      <circle cx="124" cy="82" r="17" fill={GREEN} />
      <path d="M115 82l7 7 13-14" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
