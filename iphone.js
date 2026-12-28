// The iPhone section: Nook on an iPhone, moved the way the app moves it. The dial (its angles, its reach, what is picked,
// the springs it opens and closes on) is ios/Sources/ArcDial.swift and mac/Sources/Nook/DialPick.swift put into this
// language, the drags are PhoneRoot.swift's and ColumnView.swift's. A finger, a mouse and the play all come through the same
// four calls: grab, pull, drop, cancel. Everything is measured in points of a screen 376 wide.

(function () {
  'use strict'

  const root = document.getElementById('ip')
  if (!root || !window.nookStage) return

  const $ = (what, of = root) => of.querySelector(what)
  const all = (what, of = root) => [...of.querySelectorAll(what)]
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const less = () => still.matches
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
  const approach = (x, target, tau, dt) => x + (target - x) * (1 - Math.exp(-dt / tau))
  const over = Symbol('over')

  // ---- The spaces and their tabs ----

  const kinds = ['slate', 'blue', 'teal']
  const names = ['Work', 'Home', 'Travel']
  const first = [['plan', 'notes', 'cal'], ['weather', 'salad', 'bike', 'bread'], ['ferry', 'map', 'hotel', 'tram']]
  const pages = {
    salad: ['Red cabbage salad', 'f-bread', 'Red cabbage'], bike: ['Bike repair', 'f-bike'], bread: ['Sourdough, step by step', 'f-bread', 'Sourdough'], weather: ['Weather', 'f-weather'],
    ferry: ['Ferry times', 'f-ferry'], map: ['Lisbon map', 'f-osm'], hotel: ['Harbour Hotel', 'f-hotel'], tram: ['Tram 28 route', 'f-tram'],
    plan: ['Q4 plan', 'f-doc'], notes: ['Standup notes', 'f-notes'], cal: ['Calendar', 'f-cal']
  }
  const titled = key => pages[key] ? pages[key][0] : 'New tab'

  const cards = {}
  for (const card of all('.ip-card[data-k]')) cards[card.dataset.k] = card
  cards.blank = $('.ip-blank')

  const screen = $('.ip-screen'), body = $('.ip-body'), side = $('.ip-side'), col = $('.ip-col'), track = $('.ip-track'), panels = all('.ip-panel')
  const dots = all('.ip-dots i'), pill = $('.ip-pill'), grabber = $('.ip-grab'), hosts = all('.ip-h'), dim = $('.ip-dim'), dialAt = $('.ip-dial'), chip = $('.ip-chip')
  const field = $('.ip-field'), marks = $('.ip-marks'), note = $('.ip-note'), touch = $('.ip-touch'), touchDot = $('circle', touch), touchWay = $('path', touch), trail = $('#ip-trail')
  const count = document.getElementById('ip-n'), said = document.getElementById('ip-said'), slots = all('.slot', document.getElementById('ip-slots'))
  const tint = nookTint(root, ['--t-graphite', '--t-blue', '--t-teal'])

  let spaces, at, closed, front, spare
  let noted = 0

  const here = () => spaces[at]
  const frontOf = i => spaces[i].front || 'blank'

  function restock() {
    spaces = first.map(tabs => ({ tabs: [...tabs], front: tabs[0] }))
    spaces[1].front = 'salad'
    closed = []
  }

  const use = (id, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true"><use href="#' + id + '"/></svg>'
  const row = (key, now) => '<span class="ip-row' + (now ? ' cur' : '') + '" data-k="' + key + '">' + use(pages[key][1], 'fav') + '<span>' + pages[key][0] + '</span>' + (now ? use('n-close') : '') + '</span>'

  function list() {
    spaces.forEach((space, i) => {
      $('.ip-rows', panels[i]).innerHTML = space.tabs.map(key => row(key, key === space.front)).join('')
      $('small', panels[i]).textContent = space.tabs.length
    })
    count.textContent = here().tabs.length
    count.nextElementSibling.textContent = here().tabs.length === 1 ? 'tab open' : 'tabs open'
  }

  function host(el, key) {
    const card = cards[key], blank = key === 'blank'
    el.classList.toggle('empty', blank)
    $('use', el).setAttribute('href', '#' + (blank ? 'n-search' : pages[key][1]))
    $('span', el).textContent = blank ? 'Search or enter address' : card.dataset.h
  }

  // ---- A spring, stepped by hand as the app steps it ----

  const spring = (x = 0) => ({ x, v: 0, to: x })
  function run(s, response, damping, dt) {
    const k = (2 * Math.PI / response) ** 2, c = 4 * Math.PI * damping / response, h = dt / 8
    for (let i = 0; i < 8; i++) {
      s.v += (k * (s.to - s.x) - c * s.v) * h
      s.x += s.v * h
    }
    if (Math.abs(s.to - s.x) < .002 && Math.abs(s.v) < .01) { s.x = s.to; s.v = 0; return true }
    return false
  }

  // ---- The dial ----

  const inner = 72, outer = 150, below = 27, floor = -10
  const hub = { x: 188, y: 706 }
  const wedges = { close: [122, 180], reopen: [62, 118], newTab: [0, 58] }
  const which = Object.keys(wedges)
  const paint = {}
  for (const w of which) paint[w] = { g: $('.' + w, dialAt), fill: all('path', $('.' + w, dialAt)), solid: $('.s', $('.' + w, dialAt)), label: $('.l', $('.' + w, dialAt)), said: $('.' + w, chip) }

  const dial = { mode: 'idle', dx: 0, dy: 0, held: spring(), unfold: spring(), chosenUnfold: spring(), ghost: spring(), t: 0, tipped: false, pick: null, chosen: null, can: false, faded: 0, solid: { close: 0, reopen: 0, newTab: 0 } }
  let fly = null      // a page on its way into a wedge, or out of one
  let faded = 1       // the same, where less motion is asked for

  function reach(dx, dy) {
    const x = dx, y = below - dy
    return clamp((Math.hypot(x, y) - below) / (inner - below)) * clamp(1 + y / below)
  }
  function picks(dx, dy, holding) {
    const x = dx, y = below - dy
    if (y < floor || Math.hypot(x, y) < inner - (holding ? 6 : 0)) return null
    const a = y < 0 ? (x < 0 ? 180 : 0) : Math.atan2(y, x) * 180 / Math.PI
    if (holding === 'close' && a > 117) return 'close'
    if (holding === 'newTab' && a < 63) return 'newTab'
    if (holding === 'reopen' && dial.can && a > 57 && a < 123) return 'reopen'
    if (a > 120) return 'close'
    if (a < 60) return 'newTab'
    return dial.can && a >= 62 && a <= 118 ? 'reopen' : null
  }

  function lift() {
    dial.held.x = Math.max(dial.unfold.x, dial.ghost.x, dial.mode === 'commit' ? dial.chosenUnfold.x : 0)
    dial.held.v = 0
    dial.ghost.x = dial.ghost.v = dial.ghost.to = 0
    dial.tipped = false
    dial.mode = 'drag'
    dial.chosen = null
    word()
    dial.pick = null
  }
  function word() {
    dial.can = closed.length > 0
    chip.firstElementChild.textContent = dial.can ? '‹ Close  ·  ↑ Reopen  ·  New tab ›' : '‹ Close  ·  New tab ›'
    $('.close em', chip).textContent = titled(front)
    $('.reopen em', chip).textContent = dial.can ? titled(closed[closed.length - 1].key) : ''
    $('.n text', dialAt).textContent = closed.length
  }
  function lower(vx, vy) {
    if (dial.mode !== 'drag') return
    dial.mode = 'cancel'
    dial.unfold.v = clamp((reach(dial.dx + vx / 60, dial.dy + vy / 60) - reach(dial.dx, dial.dy)) * 60, -14, 14)
    dial.pick = null
  }
  function tip() {
    if (dial.mode !== 'idle' || fly) return
    dial.t = 0
    dial.tipped = true
    word()
  }

  function commit(what) {
    dial.mode = 'commit'
    dial.chosen = what
    dial.chosenUnfold.x = dial.unfold.x
    dial.chosenUnfold.v = dial.unfold.v = 0
    land()
    if (what === 'close') close(true)
    else if (what === 'reopen') reopen(true)
    else blank()
  }

  // ---- What the tabs do ----

  function show(key, how) {
    const old = front
    front = key
    here().front = key === 'blank' ? null : key
    fly = how ? { ...how, old, p: spring(), n: spring() } : null
    if (fly) { fly.p.to = fly.n.to = 1; faded = 0 }
    host(hosts[0], old)
    host(hosts[1], key)
    if (!fly && old !== key) swap(old)
    list()
  }

  function close(flown, key = front) {
    if (key === 'blank') return
    const space = here(), i = space.tabs.indexOf(key)
    space.tabs.splice(i, 1)
    closed.push({ key, space: at, i })
    const next = key !== front ? front : space.tabs[Math.min(i, space.tabs.length - 1)] || 'blank'
    if (flown) show(next, { kind: 'close', flown: key })
    else show(next)
    put(titled(key) + ' closed')
    say(titled(key) + ' closed. ' + (next === 'blank' ? 'No tab is open.' : titled(next) + ' is in front.'))
  }
  function reopen(flown) {
    const last = closed.pop()
    if (!last) return
    put()
    if (last.space !== at) turn(last.space, true)
    const space = here()
    if (!space.tabs.includes(last.key)) space.tabs.splice(Math.min(last.i, space.tabs.length), 0, last.key)
    if (flown) show(last.key, { kind: 'reopen', flown: last.key })
    else show(last.key)
    say(titled(last.key) + ' is open again.')
  }
  function blank() {
    spare = front
    show('blank', { kind: 'newTab', flown: 'blank' })
    write(true)
    put()
    say('A new tab, with the address ready to type in.')
  }
  // Left without choosing, the blank page goes back to where it came from.
  function retreat() {
    write(false)
    if (front !== 'blank' || !spare || spare === 'blank') return
    if (fly && fly.kind !== 'newTab') land()
    const p = fly ? fly.p : spring(1)
    front = spare
    here().front = front
    fly = { kind: 'newTab', back: true, flown: 'blank', old: spare, p, n: spring(1) }
    p.to = 0
    faded = 0
    spare = null
    host(hosts[0], front)
    host(hosts[1], 'blank')
    list()
    say(titled(front) + ' is in front.')
  }
  function land() {
    if (!fly) return
    fly = null
    faded = 1
    host(hosts[1], front)
  }

  let gone = null   // the page that was in front, fading over the one that is now
  function swap(old) { gone = { key: old, t: 0 } }

  function step(way) {
    const { tabs } = here()
    if (tabs.length < 2) return
    const i = tabs.indexOf(front)
    show(tabs[(i + way + tabs.length) % tabs.length])
    put()
    say(titled(front) + ' is in front.')
  }

  function turn(i, silent) {
    if (i === at) return
    const old = front
    at = i
    front = frontOf(i)
    if (front !== old) swap(old)
    host(hosts[0], old)
    host(hosts[1], front)
    list()
    here().front = front === 'blank' ? null : front
    sv.to = i
    if (!silent) say(names[i] + ', ' + here().tabs.length + ' tabs.')
  }

  function put(words) {
    clearTimeout(noted)
    note.classList.toggle('up', !!words)
    if (!words) return
    $('span', note).textContent = words
    noted = setTimeout(() => note.classList.remove('up'), 8000)
  }
  let alone = false   // playing by itself: nothing is read out
  const say = words => { if (!alone) said.textContent = words }

  // ---- The address, open ----

  const writing = spring()
  let write0 = 0
  function write(on) {
    clearTimeout(write0)
    if (!on) { writing.to = 0; wake(); return }
    const free = Object.keys(pages).filter(key => !here().tabs.includes(key) && key !== 'cal').slice(0, 3)
    marks.innerHTML = '<small>Bookmarks</small>' + free.map(key => row(key)).join('')
    write0 = setTimeout(() => { writing.to = 1; wake() }, front === 'blank' ? 100 : 0)
  }
  function go(key) {
    const space = here(), i = space.tabs.indexOf(front)
    if (i < 0) space.tabs.push(key)
    else space.tabs[i] = key
    spare = null
    land()
    write(false)
    show(key)
    say(titled(key) + ' is open.')
  }

  const keys = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
  $('.ip-keys').innerHTML = keys.map(line => '<div>' + [...line].map(k => '<b>' + k + '</b>').join('') + '</div>').join('') + '<div><b class="mid">123</b><b class="wide">space</b><b>.</b><b class="mid go">go</b></div>'

  // ---- The column under the page, and the spaces in it ----

  const aside = 376 - 57
  const open = spring(), sv = spring(1), slide = { x: 0, from: 0, t: 1 }
  let openAt = 0, svAt = 1

  const opens = (progress, flung) => flung > 400 ? true : flung < -400 ? false : openAt ? progress > .66 : progress > .33
  function part(on) {
    open.to = on ? 1 : 0
    say(on ? 'The column is open: ' + names[at] + ', ' + here().tabs.length + ' tabs.' : 'The page is back.')
    wake()
  }
  function follow(dx) {
    const w = 313, v = by.from - dx / w, last = spaces.length - 1, room = w * .18
    const give = t => room * (1 - 1 / (t / room * .55 + 1)) / w
    if (v < 0 && svAt === 0) return -give(-v * w)
    if (v > last && svAt === last) return last + give((v - last) * w)
    return clamp(v, Math.max(0, svAt - 1), Math.min(last, svAt + 1))
  }

  // ---- The four gestures ----

  // A hand's movement only counts as one of the four once it has gone a little way: what it had gone by then (lx, ly) is
  // made up for in a few frames, so nothing starts with a jump.
  const by = { kind: null, x: 0, y: 0, nx: 0, ny: 0, lx: 0, ly: 0, from: 0, own: false }

  function grab(kind, x, y, nx = x, ny = y) {
    if (by.kind) cancel()
    by.kind = kind
    by.x = x
    by.y = y
    by.nx = nx
    by.ny = ny
    by.lx = nx - x
    by.ly = ny - y
    root.classList.add('held')
    about(kind)
    if (kind === 'lift') { lift(); put() }
    if (kind === 'pull') { openAt = open.to; by.from = open.x; open.v = 0 }
    if (kind === 'spaces') { svAt = Math.round(sv.x); by.from = sv.x; sv.v = 0 }
    if (kind === 'slide') slide.t = 1
    wake()
  }
  function pull(x, y) {
    if (!by.kind) return
    by.nx = x
    by.ny = y
    apply()
    wake()
  }
  function apply() {
    const dx = by.nx - by.x - by.lx, dy = by.ny - by.y - by.ly
    if (by.kind === 'lift') { dial.dx = dx; dial.dy = dy }
    if (by.kind === 'slide') slide.x = dx * .35
    if (by.kind === 'pull') open.x = open.to = clamp(by.from + dx / aside)
    if (by.kind === 'spaces') sv.x = sv.to = follow(dx)
  }
  function drop(vx = 0, vy = 0) {
    const kind = by.kind, dx = by.nx - by.x
    if (!kind) return
    letGo()
    if (kind === 'lift') {
      const what = picks(dx, by.ny - by.y, dial.pick)
      if (what && !(what === 'close' && front === 'blank')) commit(what)
      else lower(vx, vy)
    }
    if (kind === 'slide') {
      slide.from = slide.x
      slide.t = 0
      if (Math.abs(dx) > 70) step(dx < 0 ? 1 : -1)
    }
    if (kind === 'pull') { open.v = vx / aside; part(opens(open.x, vx)) }
    if (kind === 'spaces') {
      const quick = Math.abs(dx) > 24 && Math.abs(vx) > 600 && vx * dx > 0
      const to = Math.abs(dx) > 313 * .22 || quick ? clamp(svAt + (dx < 0 ? 1 : -1), 0, spaces.length - 1) : svAt
      sv.v = -vx / 313
      sv.to = to
      turn(to)
    }
  }
  function cancel() {
    const kind = by.kind
    if (!kind) return
    letGo()
    if (kind === 'lift') lower(0, 0)
    if (kind === 'slide') { slide.from = slide.x; slide.t = 0 }
    if (kind === 'pull') open.to = openAt
    if (kind === 'spaces') sv.to = svAt
  }
  function letGo() {
    by.kind = null
    root.classList.remove('held')
    wake()
  }

  // ---- Which of the four is told about ----

  const tells = all('.ip-tell > div')
  function about(kind) {
    if (root.dataset.g === kind) return
    root.dataset.g = kind
    for (const tell of tells) tell.classList.toggle('on', tell.dataset.g === kind)
    for (const slot of slots) slot.dataset.g === kind ? slot.setAttribute('aria-current', 'true') : slot.removeAttribute('aria-current')
  }

  // ---- The finger: a dot with a short tail ----

  const finger = { on: false, x: 0, y: 0, shown: 0, down: false, press: 0, been: [] }

  function tail(now) {
    const pts = finger.been = finger.been.filter(p => now - p[2] < 230)
    if (pts.length < 3 || Math.hypot(pts[0][0] - finger.x, pts[0][1] - finger.y) < 8) { touchWay.setAttribute('d', ''); return }
    const left = [], right = []
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
      const w = 10.5 * i / (pts.length - 1)
      left.push((p[0] - dy / l * w).toFixed(1) + ' ' + (p[1] + dx / l * w).toFixed(1))
      right.unshift((p[0] + dy / l * w).toFixed(1) + ' ' + (p[1] - dx / l * w).toFixed(1))
    })
    touchWay.setAttribute('d', 'M' + left.concat(right).join('L') + 'Z')
    const from = pts[0], to = pts[pts.length - 1]
    trail.setAttribute('x1', from[0]); trail.setAttribute('y1', from[1]); trail.setAttribute('x2', to[0]); trail.setAttribute('y2', to[1])
  }

  // ---- One clock for all of it ----

  let frame = 0, last = 0, asleep = true
  function wake() {
    if (!asleep) return
    asleep = false
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  function tick(now) {
    const dt = clamp((now - last) / 1000, .001, .05)
    last = now
    const calm = less()
    let busy = !!by.kind
    if (by.kind && (by.lx || by.ly)) {
      by.lx = Math.abs(by.lx) < .1 ? 0 : approach(by.lx, 0, .045, dt)
      by.ly = Math.abs(by.ly) < .1 ? 0 : approach(by.ly, 0, .045, dt)
      apply()
    }

    // the dial
    const was = dial.mode
    if (dial.mode === 'drag') {
      dial.held.to = 0
      run(dial.held, .3, 1, dt)
      dial.unfold.x = Math.max(reach(dial.dx, dial.dy), dial.held.x)
      dial.pick = picks(dial.dx, dial.dy, dial.pick)
      if (dial.pick === 'close' && front === 'blank') dial.pick = null
    } else if (dial.mode === 'cancel') {
      dial.unfold.to = 0
      if (run(dial.unfold, .35, .82, dt) && !(calm && dial.faded > 0)) dial.mode = 'idle'
    } else if (dial.mode === 'commit') {
      dial.unfold.to = 0
      run(dial.unfold, .35, .9, dt)
      dial.chosenUnfold.to = 0
      const shut = dial.chosen !== 'close' || !fly || fly.p.x > .45 ? run(dial.chosenUnfold, .45, .9, dt) : false
      if (shut && !(calm && dial.faded > 0)) { dial.mode = 'idle'; dial.chosen = null; dial.unfold.x = 0 }
    }
    const want = dial.mode === 'drag' ? dial.pick : dial.mode === 'commit' ? dial.chosen : null
    for (const w of which) dial.solid[w] = approach(dial.solid[w], w === want ? 1 : 0, .045, dt)
    dial.faded = clamp(dial.faded + (dial.mode === 'drag' && dial.unfold.x > .3 ? 1 : -1) * dt / .2)
    if (dial.tipped) {
      dial.t += dt
      dial.ghost.to = dial.t < 1.2 ? .55 : 0
      if (run(dial.ghost, .45, .9, dt) && dial.t > 1.5) dial.tipped = false
    } else dial.ghost.x = 0
    const resting = dial.mode === 'drag' && !by.kind && dial.faded === 1 && dial.solid.close > .999   // open, with less motion asked for
    if ((dial.mode !== 'idle' || was !== 'idle' || dial.tipped || which.some(w => dial.solid[w] > .002)) && !resting) busy = true

    // a page on its way
    if (fly) {
      busy = true
      faded = clamp(faded + dt / .2)
      const [response, damping] = fly.kind === 'close' ? [.42, .9] : fly.kind === 'reopen' ? [.5, .88] : [.5, .94]
      const a = run(fly.p, response, damping, dt), b = fly.kind === 'close' ? run(fly.n, .5, .94, dt) : true
      if (calm ? faded === 1 : a && b) land()
    }
    if (gone) { gone.t += dt / .2; if (gone.t >= 1) gone = null; busy = true }

    // the column, the spaces, the address
    if (by.kind !== 'pull' && !run(open, .5, .94, dt)) busy = true
    if (by.kind !== 'spaces') {
      if (!run(sv, .5, .94, dt)) busy = true
      else if (root.classList.contains('mixing')) { dress(); tint.clear() }
    }
    if (by.kind !== 'slide' && slide.t < 1) {
      slide.t = Math.min(1, slide.t + dt / .18)
      slide.x = slide.from * (1 - slide.t) ** 2
      busy = true
    }
    if (!run(writing, .42, .94, dt)) busy = true

    // the finger
    finger.shown = clamp(finger.shown + (finger.on ? 1 : -1) * dt / .16)
    finger.press = approach(finger.press, finger.down ? 1 : 0, .05, dt)
    if (finger.on || by.kind) finger.been.push([finger.x, finger.y, now])
    if (finger.shown > 0 || finger.been.length) busy = true

    draw(now, calm)
    if (busy) frame = requestAnimationFrame(tick)
    else asleep = true
  }
  function dress() {
    root.classList.remove(...kinds)
    root.classList.add(kinds[at])
  }

  // ---- And one picture of it ----

  const round = x => Math.round(x * 1000) / 1000
  const point = (cx, cy, r, a) => { a *= Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy - r * Math.sin(a)).toFixed(2) }
  function spans(w, f) {
    if (w === 'close') return [180 - 58 * f, 180, inner, outer + 0 * f]
    if (w === 'newTab') return [0, 58 * f, inner, outer]
    return [90 - 28 * f, 90 + 28 * f, inner * f, outer * f]
  }
  const mid = w => (wedges[w][0] + wedges[w][1]) / 2 * Math.PI / 180
  const toward = (w, s) => [(hub.x + 111 * Math.cos(mid(w)) - 188) * s, (hub.y - 111 * Math.sin(mid(w)) - 9 - 379) * s]

  function lay(card, x, y, s, o, shade, up) {
    if (card.hidden) card.hidden = false
    card.style.transform = x || y || s !== 1 ? 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + round(s) + ')' : ''
    card.style.opacity = o < 1 ? round(o) : ''
    card.style.setProperty('--dim-by', round(shade))
    card.classList.toggle('up', !!up)
    card.style.zIndex = up ? 2 : ''
  }

  function drawPages(calm) {
    const seen = new Set()
    const put = (key, ...how) => { seen.add(key); lay(cards[key], ...how) }
    if (fly && calm) {
      put(fly.back ? 'blank' : fly.old, 0, 0, 1, 1, 0)
      put(front, 0, 0, 1, faded, 0, true)
    } else if (fly) {
      const p = fly.p.x, s = clamp(p, 0, 1.2)
      if (fly.kind === 'close') {
        const n = fly.n.x
        put(front, 0, 0, .94 + .06 * n, 1, .35 * clamp(1 - n))
        if (p < 1) put(fly.flown, ...toward('close', s), Math.max(.06, 1 - .88 * p), 1 - smooth(.5, 1, p), 0, true)
      } else if (fly.kind === 'reopen') {
        const k = 1 - p
        put(fly.old, 0, 0, 1 - .06 * p, 1, .35 * clamp(p))
        put(fly.flown, ...toward('reopen', k), 1 - .88 * k, 1 - smooth(.55, 1, k), 0, true)
      } else {
        put(fly.old, 0, 0, 1 - .06 * p, 1, .45 * clamp(p))
        put('blank', ...toward('newTab', 1 - p), .12 + .88 * p, smooth(0, .15, p), 0, true)
      }
    } else {
      put(front, 0, 0, 1, 1, 0)
      if (gone && gone.key !== front) put(gone.key, 0, 0, 1, 1 - smooth(0, 1, gone.t), 0, true)
    }
    for (const key in cards) if (!seen.has(key) && !cards[key].hidden) cards[key].hidden = true
  }

  function drawDial(calm) {
    const presence = calm ? (dial.mode === 'idle' ? 0 : dial.faded) : clamp(Math.max(dial.unfold.x, dial.mode === 'commit' ? dial.chosenUnfold.x : 0))
    const hint = dial.tipped ? smooth(0, .25, dial.t) * (1 - smooth(1.2, 1.5, dial.t)) : 0
    const strength = dial.mode === 'idle' ? .5 * (calm ? hint : 1) : calm ? dial.faded : 1
    const grown = Math.max(dial.unfold.x, dial.ghost.x)
    dialAt.style.opacity = presence > 0 || dial.ghost.x > .001 || hint > 0 ? strength : 0
    dim.style.opacity = Math.max(.32 * presence, .22 * writing.x)
    grabber.style.opacity = 1 - Math.min(Math.max(presence, dial.ghost.x) * 2, 1)
    let sum = 0
    for (const w of which) {
      const k = dial.solid[w], one = paint[w]
      sum += k
      const f = calm ? 1 : clamp(dial.mode === 'commit' && dial.chosen === w ? dial.chosenUnfold.x : grown, 0, 1.08)
      const shown = f > .01 && (w !== 'reopen' || dial.can)
      one.g.style.display = shown ? '' : 'none'
      if (shown) {
        const [from, to, r0, r1] = spans(w, f), a = (from + to) / 2, r = (r0 + r1) / 2
        const d = 'M' + point(hub.x, hub.y, r1, to) + 'A' + r1.toFixed(2) + ' ' + r1.toFixed(2) + ' 0 0 1 ' + point(hub.x, hub.y, r1, from) + 'L' + point(hub.x, hub.y, r0, from) + 'A' + r0.toFixed(2) + ' ' + r0.toFixed(2) + ' 0 0 0 ' + point(hub.x, hub.y, r0, to) + 'Z'
        for (const p of one.fill) p.setAttribute('d', d)
        const swell = 1 + .05 * k
        one.g.setAttribute('transform', 'translate(' + (hub.x * (1 - swell)).toFixed(2) + ' ' + (hub.y * (1 - swell)).toFixed(2) + ') scale(' + round(swell) + ')')
        one.g.style.opacity = Math.min(1, f * 8)
        one.g.style.setProperty('--k', round(k))
        one.solid.style.opacity = round(k)
        one.label.setAttribute('transform', 'translate(' + point(hub.x, hub.y, r, a) + ')')
        one.label.style.opacity = calm ? 1 : round(smooth(.3, .85, f))
      }
      one.said.style.opacity = round(k)
    }
    chip.classList.toggle('tips', dial.tipped && dial.mode === 'idle')
    chip.style.opacity = round(dial.mode === 'idle' ? hint : smooth(.15, .7, presence))
    chip.firstElementChild.style.opacity = round(clamp(1 - sum))
    chip.lastElementChild.style.opacity = 1
  }

  function draw(now, calm) {
    root.classList.toggle('calm', calm)
    drawPages(calm)
    drawDial(calm)

    // the address: its page's name, given over to the next one's half way
    const p = fly ? (calm ? faded : clamp(fly.kind === 'close' ? fly.n.x : fly.p.x)) : gone ? clamp(gone.t) : 1
    const back = fly && fly.back, e = back && !calm ? 1 - p : p   // back: the first of the two is the one that comes in
    hosts[0].hidden = !fly && !gone
    hosts[0].style.opacity = round(back ? smooth(.35, .8, e) : 1 - smooth(.05, .4, e))
    hosts[1].hidden = false
    hosts[1].style.opacity = back ? round(1 - smooth(.05, .4, e)) : e < 1 ? round(smooth(.35, .8, e)) : ''
    const off = calm ? '' : slide.x ? 'translateX(' + slide.x.toFixed(2) + 'px)' : ''
    hosts[0].style.transform = hosts[1].style.transform = off

    // the page aside, the column under it
    const o = open.x, there = calm ? +(o > .5) : o   // with less motion the page fades out here and in again there
    side.style.transform = there ? 'translateX(' + (aside * there).toFixed(2) + 'px)' : ''
    side.style.opacity = calm && o > .001 && o < .999 ? round(Math.abs(2 * o - 1)) : ''
    col.style.visibility = o > .001 ? 'visible' : 'hidden'
    col.style.opacity = o >= 1 ? '' : round(clamp(o))
    col.style.transform = o < 1 && !calm ? 'translateX(' + (-28 * (1 - o)).toFixed(2) + 'px)' : ''
    col.style.clipPath = o < .98 && !calm ? 'inset(0 ' + Math.max(0, 307 - aside * o - 28 * (1 - o)).toFixed(1) + 'px 0 0)' : ''   // the page and its bar lie over it
    root.classList.toggle('is-open', open.to > .5)

    // the spaces
    if (!calm) track.style.transform = sv.x ? 'translateX(' + (-313 * sv.x).toFixed(2) + 'px)' : ''
    else track.style.transform = ''
    const nearest = clamp(Math.round(sv.x), 0, spaces.length - 1)
    panels.forEach((panel, i) => panel.classList.toggle('here', i === nearest))
    dots.forEach((dot, i) => dot.style.setProperty('--k', round(clamp(1 - Math.abs(i - (calm ? nearest : sv.x))))))
    if (Math.abs(sv.x - at) > .001 || by.kind === 'spaces' || !root.classList.contains(kinds[at])) tint.mix(clamp(calm ? nearest : sv.x, 0, spaces.length - 1))

    // the address, open
    field.style.visibility = writing.x > .001 ? 'visible' : 'hidden'
    field.style.transform = calm ? 'none' : 'translateY(' + (100 * (1 - writing.x)).toFixed(2) + '%)'
    field.style.opacity = calm ? round(clamp(writing.x)) : ''

    touchDot.style.opacity = round(finger.shown * .92)
    touchDot.setAttribute('cx', finger.x.toFixed(1))
    touchDot.setAttribute('cy', finger.y.toFixed(1))
    touchDot.setAttribute('r', (16 - 3.5 * finger.press).toFixed(1))
    tail(now)
  }

  // ---- By itself ----

  // A leg of a movement, at the pace of a hand: slow, quick, slow.
  function at1(x, y) { finger.x = x; finger.y = y }
  async function leg(s, x, y, ms, bend = 0) {
    const x0 = finger.x, y0 = finger.y, len = Math.hypot(x - x0, y - y0) || 1
    if (less()) { at1(x, y); pull(x, y); await s.wait(260); return }
    await s.along(ms, t => {
      const b = Math.sin(Math.PI * t) * bend
      at1(x0 + (x - x0) * t - (y - y0) / len * b, y0 + (y - y0) * t + (x - x0) / len * b)
      pull(finger.x, finger.y)
    })
  }
  async function down(s, kind, x, y) {
    await s.wait(1)
    at1(x, y)
    finger.been = []
    finger.on = !less()
    wake()
    await s.wait(180)
    finger.down = true
    await s.wait(100)
    by.own = true
    if (kind) grab(kind, x, y)
    wake()
  }
  async function up(s, vx = 0, vy = 0) {
    drop(vx, vy)
    by.own = false
    finger.down = false
    await s.wait(130)
    finger.on = false
    wake()
  }
  async function tap(s, x, y, what) {
    await down(s, null, x, y)
    what()
    await up(s)
  }

  const plays = {
    async lift(s, whole) {
      await down(s, 'lift', 190, 734)
      await leg(s, 198, 694, 300, 2)
      await leg(s, 257, 679, 360, 8)
      await s.wait(380)
      await leg(s, 119, 679, 680, -34)
      await s.wait(520)
      await up(s)
      await s.wait(950)
      await down(s, 'lift', 186, 734)
      await leg(s, 190, 637, 480, 5)
      await s.wait(480)
      await up(s)
      await s.wait(900)
      if (!whole) return
      await down(s, 'lift', 186, 734)
      await leg(s, 257, 676, 520, -14)
      await s.wait(480)
      await up(s)
      await s.wait(1500)
      await tap(s, 188, 250, retreat)
      await s.wait(500)
    },
    async slide(s, whole) {
      await down(s, 'slide', 236, 734)
      await leg(s, 132, 731, 560, 3)
      await s.wait(140)
      await up(s)
      await s.wait(800)
      if (!whole) return
      await down(s, 'slide', 140, 734)
      await leg(s, 244, 731, 560, -3)
      await s.wait(140)
      await up(s)
      await s.wait(500)
    },
    async pull(s) {
      await down(s, 'pull', 30, 733)
      await leg(s, 262, 722, 660, -8)
      await up(s, 300, 0)
      await s.wait(650)
    },
    async spaces(s) {
      const next = at < 2 ? -1 : 1
      await down(s, 'spaces', next < 0 ? 252 : 70, 520)
      await leg(s, next < 0 ? 78 : 244, 512, 560, 6)
      await up(s, 350 * next, 0)
      await s.wait(850)
    }
  }

  // Everything as it was at the start, at once.
  function reset() {
    cancel()
    clearTimeout(write0)
    put()
    restock()
    at = 1
    front = 'salad'
    spare = null
    fly = gone = null
    faded = 1
    Object.assign(dial, { mode: 'idle', dx: 0, dy: 0, tipped: false, pick: null, chosen: null, can: false, faded: 0 })
    for (const s of [dial.held, dial.unfold, dial.chosenUnfold, dial.ghost, open, writing]) s.x = s.v = s.to = 0
    for (const w of which) dial.solid[w] = 0
    sv.x = sv.to = 1
    sv.v = 0
    slide.x = 0
    slide.t = 1
    Object.assign(finger, { on: false, shown: 0, down: false, been: [] })
    host(hosts[0], front)
    host(hosts[1], front)
    dress()
    tint.clear()
    about('lift')
    list()
    draw(performance.now(), less())
  }
  // With less motion asked for it rests with the dial open over the page.
  function rest() {
    about('lift')
    lift()
    Object.assign(dial, { dx: -69, dy: -55, pick: 'close' })
    dial.held.x = dial.unfold.x = 1
    wake()
  }
  function pose() {
    reset()
    if (!less()) return
    rest()
    dial.faded = dial.solid.close = 1
  }

  const stop = () => {
    alone = false
    if (by.own) cancel()
    if (dial.mode === 'drag' && !by.kind) lower(0, 0)
    by.own = finger.on = finger.down = false
    wake()
  }

  let turnOf = null
  const mine = nookStage.show('iphone', async s => {
    turnOf = null
    alone = true
    await s.wait(350)
    await plays.lift(s)
    await plays.slide(s)
    await plays.pull(s)
    await plays.spaces(s)
    await tap(s, 346, 420, () => part(false))
    await s.wait(650)
    if (less()) return rest()
    about('lift')
    tip()
    wake()
    await s.wait(1500)
  }, why => { turnOf = null; alone = false; why === 'play' ? reset() : pose() }, () => { turnOf = null; stop() })

  // A card plays its own gesture, from wherever things are.
  function steps(token) {
    const on = () => { if (turnOf !== token) throw over }
    const wait = async ms => {
      for (let left = ms; left > 0; left -= 60) { await new Promise(done => setTimeout(done, Math.min(left, 60))); on() }
    }
    return {
      wait,
      async along(ms, move) {
        for (let gone = 0, was = performance.now(); gone < ms;) {
          await new Promise(done => requestAnimationFrame(done))
          on()
          const now = performance.now()
          gone = Math.min(ms, gone + Math.min(50, now - was))
          was = now
          const t = gone / ms
          move(t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
        }
      }
    }
  }
  async function perform(kind) {
    const token = turnOf = {}, s = steps(token)
    try {
      stop()
      about(kind)
      if (writing.to || front === 'blank' && spare) { retreat(); await s.wait(450) }
      if (here().tabs.length < 2 || front === 'blank') { const old = front; restock(); front = here().front; swap(old); host(hosts[1], front); list() }
      if (kind !== 'spaces' && open.to) { part(false); await s.wait(520) }
      if (kind === 'spaces' && !open.to) { await tap(s, 30, 733, () => part(true)); await s.wait(520) }
      await plays[kind](s, true)
      if (turnOf === token) turnOf = null
    } catch (why) { if (why !== over) throw why }
  }
  for (const slot of slots) slot.addEventListener('click', () => perform(slot.dataset.g))

  // ---- By a visitor's own hand ----

  let hand = null
  const ptOf = event => {
    const box = screen.getBoundingClientRect(), k = 376 / box.width
    return [(event.clientX - box.left) * k, (event.clientY - box.top) * k]
  }
  function zone(target) {
    if (writing.to) return target.closest('.ip-field') ? 'field' : 'off'
    if (target.closest('.ip-note b')) return 'undo'
    if (open.to > .5) return target.closest('.ip-side') ? 'pull' : target.closest('.ip-col') ? 'spaces' : null
    return target.closest('.ip-pill') ? 'pill' : target.closest('.ip-btn, .ip-edge') ? 'pull' : null
  }
  const own = () => { turnOf = null; stop(); mine.take() }

  screen.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button || hand) return
    const [x, y] = ptOf(event), what = zone(event.target)
    if (!what) return
    hand = { id: event.pointerId, what, x, y, target: event.target, mouse: event.pointerType === 'mouse', kind: null, pts: [] }
  })
  addEventListener('pointermove', event => {
    if (!hand || event.pointerId !== hand.id) return
    const [x, y] = ptOf(event), dx = x - hand.x, dy = y - hand.y
    if (!hand.kind) {
      const wide = Math.abs(dx), high = Math.abs(dy)
      let kind = null
      if (hand.what === 'pill') kind = -dy >= 10 && wide < -dy ? 'lift' : wide >= 10 && wide >= high ? 'slide' : null
      else if (hand.what === 'pull') kind = wide >= 10 && wide > high && (open.to > .5 ? dx < 0 : dx > 0) ? 'pull' : null
      else if (hand.what === 'spaces') kind = wide >= 14 && wide > 1.2 * high ? 'spaces' : null
      if (!kind) return
      own()
      hand.kind = kind
      try { screen.setPointerCapture(hand.id) } catch (e) {}
      at1(hand.x, hand.y)
      finger.been = []
      finger.on = finger.down = hand.mouse
      by.own = false
      grab(kind, hand.x, hand.y, x, y)
    }
    const box = root.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return leave()
    hand.pts.push([x, y, event.timeStamp])
    if (hand.pts.length > 8) hand.pts.shift()
    at1(x, y)
    pull(x, y)
  })
  addEventListener('pointerup', event => {
    if (!hand || event.pointerId !== hand.id) return
    const was = hand
    hand = null
    finger.on = finger.down = false
    if (was.kind) {
      const b = was.pts[was.pts.length - 1], a = b && was.pts.find(p => b[2] - p[2] <= 70), long = a && (b[2] - a[2]) / 1000
      const fresh = long > 0 && event.timeStamp - b[2] < 80
      drop(fresh ? (b[0] - a[0]) / long : 0, fresh ? (b[1] - a[1]) / long : 0)
      return
    }
    const [x, y] = ptOf(event)
    if (Math.hypot(x - was.x, y - was.y) < 10) touched(was)
  })
  function leave() {
    if (!hand) return
    try { screen.releasePointerCapture(hand.id) } catch (e) {}
    hand = null
    finger.on = finger.down = false
    cancel()
    wake()
  }
  addEventListener('pointercancel', event => { if (hand && event.pointerId === hand.id) leave() })
  addEventListener('blur', leave)
  screen.addEventListener('dragstart', event => event.preventDefault())

  function touched({ what, target }) {
    own()
    const line = target.closest('.ip-row'), key = line && line.dataset.k
    if (what === 'undo') reopen(false)
    else if (what === 'off') retreat()
    else if (what === 'field') { if (key) go(key) }
    else if (what === 'pill') write(true)
    else if (what === 'pull') { if (open.to > .5 || target.closest('.ip-btn')) { about('pull'); part(open.to < .5) } }
    else if (what === 'spaces' && line) {
      if (!key) { part(false); blank() }
      else if (line.classList.contains('cur') && target.closest('svg:last-child')) close(false, key)
      else { if (key !== front) show(key); part(false); say(titled(key) + ' is in front.') }
    }
    wake()
  }

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    if (hand) { leave(); event.preventDefault() }
    else if (turnOf) { turnOf = null; stop(); event.preventDefault() }
    else if (writing.to && root.closest('.tab').matches(':hover, :focus-within')) { retreat(); event.preventDefault() }
  })

  // Two fingers on a trackpad, over the open column
  nookSwipe({
    get clientWidth() { return open.to > .5 && !writing.to ? col.getBoundingClientRect().width : 0 },
    classList: col.classList,
    addEventListener: (what, how, opts) => { if (what === 'wheel') col.addEventListener(what, how, opts) }
  }, {
    count: spaces ? spaces.length : 3,
    at: () => at,
    get: () => sv.x,
    drag(v) { about('spaces'); by.kind = 'spaces'; svAt = at; sv.x = sv.to = v; wake() },
    settle(i) { by.kind = null; sv.to = i; turn(i); wake() },
    take: own
  })

  // ---- The size it is drawn at ----

  const size = () => { if (body.clientWidth) body.firstElementChild.style.setProperty('--s', (body.clientWidth / 398).toFixed(4)) }
  if (window.ResizeObserver) new ResizeObserver(size).observe(body)
  else addEventListener('resize', size)
  size()
  still.addEventListener('change', pose)
  pose()
})()
