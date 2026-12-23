// Cue-based Web Animations for the demo pages. An element with data-at="2.4" (seconds)
// and data-cue="fade|type|out|in|glow" changes state at that moment and every element
// returns to its opening state at the end of the loop, so the clip loops seamlessly.
// The renderer seeks document.getAnimations(), which includes these.
const T = Number(document.documentElement.dataset.loop) * 1000
const BACK = [0.94, 0.98] // fraction of the loop where everything returns to the start

const CUES = {
  fade: [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }, 260, 'cubic-bezier(.16,1,.3,1)'],
  type: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }, 650, 'steps(26)'],
  out: [{ transform: 'none' }, { transform: 'translateY(-100%)' }, 180, 'cubic-bezier(.16,1,.3,1)'],
  in: [{ transform: 'translateY(100%)' }, { transform: 'none' }, 180, 'cubic-bezier(.16,1,.3,1)'],
}

for (const el of document.querySelectorAll('[data-at]')) {
  const at = (Number(el.dataset.at) * 1000) / T
  const cue = el.dataset.cue ?? 'fade'
  if (cue === 'glow') {
    const k = getComputedStyle(el).getPropertyValue('--k').trim()
    const rest = getComputedStyle(el).borderColor
    el.animate(
      [
        { borderColor: rest, offset: 0 },
        { borderColor: rest, offset: at },
        { borderColor: k, offset: at + 0.01 },
        { borderColor: k, offset: at + 0.08 },
        { borderColor: rest, offset: Math.min(at + 0.16, BACK[0]) },
        { borderColor: rest, offset: 1 },
      ],
      { duration: T, iterations: Infinity },
    )
    continue
  }
  const [from, to, ms, easing] = CUES[cue]
  const end = Math.min(at + ms / T, BACK[0] - 0.001)
  el.animate(
    [
      { ...from, offset: 0 },
      { ...from, offset: at, easing },
      { ...to, offset: end },
      { ...to, offset: BACK[0], easing: 'ease-in' },
      { ...from, offset: BACK[1] },
      { ...from, offset: 1 },
    ],
    { duration: T, iterations: Infinity, fill: 'both' },
  )
}
