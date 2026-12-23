import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { L10n, L10nList, Locale } from '../content/types'

/**
 * Idioma: ES por defecto (Honduras), EN para búsqueda remota.
 * Prioridad: ?lang= → localStorage → idioma del navegador → es.
 */

const STORAGE_KEY = 'mc-lang'

export function initialLocale(): Locale {
  if (typeof window === 'undefined') return 'es'
  const param = new URLSearchParams(window.location.search).get('lang')
  if (param === 'es' || param === 'en') return param
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'es' || stored === 'en') return stored
  } catch {
    // almacenamiento bloqueado (modo privado): seguimos con el navegador
  }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

interface I18nValue {
  locale: Locale
  setLocale: (l: Locale) => void
  /** Elige el idioma activo de un texto traducido. */
  t: (text: L10n) => string
  tl: (list: L10nList) => string[]
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children, initial }: { children: ReactNode; initial?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(() => initial ?? initialLocale())

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l)
    try {
      window.localStorage.setItem(STORAGE_KEY, l)
    } catch {
      // sin persistencia: el cambio sigue valiendo en esta visita
    }
  }, [])

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      setLocale,
      t: (text) => text[locale],
      tl: (list) => list[locale],
    }),
    [locale, setLocale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n debe usarse dentro de <I18nProvider>')
  return ctx
}
