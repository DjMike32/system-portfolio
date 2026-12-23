// Real vertical exports (1080x1920) laid on the table as linen cards: Chromium renders the
// table and the cards once, ffmpeg drops each muted clip into its card's art window.
// Usage: node scripts/previews/compose.mjs [videos|merge-balls ...]
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { FPS, H, HERE, W, deliver, launch, loopMaster, readManifest, workDir } from './lib.mjs'

const EXPORTS = '/home/djmike/projects/videos/exports'
const RAW = 10 // seconds per clip; the loop keeps 9 and cross-fades the last one into the start

const SETS = {
  videos: {
    poster: 4,
    art: [306, 544],
    clips: [
      { name: 'Cabo', src: `${EXPORTS}/juegos/cabo-tutorial.mp4`, at: 4 },
      { name: 'Sushi Go!', src: `${EXPORTS}/juegos/sushi-go-tutorial.mp4`, at: 62 },
      { name: 'Deep Sea Adventure', src: `${EXPORTS}/juegos/deep-sea-adventure-tutorial.mp4`, at: 42 },
    ],
  },
  'merge-balls': {
    poster: 8.6,
    // the board, title and merge row sit in the middle 3:4 of the 9:16 frame
    crop: 'crop=1080:1440:0:180,',
    art: [480, 640],
    clips: [
      { src: `${EXPORTS}/merge-balls.mp4`, at: 52 },
      { src: `${EXPORTS}/merge-balls.mp4`, at: 89.8 },
    ],
  },
}

const table = pathToFileURL(join(HERE, 'pages', '_table.css')).href

function frameHtml({ art: [aw, ah], clips }) {
  const cards = clips
    .map((c, i) => `<section class="card"><header><i></i>${c.name ? `<h2>${c.name}</h2>` : ''}</header><div class="art" data-clip="${i}" style="width:${aw}px;height:${ah}px"></div></section>`)
    .join('')
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${table}"><style>
    body { display: flex; align-items: center; justify-content: center; gap: 44px; }
    .card { padding: 0 12px 12px; border-radius: 16px; background:
      repeating-linear-gradient(0deg, rgb(27 23 20 / 0.03) 0 1px, transparent 1px 3px),
      repeating-linear-gradient(90deg, rgb(27 23 20 / 0.025) 0 1px, transparent 1px 3px), var(--stock);
      box-shadow: 0 0 0 1px rgb(95 89 81 / 0.6), 0 2px 2px rgb(10 6 3 / 0.45), 0 26px 40px -16px rgb(10 6 3 / 0.8); }
    header { display: flex; align-items: center; gap: 10px; height: 46px; margin: 0 -12px 12px; padding: 0 16px; border-radius: 16px 16px 0 0;
      background: var(--jade); border-bottom: 3px solid #1f5940; color: #fff; }
    header i { width: 14px; height: 14px; border-radius: 50%; background: #fff; flex: none; }
    header h2 { font-family: 'Hepta Slab', serif; font-weight: 700; font-size: 20px; letter-spacing: -0.01em; }
    .art { background: #000; border-radius: 6px; }
  </style></head><body>${cards}</body></html>`
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SETS)
const manifest = readManifest()
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
  for (const id of ids) {
    const set = SETS[id]
    const dir = workDir(id)
    writeFileSync(join(dir, 'frame.html'), frameHtml(set))
    await page.goto(pathToFileURL(join(dir, 'frame.html')).href, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const holes = await page.$$eval('[data-clip]', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y) } }))
    const bg = join(dir, 'frame.png')
    await page.screenshot({ path: bg })

    const [aw, ah] = set.art
    const inputs = ['-loop', '1', '-framerate', String(FPS), '-i', bg]
    let graph = ''
    let last = '0:v'
    set.clips.forEach((c, i) => {
      inputs.push('-ss', String(c.at), '-t', String(RAW), '-i', c.src)
      graph += `[${i + 1}:v]${set.crop ?? ''}fps=${FPS},scale=${aw}:${ah}:flags=lanczos,setpts=PTS-STARTPTS[c${i}];`
      graph += `[${last}][c${i}]overlay=${holes[i].x}:${holes[i].y}:shortest=1[o${i}];`
      last = `o${i}`
    })
    const raw = join(dir, 'raw.mp4')
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', graph.slice(0, -1).replace(/\[o\d+\]$/, ''), '-t', String(RAW), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', raw], { stdio: 'inherit' })
    deliver(id, loopMaster(id, raw, 0, RAW - 1, `scale=${W}:${H}`), set.poster, manifest[id].source)
  }
} finally {
  await browser.close()
}
