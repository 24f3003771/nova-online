/* Small SVG characters. The large scenery in /public/campus comes from scripts/bake-campus-art.mjs. */

export function AutoRickshaw() {
  return (
    <svg viewBox="0 0 220 150" aria-hidden="true">
      {/* pennant */}
      <path d="M44 34V2" stroke="#2A2A2A" strokeWidth="3" />
      <path d="M44 3L4 12L44 23Z" fill="#E77BAA" />
      {/* hood */}
      <path d="M26 72C24 40 36 30 62 29H132C152 29 164 46 170 72Z" fill="#FFC414" />
      <path d="M26 72C24 40 36 30 62 29H74L70 72Z" fill="#F0A500" />
      <path d="M128 38H134C147 39 155 52 160 70H128Z" fill="#BFE6F2" />
      <rect x="78" y="40" width="42" height="34" fill="#22323C" />
      {/* passenger and driver */}
      <circle cx="92" cy="58" r="9" fill="#8A5A3C" />
      <path d="M78 78C78 64 106 64 106 78Z" fill="#E77BAA" />
      <circle cx="140" cy="60" r="8" fill="#6F452D" />
      <path d="M128 82C128 66 152 66 152 82Z" fill="#B98B4A" />
      {/* body */}
      <path d="M20 72H166C186 76 196 92 197 114H178C176 98 156 98 152 114H72C68 94 38 94 34 114H20C15 100 15 86 20 72Z" fill="#1E7A46" />
      <g fill="#2A211C"><circle cx="53" cy="116" r="16" /><circle cx="165" cy="117" r="13" /></g>
      <g fill="#D9D4C7"><circle cx="53" cy="116" r="6" /><circle cx="165" cy="117" r="5" /></g>
      <path d="M20 72H166L170 80H18Z" fill="#FFC414" />
      <circle cx="188" cy="95" r="6" fill="#FFF3C4" />
    </svg>
  )
}

export function CampusDog() {
  return (
    <svg viewBox="0 0 130 70" aria-hidden="true">
      <path className="campus-dog-tail" d="M20 48C6 44 4 34 10 28" stroke="#B9783F" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M16 62C10 40 34 30 60 34C82 36 92 46 92 62Z" fill="#C98A4B" />
      <path d="M50 62C52 52 78 50 84 62Z" fill="#F0DDBF" />
      <g className="campus-dog-head">
        <ellipse cx="96" cy="47" rx="19" ry="15" fill="#C98A4B" />
        <ellipse cx="110" cy="52" rx="10" ry="7.5" fill="#F0DDBF" />
        <circle cx="118" cy="49" r="3.2" fill="#2A211C" />
        <path d="M84 38C76 34 74 48 80 56C86 54 90 44 84 38Z" fill="#8F5B2E" />
        <path className="campus-dog-shut" d="M97 45C99 47 102 47 104 45" stroke="#2A211C" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle className="campus-dog-open" cx="101" cy="44" r="2.6" fill="#2A211C" />
      </g>
    </svg>
  )
}

export function CampusCat() {
  return (
    <svg viewBox="0 0 90 84" aria-hidden="true">
      <path className="campus-cat-tail" d="M22 74C4 74 2 56 12 48" stroke="#E07A1F" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M20 80C16 54 30 38 48 38C64 38 70 56 68 80Z" fill="#F0913A" />
      <path d="M46 80C44 62 50 52 58 52C66 54 68 66 67 80Z" fill="#FFF1DC" />
      <path d="M26 56L36 60M23 66L34 68" stroke="#C9611A" strokeWidth="4" strokeLinecap="round" />
      <path d="M36 24L38 4L52 14H62L76 4L78 24Z" fill="#F0913A" />
      <path d="M41 14L42 9L47 13ZM73 14L72 9L67 13Z" fill="#F97DB2" />
      <ellipse cx="57" cy="27" rx="22" ry="17" fill="#F0913A" />
      <ellipse cx="59" cy="34" rx="11" ry="7.5" fill="#FFF1DC" />
      <path d="M53 11V17M60 11V17" stroke="#C9611A" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M56 30H62L59 33.4Z" fill="#D6115E" />
      <path className="campus-cat-shut" d="M45 25C47 28 51 28 53 25M64 25C66 28 70 28 72 25" stroke="#2A211C" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <g className="campus-cat-open" fill="#2A211C"><ellipse cx="49" cy="25" rx="3" ry="4" /><ellipse cx="68" cy="25" rx="3" ry="4" /></g>
    </svg>
  )
}
