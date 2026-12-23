/**
 * Genera public/cv/CV_Michael_Chang_2026_{ES,EN}.pdf desde /cv.html?lang=es|en.
 *
 * Construye solo cv.html en una carpeta temporal (nunca dist/, que es del
 * integrador), la sirve en el puerto 4176 y la imprime con playwright-core y el
 * Chromium cacheado en ~/.cache/ms-playwright (no descarga navegadores).
 *
 *   node scripts/build-cv-pdf.mjs
 */
import { createServer } from 'node:http'
import { existsSync, readdirSync } from 'node:fs'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { chromium } from 'playwright-core'
import { build } from 'vite'

const ROOT = resolve(import.meta.dirname, '..')
const OUT = join(ROOT, 'public', 'cv')
const PORT = Number(process.env.CV_PORT || 4176)
const BASE = `http://127.0.0.1:${PORT}`
const LOCALES = ['es', 'en']
// Nada que parezca un teléfono puede llegar al PDF (+504, 9999-9999, 99999999).
const PHONE = /\+\s?504|\b\d{4}[-\s]\d{4}\b|\b\d{8}\b/

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}

function findChrome() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME
  const base = join(homedir(), '.cache', 'ms-playwright')
  if (!existsSync(base)) return null
  const dirs = readdirSync(base).filter((d) => d.startsWith('chromium-'))
  for (const d of dirs) {
    const candidates = [join(base, d, 'chrome-linux64', 'chrome'), join(base, d, 'chrome-linux', 'chrome')]
    for (const c of candidates) if (existsSync(c)) return c
  }
  return null
}

const chromePath = findChrome()
if (!chromePath) {
  console.error('No se encontró Chromium en ~/.cache/ms-playwright. Define CHROME=/ruta/chrome')
  process.exit(1)
}

// Build aislado: solo la entrada cv.html y sin public/ (el PDF no usa la textura de la mesa).
const dist = await mkdtemp(join(tmpdir(), 'cv-dist-'))
await build({
  root: ROOT,
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  plugins: [react(), tailwindcss()],
  build: { outDir: dist, emptyOutDir: true, target: 'es2022', rollupOptions: { input: join(ROOT, 'cv.html') } },
})

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, BASE)
  const file = join(dist, decodeURIComponent(pathname))
  if (!file.startsWith(dist)) return res.writeHead(403).end()
  try {
    const data = await readFile(file)
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' })
    res.end(data)
  } catch {
    res.writeHead(404).end('not found')
  }
})
await new Promise((r) => server.listen(PORT, '127.0.0.1', r))
const browser = await chromium.launch({ executablePath: chromePath, args: ['--no-sandbox', '--disable-gpu'] })

let failed = false
try {
  for (const lang of LOCALES) {
    const page = await browser.newPage()
    await page.goto(`${BASE}/cv.html?lang=${lang}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.cv-sheet h1')
    await page.evaluate(() => document.fonts.ready)
    await page.emulateMedia({ media: 'print' })

    const check = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      text: document.querySelector('.cv-sheet')?.textContent ?? '',
      h2: document.querySelectorAll('.cv-sheet h2').length,
      controlsHidden: getComputedStyle(document.querySelector('.cv-controls')).display === 'none',
      imgs: document.querySelectorAll('.cv-sheet img').length,
    }))
    const problems = [
      check.lang !== lang && `lang=${check.lang}`,
      check.h2 < 5 && `solo ${check.h2} casos`,
      !check.controlsHidden && 'el botón de imprimir sale en papel',
      check.imgs > 0 && 'hay imágenes en la hoja',
      PHONE.test(check.text) && 'algo parecido a un teléfono',
    ].filter(Boolean)
    if (problems.length) {
      failed = true
      console.error(`FALLA ${lang}: ${problems.join(', ')} (no se sobrescribe el PDF)`)
      await page.close()
      continue
    }

    const path = join(OUT, `CV_Michael_Chang_2026_${lang.toUpperCase()}.pdf`)
    await page.pdf({ path, preferCSSPageSize: true, printBackground: true })
    console.log(`${lang}: ${path} (${Math.round((await stat(path)).size / 1024)} KB)`)
    await page.close()
  }
} finally {
  await browser.close()
  server.close()
  await rm(dist, { recursive: true, force: true })
}
if (failed) process.exit(1)
