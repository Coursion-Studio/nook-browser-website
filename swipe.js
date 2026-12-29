(function () {
  'use strict'

  const lean = 1.8, starts = 6, share = .22, nudge = 24, flick = 10, rest = 140

  window.nookSwipe = function (el, o) {
    const last = o.count - 1
    const clamp = i => Math.max(0, Math.min(last, i))
    const across = () => o.width ? o.width() : el.clientWidth
    const usable = () => across() >= 120
    let down = null, dragged = false

    const pull = (over, width) => {
      const room = width * .18
      return room * (1 - 1 / (over / room * .55 + 1))
    }
    function follow(from, at, dx) {
      const width = across(), v = from - dx / width
      if (at === 0 && v < 0) return -pull(-v * width, width) / width
      if (at === last && v > last) return last + pull((v - last) * width, width) / width
      return Math.max(at - 1, Math.min(at + 1, clamp(v)))
    }
    function landing(at, dx, step) {
      const far = Math.abs(dx) > across() * share
      const quick = Math.abs(dx) > nudge && Math.abs(step) > flick && step * dx > 0
      return far || quick ? clamp(at + (dx < 0 ? 1 : -1)) : at
    }

    el.addEventListener('pointerdown', event => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
      if (!usable() || event.target.closest('input, textarea')) return
      down = { id: event.pointerId, x: event.clientX, y: event.clientY, on: false, pts: [] }
    })

    el.addEventListener('pointermove', event => {
      if (!down || event.pointerId !== down.id) return
      const dx = event.clientX - down.x, dy = event.clientY - down.y
      if (!down.on) {
        if (Math.hypot(dx, dy) < starts) return
        if (Math.abs(dx) < lean * Math.abs(dy)) { down = null; return }
        down.on = true
        down.x = event.clientX
        down.at = o.at()
        down.from = o.get()
        if (o.take) o.take()
        try { el.setPointerCapture(event.pointerId) } catch (e) {}
        el.classList.add('swiping')
      }
      down.pts.push({ t: event.timeStamp, x: event.clientX })
      if (down.pts.length > 6) down.pts.shift()
      o.drag(follow(down.from, down.at, event.clientX - down.x))
    })

    function finish(event, cancelled) {
      if (!down || event.pointerId !== down.id) return
      const was = down
      down = null
      if (!was.on) return
      el.classList.remove('swiping')
      dragged = true
      setTimeout(() => { dragged = false }, 80)
      const dx = event.clientX - was.x
      const b = was.pts[was.pts.length - 1], a = was.pts.find(p => b.t - p.t <= 60)
      const held = event.timeStamp - b.t > 80
      const step = !held && a && b.t > a.t ? (b.x - a.x) / (b.t - a.t) * 16 : 0
      o.settle(cancelled ? was.at : landing(was.at, dx, step))
    }
    el.addEventListener('pointerup', event => finish(event, false))
    el.addEventListener('pointercancel', event => finish(event, true))

    el.addEventListener('click', event => {
      if (!dragged) return
      event.preventDefault()
      event.stopPropagation()
    }, true)
    el.addEventListener('dragstart', event => event.preventDefault())

    let turn = null, timer = 0

    function letGo() {
      if (!turn || turn.done || !turn.on) return
      turn.done = true
      o.settle(landing(turn.at, turn.dx, turn.step))
    }
    el.addEventListener('wheel', event => {
      if (event.ctrlKey || !usable() || down) return
      const unit = event.deltaMode === 1 ? 16 : 1, dx = -event.deltaX * unit, dy = event.deltaY * unit, size = Math.abs(dx)
      const again = turn && turn.done && turn.on && size > 12 && size > turn.low * 2.5
      if (!turn || again) turn = { on: false, up: false, done: false, dx: 0, step: 0, peak: 0, low: Infinity, fading: 0, x: 0, y: 0 }
      clearTimeout(timer)
      timer = setTimeout(() => { letGo(); turn = null }, rest)
      if (turn.up) return
      if (!turn.on) {
        turn.x += dx
        turn.y += dy
        if (Math.hypot(turn.x, turn.y) < starts) { if (size > Math.abs(dy)) event.preventDefault(); return }
        if (Math.abs(turn.x) < lean * Math.abs(turn.y)) { turn.up = true; return }
        turn.on = true
        turn.at = o.at()
        turn.from = o.get()
        if (o.take) o.take()
      }
      event.preventDefault()
      turn.low = Math.min(turn.low, size)
      if (turn.done) return
      turn.dx += dx
      if (dx * turn.step < 0) turn.peak = 0
      turn.fading = size <= Math.abs(turn.step) && size < turn.peak * .6 ? turn.fading + 1 : 0
      turn.peak = Math.max(turn.peak, size)
      turn.step = dx
      o.drag(follow(turn.from, turn.at, turn.dx))
      if (turn.fading >= 5 || Math.abs(turn.dx) >= across()) letGo()
    }, { passive: false })
  }

  window.nookTint = function (win, tints) {
    return {
      mix(v) {
        const low = Math.max(0, Math.min(tints.length - 1, Math.floor(v))), high = Math.min(tints.length - 1, low + 1)
        const part = Math.max(0, Math.min(1, v - low))
        win.classList.add('mixing')
        win.style.setProperty('--space', 'color-mix(in srgb, var(' + tints[high] + ') ' + (part * 100).toFixed(1) + '%, var(' + tints[low] + '))')
      },
      clear() {
        win.classList.remove('mixing')
        win.style.removeProperty('--space')
      }
    }
  }
})()
