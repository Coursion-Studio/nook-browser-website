// What can be done in each tab, and what each plays once when you stop on it: a page with its ads gone, the spaces, tabs
// tidied, twenty tabs falling asleep, an extension, what comes over from another browser, a tab that is on all three devices,
// and everything Nook does. How a play starts, waits and is handed over is in stage.js. Nothing here is kept or sent anywhere.

(function () {
  'use strict'

  const $ = id => document.getElementById(id)
  const root = document.documentElement
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const wait = ms => new Promise(done => setTimeout(done, ms))
  if (!$('shield')) return

  const { show, again } = window.nookStage
  document.addEventListener('nook-again', event => again(event.detail.tab))

  // From one look to another: the old one fades off the new.
  function fade(thing, change, old) {
    if (still.matches) return change()
    const was = old || thing.cloneNode(true)
    for (const one of [was, ...was.querySelectorAll('[id]')]) one.removeAttribute('id')
    was.classList.add('was')
    was.setAttribute('aria-hidden', 'true')
    for (const [side, long] of [['left', thing.offsetLeft], ['top', thing.offsetTop], ['width', thing.offsetWidth], ['height', thing.offsetHeight]]) was.style[side] = long + 'px'
    thing.after(was)
    change()
    was.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }).finished.then(() => was.remove())
  }

  // As tall as the taller of its two looks, so that nothing under it moves when it goes from one to the other.
  const rooms = []
  function roomFor(thing, turn) {
    const measure = () => {
      thing.style.minHeight = ''
      const one = thing.offsetHeight
      turn()
      const other = thing.offsetHeight
      turn()
      thing.style.minHeight = Math.max(one, other) + 'px'
    }
    rooms.push(measure)
    measure()
  }
  let wide = innerWidth, soon = 0
  new ResizeObserver(() => {
    if ($('page').clientWidth === wide) return
    wide = $('page').clientWidth
    clearTimeout(soon)
    soon = setTimeout(() => $('page').keep(() => { for (const measure of rooms) measure() }), 120)
  }).observe($('page'))

  // The curves and the tweens the small windows below move by.
  const mix = (a, b, p) => a + (b - a) * p

  // Nook's springs, as SwiftUI's spring(response, dampingFraction): a curve, how long it takes to settle, and the same as a CSS linear() easing.
  function springOf(response, damping) {
    const w0 = 2 * Math.PI / response, z = Math.min(damping, .999), wd = w0 * Math.sqrt(1 - z * z)
    const x = t => 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + z * w0 / wd * Math.sin(wd * t))
    let settle = 0
    for (let t = 0; t < 4; t += .002) if (Math.abs(1 - x(t)) > .001) settle = t
    const points = []
    for (let i = 0; i <= 32; i++) points.push(i === 32 ? 1 : +x(settle * i / 32).toFixed(3))
    return { ms: Math.round((settle + .01) * 1000), easing: 'linear(' + points.join(', ') + ')', at: p => p >= 1 ? 1 : x(settle * p) }
  }
  const calmSpring = springOf(.5, .94), listSpring = springOf(.26, .86)
  function sprung(from, to, spring, fn) {
    if (still.matches) { fn(to); return () => {} }
    const t0 = performance.now()
    let id = 0
    const step = now => {
      const p = Math.min(1, (now - t0) / spring.ms)
      fn(mix(from, to, spring.at(p)))
      if (p < 1) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }
  const springly = spring => ({ duration: still.matches ? 1 : spring.ms, easing: still.matches ? 'linear' : spring.easing })

  // A tab opened: its row joins the list, and the white highlight glides to it from where it was.
  function opened(col, row, from, grow = true) {
    if (still.matches || !row || !row.offsetParent) return
    const box = col.getBoundingClientRect(), b = row.getBoundingClientRect()
    if (grow) row.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], springly(listSpring))
    if (!from) return
    const hl = document.createElement('i')
    hl.className = 'nk-hl'
    Object.assign(hl.style, { left: b.left - box.left + 'px', top: b.top - box.top + 'px', width: b.width + 'px', height: b.height + 'px' })
    col.prepend(hl)
    row.classList.add('under')
    hl.animate([{ transform: 'translateY(' + (from.top - b.top) + 'px)' }, { transform: 'none' }], springly(calmSpring)).finished.then(() => {
      hl.remove()
      row.classList.remove('under')
    }, () => {})
  }
  window.nookMotion = { sprung, springly, calmSpring, listSpring, opened }

  // ---- Shield: nine pieces of noise on a recipe page. Each flies into its own card in the tray, and each card puts it back ----

  const same = $('same'), flight = $('flight')
  const count = $('count'), badge = $('badge'), shield = $('shield-button'), all = $('all')
  const noises = [...$('slots').querySelectorAll('.slot')].map(slot => ({
    slot, well: slot.querySelector('.well'), ghost: slot.querySelector('.ghost'), key: slot.dataset.noise, caught: true, clone: null
  }))
  const parts = {
    tags: { face: '.sh-tags', keep: 'max-width' },
    app: { room: '.takes-room.app', face: '.asks-app', keep: 'grid-template-rows' },
    push: { face: '.asks-push' },
    news: { face: '.asks-news' },
    strip: { room: '.takes-room.strip', face: '.ad.across', keep: 'grid-template-rows' },
    side: { face: '.ad.tall' },
    sticky: { face: '.asks-sticky' },
    video: { face: '.asks-video' },
    cookies: { face: '.asks-cookies' }
  }
  for (const noise of noises) {
    const part = parts[noise.key]
    noise.face = same.querySelector(part.face)
    noise.el = part.room ? same.querySelector(part.room) : noise.face
    noise.keep = part.keep || 'none'
  }
  const FLY = 560
  let turn = 0

  const rel = thing => {
    const a = thing.getBoundingClientRect(), b = same.getBoundingClientRect()
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }
  }
  const flush = () => same.getBoundingClientRect()

  function tally() {
    const n = noises.filter(noise => noise.caught).length
    count.textContent = badge.textContent = n
    all.setAttribute('aria-pressed', String(n > 0))
    all.setAttribute('aria-label', n ? 'Shield on, ' + n + ' caught' : 'Shield off')
  }

  function snap(noise) {
    if (noise.clone) noise.clone.remove()
    noise.clone = null
    same.classList.toggle('with-' + noise.key, !noise.caught)
    noise.el.style.transition = noise.el.style.opacity = ''
    noise.slot.setAttribute('aria-checked', String(noise.caught))
    noise.ghost.style.opacity = ''
    tally()
  }
  const settle = () => { turn++; for (const noise of noises) { noise.caught = true; snap(noise) } }

  function whereOn(list) {
    const was = same.className
    same.classList.add('measuring')
    for (const noise of list) same.classList.add('with-' + noise.key)
    const at = list.map(noise => rel(noise.face))
    same.className = was + ' measuring'
    flush()
    same.classList.remove('measuring')
    return at
  }

  function tileOf(noise, r) {
    const s = rel(noise.well)
    const k = Math.min(s.w / r.w, s.h / r.h, 1)
    return 'translate(' + (s.x + (s.w - r.w * k) / 2 - r.x) + 'px, ' + (s.y + (s.h - r.h * k) / 2 - r.y) + 'px) scale(' + k + ')'
  }

  function copyOf(noise, r) {
    const k = noise.face.cloneNode(true)
    const look = getComputedStyle(noise.face)
    k.style.cssText = 'inset: auto; left: ' + r.x + 'px; top: ' + r.y + 'px; width: ' + r.w + 'px; height: ' + r.h + 'px; margin: 0; max-width: none; box-sizing: border-box; opacity: 1; visibility: visible; transform: none; transition: none;'
    if (noise.key === 'tags') Object.assign(k.style, { color: look.color, display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', borderRadius: '6px', background: 'var(--tile)' })
    flight.append(k)
    return k
  }

  const hide = noise => {
    noise.el.style.transitionProperty = noise.keep
    noise.el.style.opacity = '0'
  }
  function reveal(noise) {
    noise.el.style.transition = 'none'
    noise.el.style.opacity = ''
    flush()
    noise.el.style.transition = ''
  }

  function travel(noise, k, tile, out) {
    const frames = out
      ? [{ transform: tile, opacity: 0 }, { transform: tile, opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }]
      : [{ transform: 'none', opacity: 1 }, { transform: tile, opacity: 1, offset: .78 }, { transform: tile, opacity: 0 }]
    return k.animate(frames, { duration: FLY, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' }).finished
  }

  function pop(noise) {
    noise.well.animate([{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.3, 1.4, .5, 1)' })
  }

  function catchIt(noise) {
    noise.caught = true
    const r = rel(noise.face)
    same.classList.remove('with-' + noise.key)
    if (still.matches) return snap(noise)
    const k = noise.clone = copyOf(noise, r)
    hide(noise)
    noise.ghost.style.opacity = '0'
    travel(noise, k, tileOf(noise, r), false).then(() => {
      if (noise.clone !== k) return
      snap(noise)
      pop(noise)
    }, () => {})
  }

  function putBack(noise) {
    noise.caught = false
    noise.slot.setAttribute('aria-checked', 'false')
    tally()
    const [r] = whereOn([noise])
    same.classList.add('with-' + noise.key)
    if (still.matches) return snap(noise)
    const k = noise.clone = copyOf(noise, r)
    hide(noise)
    travel(noise, k, tileOf(noise, r), true).then(() => {
      if (noise.clone !== k) return
      k.remove()
      noise.clone = null
      reveal(noise)
    }, () => {})
  }

  for (const noise of noises) {
    noise.slot.addEventListener('click', () => {
      snap(noise)
      if (noise.caught) putBack(noise)
      else catchIt(noise)
    })
  }

  async function flipAll() {
    const mine = ++turn
    const on = noises.some(noise => !noise.caught)
    for (const noise of noises) {
      if (mine !== turn) return
      if (noise.caught === on) continue
      snap(noise)
      if (on) catchIt(noise)
      else putBack(noise)
      if (!still.matches) await wait(90)
    }
  }
  for (const button of [shield, all]) button.addEventListener('click', event => { if (event.isTrusted) flipAll() })

  async function spill(wait) {
    const at = whereOn(noises)
    for (const noise of noises) {
      noise.caught = false
      noise.slot.setAttribute('aria-checked', 'false')
    }
    tally()
    for (const [i, noise] of noises.entries()) {
      same.classList.add('with-' + noise.key)
      hide(noise)
      const k = noise.clone = copyOf(noise, at[i])
      const go = () => travel(noise, k, tileOf(noise, at[i]), true).then(() => {
        if (noise.clone !== k) return
        k.remove()
        noise.clone = null
        reveal(noise)
      }, () => {})
      if (still.matches) { k.remove(); noise.clone = null; reveal(noise); continue }
      go()
      await wait(40)
    }
  }

  show('shield', async ({ wait, press, rest }) => {
    await wait(700)
    await spill(wait)
    await wait(FLY + 500)
    await press(shield, () => {})
    await wait(200)
    for (const noise of noises) {
      catchIt(noise)
      await wait(150)
    }
    await wait(FLY + 300)
    rest()
  }, settle, settle, { free: true })
  settle()

  // ---- Spaces: eighteen tabs in one column, then Work, Home and Travel, each with its own tint and its own mail login: one by its dot, two by a swipe ----

  {
    const tab = $('spaces'), win = tab.querySelector('.nk'), view = tab.querySelector('.sp-view'), track = tab.querySelector('.sp-track')
    const pgs = [...tab.querySelectorAll('.sp-pg')], dots = [...tab.querySelectorAll('.sp-dot')], pad = tab.querySelector('.sp-pad')
    const said = $('sp-said'), roll = tab.querySelector('.sp-roll'), bar = win.querySelector('.nk-dots')
    const counts = [18, 7, 6, 5], names = ['All tabs', 'Work', 'Home', 'Travel']
    const tint = window.nookTint(win, ['--t-amber', '--t-graphite', '--t-blue', '--t-teal'])
    let s = 0, at = -1, lead = 0, cancel = () => {}, inView = false
    function paint(v) {
      s = v
      track.style.setProperty('--s', v.toFixed(4))
      roll.style.setProperty('--s', Math.max(0, Math.min(3, v)).toFixed(4))
      pgs.forEach((el, i) => { el.style.opacity = Math.max(0, 1 - Math.abs(v - i) * 1.6).toFixed(3) })
    }
    function turn(i) {
      if (i === at) return
      at = i
      win.dataset.space = i
      bar.style.setProperty('--di', i)
      for (const one of dots) one.setAttribute('aria-pressed', String(+one.dataset.i === i))
      said.textContent = names[i] + ', ' + (i === 0 ? counts[0] + ' tabs in sight' : counts[i] + ' in sight, of 18')
    }
    const peek = i => dots.forEach((one, j) => one.classList.toggle('peek', j === i))
    function go(i) {
      cancel()
      tint.clear()
      turn(i)
      if (still.matches && Math.abs(s - i) > .001) for (const one of [view, win.querySelector('.sp-pages')]) one.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })
      cancel = sprung(s, i, calmSpring, paint)
    }
    function drag(v) {
      cancel()
      tint.mix(v)
      paint(v)
    }
    function clear() {
      peek(-1)
      pad.className = 'sp-pad'
      if (at >= 0 && Math.abs(s - at) > .001) go(at)
    }
    for (const one of dots) one.addEventListener('click', () => go(+one.dataset.i))
    function begin(why) {
      lead = 0
      clear()
      if (why === 'play') {
        if (win.dataset.fold === 'shut') { win.querySelector('.nk-fold').click(); lead = 600 }
        if (at) { go(0); lead = Math.max(lead, 560) }
      } else if (why === 'stop') go(still.matches ? 3 : 0)
      else { cancel(); tint.clear(); turn(still.matches ? 3 : 0); paint(at) }
    }
    const reach = 60
    const mine = show('spaces', async ({ wait, to, press, carry, along, finger, rest }) => {
      const wide = pad.offsetParent !== null
      await wait(300 + lead)
      finger(!wide)
      await to(dots[1])
      peek(1)
      await press(dots[1], () => go(1), .5, .5, 80)
      await wait(520)
      peek(-1)
      async function swipe(i) {
        if (still.matches) {
          if (wide) { pad.classList.add('up', 'read'); await wait(900) } else await to(view, .5, .6)
          go(i)
          return wait(700)
        }
        const from = at, room = view.clientWidth, far = .62
        if (!wide) {
          const panel = track.children[from]
          await carry(panel, 520, k => drag(from + far * k), .82, .56, i === 2 ? 620 : 360)
          go(i)
          return wait(760)
        }
        pad.style.setProperty('--dx', 0)
        pad.classList.add('touch')
        await wait(220)
        await along(560, k => { pad.style.setProperty('--dx', (-reach * k).toFixed(2)); drag(from + far * k) })
        go(i)
        pad.classList.remove('touch')
        await wait(620)
      }
      if (wide) {
        await to(view, .56, .62)
        pad.classList.add('up')
        await wait(300)
      }
      await swipe(2)
      await swipe(3)
      pad.classList.remove('up')
      await wait(260)
      pad.classList.remove('read')
      rest()
    }, begin, clear)
    window.nookSwipe(tab.querySelector('.sp-col'), { count: 4, get: () => s, at: () => at, drag, settle: go, take: () => { mine.take(); peek(-1) } })
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting }, { threshold: .5 }).observe(tab.querySelector('.same'))
    addEventListener('keydown', event => {
      if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || !/^[1-4]$/.test(event.key)) return
      if (!inView && !tab.contains(document.activeElement)) return
      event.preventDefault()
      mine.take()
      peek(-1)
      go(+event.key - 1)
    })
    begin()
  }

  // ---- Tidy tabs: twelve loose tabs from three errands lift, each group takes its own in turn, the groups are named, and two of them fold to a line ----

  {
    const tab = $('tidy-tabs'), win = tab.querySelector('.nk'), list = tab.querySelector('.td-list'), rows = [...list.querySelectorAll('.td-t')]
    const key = tab.querySelector('.td-key'), note = tab.querySelector('.nk-put'), roll = tab.querySelector('.sp-roll'), said = $('td-said')
    const bands = [...list.querySelectorAll('.td-b')].map((el, g) => ({ el, head: el.querySelector('.td-h'), name: el.querySelector('b'), tabs: rows.filter(row => +row.dataset.g === g) }))
    const calmly = [2 * Math.PI / .5, .94], landing = [2 * Math.PI / .4, .9]
    const lift = 80, gap = 80
    const turns = bands.map((one, g) => g).sort((a, b) => bands[b].tabs.length - bands[a].tabs.length)
    let made = [], loose = [...rows], folded = [false, false, false], named = [0, 0, 0]
    let queue = [], lead = 0, inView = false, rolled = 0, unroll = () => {}, clock = 0, frame = 0

    const parts = new Map()
    for (const el of [...rows, ...bands.map(one => one.el)]) parts.set(el, {})
    const unit = { y: 'px', h: 'px', in: '', o: '', k: '' }
    function draw(el) {
      const its = parts.get(el)
      for (const name in its) {
        const v = its[name].x
        el.style.setProperty('--' + name, (name === 'o' && its.in ? v * (1 - its.in.x * (1 - its.in.x)) : v).toFixed(4) + unit[name])
      }
    }
    function put(el, name, x) { parts.get(el)[name] = { x, to: x, v: 0, by: calmly } }
    function aim(el, name, to, by) {
      const one = parts.get(el)[name]
      if (!one || !by || still.matches) return put(el, name, to)
      if (one.to === to) return
      one.to = to
      one.by = by
    }
    function step(now) {
      let left = Math.min(.05, (now - clock) / 1000), moving = false
      clock = now
      for (; left > 0; left -= .004) {
        const t = Math.min(.004, left)
        for (const its of parts.values()) for (const name in its) {
          const one = its[name]
          if (one.x === one.to) continue
          one.v += (one.by[0] * one.by[0] * (one.to - one.x) - 2 * one.by[0] * one.by[1] * one.v) * t
          one.x += one.v * t
        }
      }
      for (const [el, its] of parts) {
        let live = false
        for (const name in its) {
          const one = its[name], near = unit[name] ? .05 : .001
          if (one.x === one.to) continue
          live = true
          if (Math.abs(one.to - one.x) < near && Math.abs(one.v) < near * 20) { one.x = one.to; one.v = 0 }
        }
        if (live) { draw(el); moving = true }
      }
      frame = moving ? requestAnimationFrame(step) : 0
    }

    function place(by) {
      const look = getComputedStyle(win), row = parseFloat(look.getPropertyValue('--row')), head = parseFloat(look.getPropertyValue('--head'))
      let y = 0
      for (const g of made) {
        const { el, tabs } = bands[g], tall = head + 4 + (folded[g] ? 0 : tabs.length * (row + 2))
        const fresh = by && el.inert
        el.inert = false
        if (fresh) { put(el, 'y', y); put(el, 'h', tall); put(el, 'o', 0); put(el, 'k', .96) }
        aim(el, 'y', y, by)
        aim(el, 'h', tall, by)
        aim(el, 'o', 1, by)
        aim(el, 'k', 1, by)
        tabs.forEach((one, i) => {
          aim(one, 'y', y + head + 4 + i * (row + 2), by)
          aim(one, 'in', 1, by)
          aim(one, 'o', folded[g] ? 0 : 1, by)
          one.setAttribute('aria-hidden', String(folded[g]))
        })
        y += tall + 6
      }
      bands.forEach(({ el }, g) => {
        if (made.includes(g)) return
        el.inert = true
        aim(el, 'o', 0, by)
        aim(el, 'k', .96, by)
      })
      loose.forEach((one, i) => {
        aim(one, 'y', y + i * (row + 2), by)
        aim(one, 'in', 0, by)
        aim(one, 'o', 1, by)
        one.removeAttribute('aria-hidden')
      })
      for (const el of parts.keys()) draw(el)
      if (by && !still.matches && !frame) { clock = performance.now(); frame = requestAnimationFrame(step) }
    }
    function dress() {
      bands.forEach(({ head, name }, g) => {
        head.setAttribute('aria-expanded', String(!folded[g]))
        head.classList.toggle('naming', named[g] === 1)
        name.textContent = named[g] === 2 ? head.dataset.name : head.dataset.site
      })
    }
    function count(quick) {
      const to = made.length ? 1 : 0
      said.textContent = to ? '12 tabs in 3 groups' : '12 loose tabs'
      unroll()
      unroll = sprung(rolled, to, quick ? { ms: 1, at: () => 1 } : calmSpring, v => { rolled = v; roll.style.setProperty('--s', v.toFixed(4)) })
    }
    const fade = () => { if (still.matches) list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }) }

    function later(ms, kind, what) {
      const one = { kind, what }
      one.id = setTimeout(() => { queue = queue.filter(other => other !== one); what() }, ms)
      queue.push(one)
    }
    function drop(kind) {
      const gone = queue.filter(one => one.kind === kind)
      queue = queue.filter(one => one.kind !== kind)
      for (const one of gone) clearTimeout(one.id)
      return gone
    }
    const hurry = () => { for (const one of drop('move')) one.what() }
    function gather(steps, finish) {
      if (still.matches) {
        fade()
        for (const one of steps) one.apply()
        finish()
        return
      }
      for (const one of steps) for (const row of one.tabs) row.classList.add('lift')
      steps.forEach((one, i) => later(lift + i * gap, 'move', () => {
        one.apply()
        for (const row of one.tabs) row.classList.remove('lift')
        place(calmly)
      }))
      later(lift + (steps.length - 1) * gap, 'move', finish)
    }

    function tell(words) {
      note.firstElementChild.textContent = words
      note.classList.add('up')
      drop('note')
      later(8000, 'note', hush)
    }
    function hush() {
      drop('note')
      if (note.contains(document.activeElement)) key.focus({ preventScroll: true })
      note.classList.remove('up')
    }
    function tidy() {
      hurry()
      if (made.length) return tell('Every tab already has its place')
      drop('name')
      folded = [false, false, false]
      gather(turns.map(g => ({ tabs: bands[g].tabs, apply() {
        made = [g, ...made]
        loose = loose.filter(row => !bands[g].tabs.includes(row))
        named[g] = 1
        dress()
      } })), () => {
        place(landing)
        count()
        tell('12 tabs put in 3 groups')
        turns.forEach((g, i) => later(700 + i * 300, 'name', () => { named[g] = 2; dress() }))
      })
    }
    function undo() {
      hurry()
      hush()
      drop('name')
      if (!made.length) return
      gather(made.map(g => ({ tabs: bands[g].tabs, apply() {
        made = made.filter(one => one !== g)
        loose = [...bands[g].tabs, ...loose]
      } })), () => {
        loose = [...rows]
        place(landing)
        count()
      })
    }
    function fold(g) {
      hurry()
      folded[g] = !folded[g]
      fade()
      dress()
      place(calmly)
    }
    function set(done) {
      for (const kind of ['move', 'name', 'note']) drop(kind)
      note.classList.remove('up')
      for (const row of rows) row.classList.remove('lift')
      made = done ? [0, 1, 2] : []
      loose = done ? [] : [...rows]
      folded = [done, done, false]
      named = named.map(() => done ? 2 : 0)
      cancelAnimationFrame(frame)
      frame = 0
      dress()
      place()
      count(true)
    }

    key.addEventListener('click', tidy)
    note.querySelector('button').addEventListener('click', undo)
    bands.forEach(({ head }, g) => head.addEventListener('click', () => fold(g)))
    function begin(why) {
      lead = 0
      if (why === 'play' && win.dataset.fold === 'shut') { win.querySelector('.nk-fold').click(); lead = 600 }
      hurry()
      if ((why === 'play' || (why === 'stop' && !still.matches)) && made.length) { undo(); lead = Math.max(lead, still.matches ? 300 : 820) }
      else if (why !== 'play') set(still.matches)
    }
    const mine = show('tidy-tabs', async ({ wait, press, rest }) => {
      await wait(300 + lead)
      await press(key, tidy)
      await wait(1700)
      await press(bands[0].head, () => fold(0), .62, .5)
      await wait(300)
      await press(bands[1].head, () => fold(1), .62, .5)
      await wait(500)
      rest()
    }, begin, hurry)
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting }, { threshold: .5 }).observe(tab.querySelector('.same'))
    addEventListener('keydown', event => {
      if (!event.ctrlKey || !event.metaKey || event.altKey || event.shiftKey || event.key.toLowerCase() !== 't') return
      if (!inView && !tab.contains(document.activeElement)) return
      event.preventDefault()
      mine.take()
      tidy()
    })
    new ResizeObserver(() => { if (!frame && !queue.some(one => one.kind === 'move')) place() }).observe(win)
    begin()
  }

  // ---- Sleeping tabs ----

  const sleepy = $('sleeping-tabs')
  const tabs = [...sleepy.querySelectorAll('.sl-t')], slots = [...sleepy.querySelectorAll('.slot')]
  const pg = sleepy.querySelector('.sl-pop'), gb = $('sl-gb'), freed = $('sl-freed'), back = $('sl-n')
  const nAwake = $('sl-aw'), nAsleep = $('sl-as'), nGone = $('sl-lg')
  const weights = [2.6, 1.2, .4], woke = new Set()
  let sleepAt = 2, cancel = () => {}
  const gbAt = x => x <= 1 ? mix(weights[0], weights[1], x) : mix(weights[1], weights[2], x - 1)
  const stateOf = (i, x) => {
    if (i < 2 || woke.has(i)) return 0
    const d = (i % 7) * .07
    return x >= 1.55 + d ? 2 : x >= .45 + d ? 1 : 0
  }
  function paint(x) {
    sleepAt = x
    tabs.forEach((tab, i) => { const z = stateOf(i, x); tab.dataset.z = z; tab.classList.toggle('zz', z > 0) })
    let asleep = 0, gone = 0
    for (let i = 0; i < 20; i++) {
      const s = stateOf(i, x)
      if (s === 1) asleep++
      else if (s === 2) gone++
    }
    const g = gbAt(x), f = weights[0] - g
    pg.style.setProperty('--u', (g / weights[0]).toFixed(4))
    gb.textContent = g.toFixed(1) + ' GB'
    freed.textContent = f > .05 ? f.toFixed(1) + ' GB back' : ''
    back.textContent = f.toFixed(1)
    nAwake.textContent = 20 - asleep - gone
    nAsleep.textContent = asleep
    nGone.textContent = gone
    const near = Math.round(x)
    for (const slot of slots) slot.setAttribute('aria-checked', String(+slot.dataset.i === near))
  }
  function glide(to, ms) {
    cancel()
    if (still.matches) return paint(to)
    const from = sleepAt, begin = performance.now()
    let frame = 0
    const step = now => {
      const p = Math.min(1, (now - begin) / ms), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2
      paint(mix(from, to, e))
      if (p < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    cancel = () => cancelAnimationFrame(frame)
  }
  const choose = to => { woke.clear(); glide(to, 700) }
  const settleSleep = () => { cancel(); woke.clear(); paint(2) }
  for (const slot of slots) slot.addEventListener('click', () => choose(+slot.dataset.i))
  $('sl-all').addEventListener('click', () => choose(Math.round(sleepAt) === 2 ? 0 : 2))
  tabs.forEach((tab, i) => tab.addEventListener('click', () => {
    if (tab.dataset.z === '0') return
    woke.add(i)
    paint(sleepAt)
  }))
  show('sleeping-tabs', async ({ wait, press, rest }) => {
    cancel()
    woke.clear()
    paint(0)
    await wait(500)
    await press(slots[1], () => choose(1))
    await wait(900)
    await press(slots[2], () => choose(2))
    await wait(900)
    rest()
  }, settleSleep, settleSleep)
  settleSleep()

  // ---- Chrome extensions: a sign-in page, and three real ones from the store, each added with one press ----

  const xtab = $('chrome-extensions'), xrow = xtab.querySelector('.xw'), xcards = [...xtab.querySelectorAll('.xs')]
  const xcount = $('x-n'), xnums = [...xtab.querySelectorAll('.xn')]
  let xturn = 0
  const xcard = key => xtab.querySelector('.xs[data-x="' + key + '"]')
  function xset(key, on, fly) {
    const card = xcard(key), bars = [...xtab.querySelectorAll('.xb[data-x="' + key + '"]')], bar = bars.find(one => one.offsetParent) || bars[0]
    card.setAttribute('aria-checked', String(on))
    for (const one of bars) one.classList.toggle('on', on)
    xrow.classList.toggle(key, on)
    xcount.textContent = xcards.filter(one => one.getAttribute('aria-checked') === 'true').length
    if (key === 'ub') {
      const mine = ++xturn
      if (!on || !fly || still.matches) for (const n of xnums) n.textContent = on ? 9 : 0
      else {
        let i = 0
        const tick = () => { if (mine !== xturn) return; i++; for (const n of xnums) n.textContent = i; if (i < 9) setTimeout(tick, 70) }
        tick()
      }
    }
    if (on && fly && !still.matches) {
      const mark = card.querySelector('.off img'), img = card.querySelector('.on img'), shown = img && img.getBoundingClientRect().width > 0
      const a = bar.getBoundingClientRect(), b = (shown ? img : card.querySelector('.xwell')).getBoundingClientRect(), r = xtab.getBoundingClientRect()
      const size = shown ? b.width : 20, cx = b.left + b.width / 2 - r.left, cy = b.top + b.height / 2 - r.top
      const f = document.createElement('img')
      f.src = mark.src
      f.alt = ''
      f.className = 'xfly'
      xtab.append(f)
      f.animate([{ transform: 'translate(' + (a.left - r.left + 2) + 'px, ' + (a.top - r.top + 2) + 'px) scale(.7)', opacity: 1 }, { transform: 'translate(' + (cx - size / 2) + 'px, ' + (cy - size / 2) + 'px) scale(' + size / 26 + ')', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.22, .8, .28, 1)' }).onfinish = () => f.remove()
    }
  }
  const xall = on => { for (const key of ['op', 'ub', 'gr']) xset(key, on, false) }
  for (const card of xcards) card.addEventListener('click', event => { if (event.isTrusted) xset(card.dataset.x, card.getAttribute('aria-checked') !== 'true', true) })
  show('chrome-extensions', async ({ wait, press, rest }) => {
    xall(false)
    await wait(500)
    for (const key of ['op', 'ub', 'gr']) {
      await press(xcard(key), () => xset(key, true, true))
      await wait(500)
    }
    await wait(300)
    rest()
  }, () => xall(true), () => xall(true))

  // ---- Other browsers: Arc beside Nook, and what comes over when you move in ----

  const otab = $('others'), oname = $('mv-name'), ocount = $('mv-n'), onew = otab.querySelector('.mvnew')
  const osrc = [...otab.querySelectorAll('.mvsrc')], ocards = [...otab.querySelectorAll('.mvc')], ooses = [...otab.querySelectorAll('[name="mv-os"]')]
  const onames = { arc: 'Arc', chrome: 'Chrome', edge: 'Edge', brave: 'Brave', firefox: 'Firefox' }
  const oorder = ['spaces', 'fav', 'pins', 'marks', 'hist']
  const ogroup = { spaces: 'g-spaces', fav: 'g-fav', pins: 'g-pins', marks: 'g-pins' }
  let src = 'arc', oturn = 0

  function opick(one) {
    src = one
    for (const button of osrc) button.setAttribute('aria-pressed', String(button.dataset.src === one))
    oname.textContent = onames[one]
    for (const col of otab.querySelectorAll('.mvcol')) col.classList.toggle('marks-only', one !== 'arc')
  }
  function oempty() {
    oturn++
    for (const card of ocards) card.classList.add('off'), card.classList.remove('na')
    onew.classList.remove('g-fav', 'g-spaces', 'g-pins')
    ocount.textContent = 0
  }
  function oarrive(i, quick) {
    const card = ocards.find(one => one.dataset.k === oorder[i])
    if (card.hasAttribute('data-arc') && src !== 'arc') { card.classList.add('off', 'na'); return }
    card.classList.remove('off')
    if (ogroup[oorder[i]]) onew.classList.add(ogroup[oorder[i]])
    ocount.textContent = ocards.filter(one => !one.classList.contains('off')).length
    const b = card.querySelector('b'), n = +b.dataset.n
    if (quick || still.matches) return void (b.textContent = n.toLocaleString('en-GB'))
    const mine = oturn, from = performance.now()
    const tick = () => {
      if (mine !== oturn) return
      const part = Math.min(1, (performance.now() - from) / 400)
      b.textContent = Math.round(n * part).toLocaleString('en-GB')
      if (part < 1) requestAnimationFrame(tick)
    }
    tick()
  }
  async function obring(quick, pause = wait) {
    oempty()
    const mine = oturn
    for (let i = 0; i < oorder.length; i++) {
      oarrive(i, quick)
      if (!quick && !still.matches) { await pause(300); if (mine !== oturn) return }
    }
  }
  function owhere(which) {
    for (const input of ooses) input.checked = input.value === which
  }
  function orest() {
    owhere('w')
    opick('arc')
    oempty()
    for (let i = 0; i < oorder.length; i++) oarrive(i, true)
  }
  for (const button of osrc) button.addEventListener('click', event => { if (event.isTrusted) { opick(button.dataset.src); obring(false) } })
  otab.querySelector('.mvgo').addEventListener('click', event => { if (event.isTrusted) obring(false) })
  for (const input of ooses) input.addEventListener('change', () => {
    opick(src)
    obring(false)
  })
  show('others', async ({ wait, press, rest }) => {
    owhere('w')
    opick('chrome')
    oempty()
    await wait(600)
    await press(otab.querySelector('.mvsrc[data-src="arc"]'), () => opick('arc'))
    await wait(300)
    await press(otab.querySelector('.mvgo'), () => {})
    await obring(false, wait)
    await wait(600)
    rest()
  }, orest, orest)

  // ---- PC, Mac and iPhone: Lisbon flights opened on one is on the other two a moment later ----

  const dtab = $('devices'), drow = dtab.querySelector('.dvrow')
  const dorder = ['pc', 'mac', 'ph']
  const dnames = [['Lisbon flights', 'h4'], ['Hotel, Alfama', 'h2'], ['Tram 28 times', 'h5']]
  let dmany = 1, dlater = []
  const dlist = device => dtab.querySelector('.dvd[data-d="' + device + '"] .dvt')
  function dadd(device, [name, hue]) {
    const list = dlist(device)
    for (const one of list.querySelectorAll('.new')) one.classList.remove('new')
    const item = document.createElement('li')
    item.className = 'new'
    const mark = document.createElement('i')
    mark.className = hue
    item.append(mark, name)
    list.append(item)
    while (list.children.length > 5) list.firstElementChild.remove()
    drow.classList.add('go')
  }
  function dclear() {
    for (const timer of dlater) clearTimeout(timer)
    dlater = []
    for (const device of dorder) for (const one of [...dlist(device).children].slice(2)) one.remove()
    drow.classList.remove('go')
  }
  function drest() {
    dclear()
    for (const device of dorder) dadd(device, dnames[0])
    dmany = 1
  }
  function dopen(from) {
    const one = dnames[dmany++ % dnames.length]
    ;[from, ...dorder.filter(device => device !== from)].forEach((device, i) => {
      if (!i || still.matches) return dadd(device, one)
      dlater.push(setTimeout(() => dadd(device, one), 450 + i * 250))
    })
  }
  for (const button of dtab.querySelectorAll('.dvplus')) button.addEventListener('click', event => { if (event.isTrusted) dopen(button.closest('.dvd').dataset.d) })
  show('devices', async ({ wait, press, rest }) => {
    dclear()
    await wait(500)
    await press(dtab.querySelector('.pc .dvplus'), () => dadd('pc', dnames[0]))
    await wait(550)
    dadd('mac', dnames[0])
    await wait(250)
    dadd('ph', dnames[0])
    await wait(1700)
    rest()
  }, drest, drest)

  // ---- Everything it does: five shelves, sifted by device, with a count for each; the shortcuts and the themes are in it ----

  const cells = [...$('cells').querySelectorAll('.evc')], shelves = [...$('cells').querySelectorAll('.evs')], about = $('about'), sift = $('sift')
  const sum = $('ev-sum'), say = $('ev-say')
  const whoseLine = { '': 'across all three', w: 'on Windows', m: 'on the Mac', i: 'on the iPhone' }
  function tell(one) {
    for (const cell of cells) cell.classList.toggle('shown', cell === one)
    sum.hidden = !!one
    say.hidden = !one
    say.textContent = one ? one.dataset.about : ''
  }

  // The keys of the device looked at; before one is chosen, those of the visitor's own.
  const board = $('board'), mine = /Mac/.test(navigator.platform) && !navigator.maxTouchPoints ? 'm' : 'w'
  function keysOf(value) {
    if (value !== 'i') for (const key of board.querySelectorAll('kbd')) key.textContent = (value || mine) === 'm' ? key.dataset.mac : key.dataset.pc
    board.classList.toggle('off', value === 'i')
  }
  const keys = $('keys')
  function lay(open) {
    keys.setAttribute('aria-expanded', String(open))
    board.hidden = !open
  }
  keys.addEventListener('click', () => {
    lay(board.hidden)
    if (!board.hidden) board.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'instant' : 'smooth' })
  })

  function siftTo(value) {
    let all = 0
    for (const cell of cells) cell.classList.toggle('off', !!value && !!cell.dataset.on && !cell.dataset.on.includes(value))
    for (const shelf of shelves) {
      const n = [...shelf.querySelectorAll('.evc')].filter(cell => !cell.classList.contains('off')).length
      shelf.querySelector('.evh b').textContent = n
      all += n
    }
    $('ev-n').textContent = all
    $('ev-on').textContent = whoseLine[value]
    keysOf(value)
    for (const input of sift.querySelectorAll('input')) input.checked = input.value === value
  }
  // A theme says its own line, as the rows do. A finger that presses the row it opened shuts it again.
  let shut = false
  for (const one of [...cells, ...$('chooser').querySelectorAll('label')]) {
    const tellIt = () => tell(one)
    one.addEventListener('pointerdown', event => { shut = event.pointerType !== 'mouse' && one.classList.contains('shown') })
    one.addEventListener('pointermove', event => { if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) tellIt() })
    one.addEventListener('focusin', tellIt)
    one.addEventListener('click', () => { tell(shut ? null : one); shut = false })
    one.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') tell(null) })
    one.addEventListener('focusout', () => tell(null))
  }
  const everyWhere = () => { tell(null); siftTo('') }
  show('everything', async ({ wait, press, rest }) => {
    everyWhere()
    await wait(400)
    for (const [title, value] of [['Mac', 'm'], ['iPhone', 'i'], ['Everything', '']]) {
      await press(sift.querySelector('label[title="' + title + '"]'), () => siftTo(value))
      await wait(700)
    }
    rest()
  }, everyWhere, everyWhere)
  for (const input of sift.querySelectorAll('input')) input.addEventListener('change', () => siftTo(input.value))
  sift.hidden = false
  lay($('page').clientWidth > 640)
})()
