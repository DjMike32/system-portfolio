// Renders the labeled synthetic demo pages (pages/<id>.html) frame by frame.
// Every page is pure CSS animation on one loop length (<html data-loop="8">),
// so seeking document.getAnimations() gives a deterministic, seamless loop.
// Usage: node scripts/previews/render-synthetic.mjs [id...]
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { FPS, H, HERE, W, deliver, launch, master, readManifest, workDir } from './lib.mjs'

const PAGES = join(HERE, 'pages')
const all = readdirSync(PAGES).filter((f) => f.endsWith('.html')).map((f) => f.replace('.html', ''))
const ids = process.argv.slice(2).length ? process.argv.slice(2) : all
const manifest = readManifest()

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
  for (const id of ids) {
    const html = readFileSync(join(PAGES, `${id}.html`), 'utf8')
    const loop = Number(/data-loop="([\d.]+)"/.exec(html)?.[1] ?? 8)
    const posterAt = Number(/data-poster="([\d.]+)"/.exec(html)?.[1] ?? loop / 2)
    await page.goto(pathToFileURL(join(PAGES, `${id}.html`)).href, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const dir = workDir(id)
    rmSync(join(dir, 'frames'), { recursive: true, force: true })
    const frames = Math.round(loop * FPS)
    for (let i = 0; i < frames; i++) {
      await page.evaluate((ms) => {
        for (const a of document.getAnimations()) {
          a.pause()
          a.currentTime = ms
        }
      }, (i * 1000) / FPS)
      await page.screenshot({ path: join(dir, 'frames', `f${String(i).padStart(4, '0')}.png`) })
    }
    const file = master(id, ['-framerate', String(FPS), '-i', join(dir, 'frames', 'f%04d.png')], `scale=${W}:${H}`, loop)
    deliver(id, file, posterAt, manifest[id]?.source ?? `synthetic demo page scripts/previews/pages/${id}.html`)
  }
} finally {
  await browser.close()
}
