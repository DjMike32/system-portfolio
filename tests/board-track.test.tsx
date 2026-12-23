import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { turnMonths } from '../src/components/board/logic'
import { TurnTrack } from '../src/components/board/TurnTrack'
import { I18nProvider } from '../src/lib/i18n'

describe('turnMonths', () => {
  const now = new Date(2026, 11, 5)

  it('counts every month from start to today, both included', () => {
    expect(turnMonths('2024-12', undefined, now)).toHaveLength(25)
    expect(turnMonths('2026-12', undefined, now)).toHaveLength(1)
  })

  it('stops at end when the role is over', () => {
    const months = turnMonths('2024-11', '2025-02', now)
    expect(months.map((m) => [m.getFullYear(), m.getMonth()])).toEqual([
      [2024, 10],
      [2024, 11],
      [2025, 0],
      [2025, 1],
    ])
  })

  it('never returns an empty track', () => {
    expect(turnMonths('2027-01', undefined, now)).toHaveLength(1)
  })
})

// render en jsdom con la máquina cargada: más margen que los 5 s por defecto
describe('TurnTrack', { timeout: 20_000 }, () => {
  afterEach(() => vi.useRealTimers())

  it('prints one square per month and the summary', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 5))
    const { container } = render(
      <I18nProvider initial="es">
        <TurnTrack start="2024-12" />
      </I18nProvider>,
    )
    expect(container.querySelectorAll('.track__cell')).toHaveLength(25)
    expect(container.querySelectorAll('.track__marker')).toHaveLength(1)
    expect(screen.getByText(/25 meses en el puesto, desde diciembre de 2024/)).toBeInTheDocument()
  })
})
