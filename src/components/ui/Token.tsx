import type { ReactNode } from 'react'
import type { Suit } from '../../content/types'
import './Token.css'

/**
 * Ficha de madera torneada: etiquetas cortas (disponibilidad, tecnología,
 * recurso). No es interactiva por sí misma; envuélvela en un botón si hace falta.
 */
interface TokenProps {
  wood?: Suit | 'natural' | 'ink'
  icon?: ReactNode
  children: ReactNode
  className?: string
}

export function Token({ wood = 'natural', icon, children, className = '' }: TokenProps) {
  return (
    <span className={`token token--${wood} ${className}`.trim()}>
      {icon ? (
        <span className="token__disc" aria-hidden>
          {icon}
        </span>
      ) : null}
      <span className="token__label">{children}</span>
    </span>
  )
}
