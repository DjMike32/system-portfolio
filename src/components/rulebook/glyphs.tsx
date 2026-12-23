import type { ReactNode } from 'react'

/** Pictogramas del reglamento: misma retícula de 24 y trazo 1.75 que ResourceIcon. */
const PATHS = {
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
    </>
  ),
  print: (
    <>
      <path d="M7 8V3.5h10V8" />
      <rect x="3.5" y="8" width="17" height="8.5" rx="1.5" />
      <path d="M7 13.5h10V20.5H7Z" />
    </>
  ),
  ref: (
    <>
      <path d="M4.5 12h14" />
      <path d="m13.5 7 5 5-5 5" />
    </>
  ),
  back: (
    <>
      <path d="M19.5 12h-14" />
      <path d="m10.5 7-5 5 5 5" />
    </>
  ),
} satisfies Record<string, ReactNode>

export function Glyph({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[name]}
    </svg>
  )
}
