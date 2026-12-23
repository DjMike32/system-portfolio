/**
 * Corona de laurel impresa: dos ramas en arco con hojas alternas hacia
 * fuera y hacia dentro. Geometría calculada, tinta de un color (currentColor).
 */
const CX = 60
const CY = 54
const R = 40
const FROM = 100 // grados; 90 = abajo, 180 = izquierda (y hacia abajo)
const TO = 236
const NODES = 7
const LEAF = 'M0 0Q6.5-3.6 13 0Q6.5 3.6 0 0Z'

const rad = (deg: number) => (deg * Math.PI) / 180
const at = (deg: number) => [CX + R * Math.cos(rad(deg)), CY + R * Math.sin(rad(deg))] as const
const f = (n: number) => n.toFixed(2)

/** Rama izquierda; la derecha es su espejo. */
function Branch() {
  const [x0, y0] = at(FROM - 6)
  const [x1, y1] = at(TO + 4)
  const leaves: string[] = []
  for (let i = 0; i < NODES; i++) {
    const deg = FROM + ((TO - FROM) * i) / (NODES - 1)
    const [x, y] = at(deg)
    const along = deg + 90 // tangente hacia la punta
    leaves.push(`translate(${f(x)} ${f(y)}) rotate(${f(along - 38)})`) // hacia fuera
    if (i < NODES - 1) leaves.push(`translate(${f(x)} ${f(y)}) rotate(${f(along + 34)})`) // hacia dentro
  }
  const [tx, ty] = at(TO + 4)
  return (
    <g>
      <path d={`M${f(x0)} ${f(y0)}A${R} ${R} 0 0 1 ${f(x1)} ${f(y1)}`} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
      {leaves.map((tr) => (
        <path key={tr} d={LEAF} transform={tr} />
      ))}
      <path d={LEAF} transform={`translate(${f(tx)} ${f(ty)}) rotate(${f(TO + 4 + 90)})`} />
    </g>
  )
}

export function Laurel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 104" className={className} fill="currentColor" aria-hidden>
      <Branch />
      <g transform="matrix(-1 0 0 1 120 0)">
        <Branch />
      </g>
    </svg>
  )
}
