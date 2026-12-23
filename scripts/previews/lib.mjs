// Shared helpers for the preview pipeline: Chromium lookup, master -> webm/mp4/webp
// encoding inside the size budget, provenance embedding and the budget check.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT = resolve(HERE, '../..')
export const OUT = join(ROOT, 'public/previews')
export const MANIFEST = join(ROOT, 'src/content/previews.json')
export const WORK = process.env.PREVIEWS_WORK || join(homedir(), '.cache/portfolio-previews')
export const W = 1280
export const H = 800
export const FPS = 30
export const BUDGET = { webm: 1_200_000, mp4: 1_500_000, minSec: 6, maxSec: 10 }
const IMPECCABLE =
  '/home/djmike/.claude/plugins/cache/impeccable/impeccable/4.9.2/skills/impeccable/scripts/impeccable'

export function findChrome() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME
  const base = join(homedir(), '.cache', 'ms-playwright')
  if (!existsSync(base)) return null
  for (const d of readdirSync(base).filter((n) => n.startsWith('chromium-'))) {
    for (const c of [join(base, d, 'chrome-linux64', 'chrome'), join(base, d, 'chrome-linux', 'chrome')]) {
      if (existsSync(c)) return c
    }
  }
  return null
}

// The WSL image has no emoji font, so headless Chromium draws tofu boxes where the real
// stores show emoji. Borrow the Windows emoji/symbol fonts (and Segoe UI, the system-ui face
// several of the apps declare) through a private fontconfig.
function fontconfig() {
  const dir = join(WORK, 'fonts')
  mkdirSync(dir, { recursive: true })
  for (const f of ['seguiemj.ttf', 'seguisym.ttf', 'segoeui.ttf', 'seguisb.ttf', 'segoeuib.ttf']) {
    const src = join('/mnt/c/Windows/Fonts', f)
    if (existsSync(src) && !existsSync(join(dir, f))) copyFileSync(src, join(dir, f))
  }
  const conf = join(WORK, 'fonts.conf')
  writeFileSync(conf, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>${dir}</dir><cachedir>${join(WORK, 'fc-cache')}</cachedir></fontconfig>`)
  return conf
}

export async function launch() {
  const { chromium } = await import('playwright-core')
  const executablePath = findChrome()
  if (!executablePath) throw new Error('Chromium not found in ~/.cache/ms-playwright')
  // One Chromium at a time on this machine (9 GB RAM); the debugging port is fixed to 5190.
  return chromium.launch({
    executablePath,
    args: ['--remote-debugging-port=5190', '--hide-scrollbars'],
    env: { ...process.env, FONTCONFIG_FILE: fontconfig() },
  })
}

export function workDir(id) {
  const dir = join(WORK, id)
  mkdirSync(dir, { recursive: true })
  return dir
}

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })

export function probe(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,codec_name:format=duration',
    '-of', 'json', file,
  ]).toString()
  const j = JSON.parse(out)
  const s = j.streams[0]
  const audio = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', file]).toString().trim()
  return { width: s.width, height: s.height, codec: s.codec_name, duration: Number(j.format.duration), audio: audio !== '' }
}

/** Near-lossless 1280x800 30 fps master from any ffmpeg input + filter graph. */
export function master(id, inputArgs, filter, seconds) {
  const file = join(workDir(id), 'master.mp4')
  ff([...inputArgs, '-t', String(seconds), '-vf', `${filter},fps=${FPS},format=yuv420p`, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', file])
  return file
}

/**
 * Seamless loop master: `len` seconds of the input (a file or ffmpeg input args) starting at `start + fade`, whose last
 * `fade` seconds cross-fade into the head, so the final frame meets the first one.
 */
export function loopMaster(id, input, start, len, filter, fade = 1) {
  const inputArgs = Array.isArray(input) ? input : ['-i', input]
  const file = join(workDir(id), 'master.mp4')
  const g =
    `[0:v]${filter},fps=${FPS},format=yuv420p,split[a][b];` +
    `[a]trim=start=${fade}:duration=${len},setpts=PTS-STARTPTS[m];` +
    `[b]trim=duration=${fade},setpts=PTS-STARTPTS[h];` +
    `[m][h]xfade=transition=fade:duration=${fade}:offset=${len - fade}`
  ff(['-ss', String(start), '-t', String(len + fade), ...inputArgs, '-filter_complex', g, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', file])
  return file
}

/** Encode the deliverables from a master and embed the raster provenance. */
export function deliver(id, masterFile, posterAt, origin) {
  mkdirSync(OUT, { recursive: true })
  const webm = join(OUT, `${id}.webm`)
  const mp4 = join(OUT, `${id}.mp4`)
  const webp = join(OUT, `${id}.webp`)

  for (let crf = 34; ; crf += 3) {
    ff(['-i', masterFile, '-an', '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', webm])
    if (statSync(webm).size <= BUDGET.webm || crf > 60) break
  }
  for (let crf = 24; ; crf += 2) {
    ff(['-i', masterFile, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4])
    if (statSync(mp4).size <= BUDGET.mp4 || crf > 40) break
  }
  const png = join(workDir(id), 'poster.png')
  ff(['-ss', String(posterAt), '-i', masterFile, '-frames:v', '1', png])
  execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', png, '-o', webp])
  execFileSync(IMPECCABLE, ['embed-prompt', webp, '--prompt', `origin: ${origin}`], { stdio: 'ignore' })
  console.log(`${id}: webm ${kb(webm)} · mp4 ${kb(mp4)} · webp ${kb(webp)}`)
}

const kb = (f) => `${Math.round(statSync(f).size / 1024)} KB`

export function readManifest() {
  return JSON.parse(readFileSync(MANIFEST, 'utf8'))
}

export function writeManifest(m) {
  writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + '\n')
}

/** Returns a list of problems; empty means every preview is inside the budget. */
export function check() {
  const problems = []
  for (const [id, entry] of Object.entries(readManifest())) {
    if (typeof entry.synthetic !== 'boolean') problems.push(`${id}: synthetic must be boolean`)
    if (!entry.source || entry.source.startsWith('plan:')) problems.push(`${id}: source still a plan`)
    const webp = join(OUT, `${id}.webp`)
    if (!existsSync(webp)) problems.push(`${id}: missing poster`)
    else {
      const p = probe(webp)
      if (p.width !== W || p.height !== H) problems.push(`${id}: poster ${p.width}x${p.height}`)
      if (!existsSync(`${webp}.json`)) problems.push(`${id}: poster without provenance`)
    }
    if (entry.video === false) continue
    for (const ext of ['webm', 'mp4']) {
      const f = join(OUT, `${id}.${ext}`)
      if (!existsSync(f)) { problems.push(`${id}: missing ${ext}`); continue }
      const p = probe(f)
      const want = ext === 'webm' ? 'vp9' : 'h264'
      if (p.codec !== want) problems.push(`${id}.${ext}: codec ${p.codec}`)
      if (p.audio) problems.push(`${id}.${ext}: has audio`)
      if (!((p.width === 1280 && p.height === 800) || (p.width === 960 && p.height === 600))) problems.push(`${id}.${ext}: ${p.width}x${p.height}`)
      if (p.duration < BUDGET.minSec - 0.05 || p.duration > BUDGET.maxSec + 0.05) problems.push(`${id}.${ext}: ${p.duration.toFixed(2)} s`)
      if (statSync(f).size > BUDGET[ext]) problems.push(`${id}.${ext}: ${statSync(f).size} bytes over budget`)
    }
    if (isFaststart(join(OUT, `${id}.mp4`)) === false) problems.push(`${id}.mp4: moov not at start`)
  }
  return problems
}

function isFaststart(file) {
  if (!existsSync(file)) return null
  const head = readFileSync(file).subarray(0, 64 * 1024).toString('latin1')
  const moov = head.indexOf('moov')
  const mdat = head.indexOf('mdat')
  return moov !== -1 && (mdat === -1 || moov < mdat)
}
