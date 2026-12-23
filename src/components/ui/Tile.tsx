import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import type { Suit } from '../../content/types'
import './Tile.css'

/**
 * Ficha troquelada: el botón y el enlace del mundo. Cartón con su canto
 * gris visible (el grosor real de la ficha) y sombra blanda de la lámpara.
 * Al presionarla, se hunde: el canto se acorta.
 */
type Face = Suit | 'stock' | 'walnut'

interface BaseProps {
  face?: Face
  size?: 'md' | 'lg'
  icon?: ReactNode
  children: ReactNode
  className?: string
}

type TileButtonProps = BaseProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined }
type TileLinkProps = BaseProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }

export function Tile(props: TileButtonProps | TileLinkProps) {
  const { face = 'stock', size = 'md', icon, children, className = '', ...rest } = props
  const classes = `tile tile--${face} tile--${size} ${className}`.trim()
  const inner = (
    <>
      {icon ? <span className="tile__icon">{icon}</span> : null}
      <span className="tile__label">{children}</span>
    </>
  )
  if (typeof rest.href === 'string') {
    const anchor = rest as AnchorHTMLAttributes<HTMLAnchorElement>
    const external = /^https?:/.test(anchor.href ?? '')
    return (
      <a
        {...anchor}
        className={classes}
        target={anchor.target ?? (external ? '_blank' : undefined)}
        rel={anchor.rel ?? (external ? 'noopener noreferrer' : undefined)}
      >
        {inner}
      </a>
    )
  }
  const button = rest as ButtonHTMLAttributes<HTMLButtonElement>
  return (
    <button type={button.type ?? 'button'} {...button} className={classes}>
      {inner}
    </button>
  )
}
