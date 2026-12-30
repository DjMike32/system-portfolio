// Real recordings: the two public production stores and the Ortonova admin built from
// its own repo in demo mode (no .env, so it runs on the fictional data seeded in
// src/lib/api.js). Navigation, scrolling and hovering only: nothing is submitted.
// Usage: node scripts/previews/record-live.mjs [mixedgames|aura-espanola|ortonova ...]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { extname, join } from 'node:path'
import { FPS, H, W, WORK, deliver, launch, loopMaster, readManifest, workDir } from './lib.mjs'

const ORTONOVA_REPO = '/home/djmike/projects/dental-clinic-admin'
const ORTONOVA_DIST = join(WORK, 'ortonova', 'dist')
const ORTONOVA_ORIGIN = 'http://ortonova.demo'

// A tour is a list of keys on the output clock: scroll position, pointer position and
// one-off actions (a nav click). Every output frame sets the interpolated state and takes a
// screenshot, so scrolling is perfectly smooth even when the page renders slowly.
const RAW = 10 // seconds recorded; the loop keeps 9 and cross-fades the last one into the start

const TOURS = {
  mixedgames: {
    url: 'https://mixed-games-hn.vercel.app/',
    poster: 0.5,
    async prepare(page) {
      // Box art loads lazily and cards fade in on first sight: walk the page once before recording.
      for (let y = 0; y < 5000; y += 500) {
        await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y)
        await page.waitForTimeout(250)
      }
      await page.waitForLoadState('networkidle')
    },
    keys: [
      { t: 0, y: 0, x: 640, py: 640 },
      { t: 2.4, y: 0, x: 640, py: 640 },
      { t: 4, y: 600, x: 1097, py: 146 },
      { t: 4.2, y: 600, x: 1097, py: 146, nav: /^6 jugadores/ },
      // The pointer ends in the left margin: a hovered tutorial plays in real time and would jump here.
      { t: 5.8, y: 600, x: 30, py: 600 },
      { t: 7.6, y: 2490 },
      { t: RAW, y: 2490 },
    ],
  },
  'aura-espanola': {
    url: 'https://aura-espanola.vercel.app/',
    poster: 0.5,
    async prepare(page) {
      // Hide the cookie notice instead of answering it: no consent is recorded.
      await page.evaluate(() => {
        for (const el of document.querySelectorAll('body *')) {
          if (/analítica propia/.test(el.textContent ?? '') && el.querySelectorAll('button').length >= 2 && el.children.length < 8) {
            el.style.display = 'none'
          }
        }
      })
    },
    keys: [
      { t: 0, y: 0, x: 640, py: 600 },
      { t: 1.8, y: 0 },
      { t: 3.6, y: 760 },
      { t: 4.2, y: 760 },
      { t: 5.8, y: 1560, x: 640, py: 300 },
      { t: 6.8, y: 1560 },
      { t: 8.4, y: 2380, x: 380, py: 330 },
      { t: RAW, y: 2380 },
    ],
  },
  ortonova: {
    url: `${ORTONOVA_ORIGIN}/`,
    poster: 1,
    async prepare(page) {
      await page.getByRole('button', { name: /Procedimientos/ }).first().click()
      await page.waitForTimeout(800)
    },
    keys: [
      { t: 0, y: 0, x: 640, py: 700 },
      { t: 1.4, y: 0 },
      { t: 3, y: 300, x: 640, py: 520 },
      { t: 3.6, y: 300, nav: /Inventario/ },
      { t: 4.2, y: 0, x: 700, py: 470 },
      { t: 5.6, x: 700, py: 600 },
      { t: 6.6, nav: /Caja/ },
      { t: RAW, y: 0, x: 900, py: 560 },
    ],
  },
}

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)

/** Value of `prop` at time t: eased between the keys that set it, held outside them. */
function at(keys, prop, t) {
  const ks = keys.filter((k) => k[prop] !== undefined)
  if (!ks.length) return undefined
  if (t <= ks[0].t) return ks[0][prop]
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i].t) {
      const a = ks[i - 1], b = ks[i]
      return a[prop] + (b[prop] - a[prop]) * ease((t - a.t) / (b.t - a.t))
    }
  }
  return ks.at(-1)[prop]
}

async function record(page, id, keys) {
  const dir = join(workDir(id), 'frames')
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const pending = keys.filter((k) => k.nav)
  for (let i = 0; i < RAW * FPS; i++) {
    const t = i / FPS
    while (pending.length && pending[0].t <= t) {
      await page.getByRole('button', { name: pending.shift().nav }).first().click()
    }
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(at(keys, 'y', t)))
    await page.mouse.move(at(keys, 'x', t), at(keys, 'py', t))
    await page.screenshot({ path: join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 })
  }
  return join(dir, 'f%04d.jpg')
}

/** Fresh demo-mode build of the Ortonova admin: a copy of the repo without any .env file. */
function buildOrtonova() {
  const src = join(WORK, 'ortonova', 'src')
  rmSync(src, { recursive: true, force: true })
  execFileSync('rsync', ['-a', '--exclude', 'node_modules', '--exclude', 'dist', '--exclude', '.env*', '--exclude', '*.jpeg', '--exclude', '*.jpg', '--exclude', '.git', `${ORTONOVA_REPO}/`, `${src}/`])
  execFileSync('ln', ['-sfn', join(ORTONOVA_REPO, 'node_modules'), join(src, 'node_modules')])
  const env = { ...process.env }
  for (const k of Object.keys(env)) if (/SUPABASE/i.test(k)) delete env[k]
  execFileSync('npx', ['vite', 'build', '--outDir', ORTONOVA_DIST, '--emptyOutDir'], { cwd: src, env, stdio: 'ignore' })
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }

/** Serves the build from memory through request interception (no server) and blocks every other host. */
async function serveOrtonova(context) {
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== ORTONOVA_ORIGIN) return route.abort()
    let file = join(ORTONOVA_DIST, decodeURIComponent(url.pathname))
    if (url.pathname.endsWith('/') || !existsSync(file)) file = join(ORTONOVA_DIST, 'index.html')
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? 'application/octet-stream' })
  })
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TOURS)
const manifest = readManifest()
const browser = await launch()
try {
  for (const id of ids) {
    const t = TOURS[id]
    if (!t) throw new Error(`no tour for ${id}`)
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'es-HN', reducedMotion: 'no-preference' })
    if (id === 'ortonova') {
      buildOrtonova()
      await serveOrtonova(context)
    }
    const page = await context.newPage()
    await page.goto(t.url, { waitUntil: 'networkidle', timeout: 60_000 })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1200)
    await t.prepare?.(page)
    const frames = await record(page, id, t.keys)
    const master = loopMaster(id, ['-framerate', String(FPS), '-i', frames], 0, RAW - 1, `scale=${W}:${H}`)
    deliver(id, master, t.poster, manifest[id].source)
    await context.close()
  }
} finally {
  await browser.close()
}
