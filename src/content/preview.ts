import manifest from './previews.json'
import type { L10n, Preview } from './types'

/**
 * Preview de cada proyecto. Las rutas son fijas (/previews/<id>.*) y el
 * manifiesto (src/content/previews.json, lo mantiene el builder de previews)
 * dice si es una demostración sintética y de dónde sale cada archivo.
 */
type Entry = { synthetic: boolean; source: string; video?: boolean }
const entries = manifest as Record<string, Entry>

export function previewFor(id: string, alt: L10n): Preview {
  const entry = entries[id]
  const hasVideo = entry?.video !== false
  return {
    webm: hasVideo ? `/previews/${id}.webm` : undefined,
    mp4: hasVideo ? `/previews/${id}.mp4` : undefined,
    poster: `/previews/${id}.webp`,
    synthetic: entry?.synthetic ?? true,
    alt,
  }
}
