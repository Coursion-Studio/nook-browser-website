// What can be done in each part, and what each plays while it is in view: a page with its ads gone, the spaces, tabs tidied,
// twenty tabs falling asleep, an extension, what comes over from another browser, and a tab that is on all three devices. How a
// scene is played, held, paused and handed over is in stage.js. Nothing here is kept or sent anywhere.

(function () {
  'use strict'

  const $ = id => document.getElementById(id)
  const root = document.documentElement
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const wait = ms => new Promise(done => setTimeout(done, ms))
  if (!$('shield')) return

  const { show } = window.nookStage

  // With less motion asked for, one thing fades into the other.
  const soft = thing => { if (still.matches) thing.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }) }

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

  // A copy of one thing goes to a place, as small as it is there. `landed` is for when it arrives, not when it was cleared away before.
  function fly(layer, face, b, { size, fade = .2, ms = 720, landed }) {
    const box = layer.getBoundingClientRect(), k = box.width / layer.offsetWidth, a = face.getBoundingClientRect()
    const w = a.width / k, h = a.height / k, small = size / Math.max(w, h), copy = face.cloneNode(true)
    Object.assign(copy.style, { left: (a.left - box.left) / k + 'px', top: (a.top - box.top) / k + 'px', width: w + 'px', height: h + 'px' })
    layer.append(copy)
    const to = 'translate(' + ((b.left + b.width / 2 - a.left) / k - w * small / 2) + 'px, ' + ((b.top + b.height / 2 - a.top) / k - h * small / 2) + 'px) scale(' + small + ')'
    copy.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: to, opacity: fade }], { duration: ms, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' }).finished.then(() => {
      if (!copy.isConnected) return
      copy.remove()
      landed()
    }, () => {})
  }
  window.nookMotion = { sprung, springly, calmSpring, listSpring, opened }

  // ---- Shield: a recipe page as it comes. One kind of noise after the other goes into the shield, which counts them ----

  {
    const page = $('sh-page'), layer = $('sh-fly'), shield = $('sh-button'), badge = $('sh-badge'), all = $('sh-all'), count = $('sh-count')
    const noises = new Map([...$('shield').querySelectorAll('[data-noise]')].map(thing => [thing.dataset.noise, thing]))
    const kinds = [['news', 'push', 'app'], ['cookies'], ['side', 'strip', 'sticky', 'video'], ['tags']]
    const before = i => kinds.slice(0, i).flat()
    let caught = noises.size, stop = () => {}

    function tell(n) {
      count.textContent = badge.textContent = Math.round(n)
      badge.hidden = n < .5
    }
    function said() {
      all.setAttribute('aria-pressed', String(caught > 0))
      all.setAttribute('aria-label', caught ? 'Shield on, ' + caught + ' caught' : 'Shield off')
    }
    const dim = () => page.classList.toggle('dim', !noises.get('news').classList.contains('gone'))

    // The page with these caught and all else on it. It fades there; the count runs along.
    function put(gone) {
      stop()
      layer.replaceChildren()
      for (const [key, thing] of noises) thing.classList.toggle('gone', gone.includes(key))
      dim()
      const was = +count.textContent
      caught = gone.length
      said()
      stop = sprung(was, caught, calmSpring, tell)
    }

    // One of them, as small as the shield, into the shield.
    function take(key) {
      const thing = noises.get(key), face = thing.classList.contains('room') ? thing.firstElementChild.firstElementChild : thing
      caught++
      said()
      const n = caught
      fly(layer, face, shield.getBoundingClientRect(), { size: 20, landed() {
        tell(n)
        shield.animate([{ scale: 1.22 }, { scale: 1 }], { duration: 380, easing: 'ease-out' })
      } })
      thing.classList.add('gone')
      dim()
    }

    const scene = (i, long, go) => ({
      long,
      pose: () => put(before(i + 1)),
      async play(step) {
        put(before(i))
        await step.wait(i ? 700 : 1500)
        await go(step)
        await step.wait(720)
      }
    })
    const oneByOne = keys => async ({ wait }) => {
      for (const [n, key] of keys.entries()) { if (n) await wait(620); take(key) }
    }
    show('shield', {
      scenes: [
        scene(0, 5500, oneByOne(kinds[0])),
        scene(1, 3900, ({ press }) => press(page.querySelector('.pn-no'), () => take('cookies'))),
        scene(2, 5300, oneByOne(kinds[2])),
        scene(3, 4600, async ({ wait }) => { noises.get('tags').classList.add('lit'); await wait(700); take('tags'); noises.get('tags').classList.remove('lit'); await wait(500) })
      ],
      calm: 3,
      taken: () => put([...noises.keys()].filter(key => noises.get(key).classList.contains('gone')))
    })
    for (const button of [shield, all]) button.addEventListener('click', () => put(caught < noises.size ? before(4) : []))
  }

  // ---- The windows on the stages: the pages in them are the phone's own, drawn at the width there is ----

  // A narrow window shows a page as a phone would; a wider one gives it data-w to lay itself out in, or the width it has (sites.css)
  const fit = page => {
    const has = page.clientWidth
    for (const leaf of page.querySelectorAll('.leaf')) {
      const card = leaf.firstElementChild
      const w = has < 300 || card.classList.contains('ipp-salad') ? 364 : Math.min(+page.dataset.w || has, +card.dataset.wide || Infinity)
      leaf.style.setProperty('--w', w + 'px')
      leaf.style.setProperty('--z', (has / w).toFixed(4))
    }
  }
  const widths = new ResizeObserver(all => { for (const { target } of all) fit(target) })
  function leafOf(page, card) {
    const leaf = document.createElement('div')
    card.hidden = false
    card.removeAttribute('data-k')
    leaf.className = 'leaf'
    leaf.append(card)
    page.append(leaf)
    widths.observe(page)
    return leaf
  }
  const cardOf = kind => document.querySelector('.ip-card[data-k="' + kind + '"]').cloneNode(true)
  const leavesOf = page => page.dataset.pages.split(' ').map(kind => leafOf(page, cardOf(kind)))
  window.nookLeaf = { fit, widths, cardOf }
  // Its keys are the visitor's while it is clearly in view.
  function nearly(tab) {
    let seen = false
    new IntersectionObserver(([entry]) => { seen = entry.isIntersecting }, { threshold: .5 }).observe(tab.querySelector('.same'))
    return () => seen || tab.contains(document.activeElement)
  }

  // ---- Spaces: eighteen tabs in one column, then only Work's, Home's and the trip's, each with its own tint. A mouse drags the column from one to the next, with the key held that Nook asks for ----

  {
    const tab = $('spaces'), stage = tab.querySelector('.stage'), view = tab.querySelector('.sp-view'), track = tab.querySelector('.sp-track')
    const dots = [...tab.querySelectorAll('.sp-dot')], bar = tab.querySelector('.nk-dots'), grip = tab.querySelector('.grip'), ptr = tab.querySelector('.ptr'), col = tab.querySelector('.sp-col'), said = $('sp-said')
    const leaves = leavesOf(tab.querySelector('.nk-page')), hosts = [...tab.querySelectorAll('.hosts > span')], long = tab.querySelector('.sp-panel .nk-list')
    const counts = [18, 7, 6, 5], names = ['All tabs', 'Work', 'Home', 'Travel']
    const tint = window.nookTint(stage, ['--t-amber', '--t-rose', '--t-blue', '--t-teal'])
    const near = nearly(tab)
    let s = 0, at = -1, cancel = () => {}, mine = null
    const mouse = { x: 0, y: 0 }

    function paint(v) {
      s = v
      track.style.setProperty('--s', v.toFixed(4))
      for (const all of [leaves, hosts]) all.forEach((el, i) => { el.style.opacity = Math.max(0, 1 - Math.abs(v - i) * 1.6).toFixed(3) })
    }
    function turn(i) {
      if (i === at) return
      at = i
      stage.dataset.space = i
      bar.style.setProperty('--di', i)
      for (const one of dots) one.setAttribute('aria-pressed', String(+one.dataset.i === i))
      said.textContent = names[i] + ', ' + (i ? counts[i] + ' in sight, of 18' : '18 tabs in sight')
      if (mine) mine.mark(i)
    }
    const peek = i => dots.forEach((one, j) => one.classList.toggle('peek', j === i))
    function go(i) {
      cancel()
      tint.clear()
      if (i !== at) soft(view)
      turn(i)
      cancel = sprung(s, i, calmSpring, paint)
    }
    function stand(i) {
      cancel()
      tint.clear()
      peek(-1)
      turn(i)
      paint(i)
      long.scrollTop = 0
      lay(over(i ? .19 : .6))
      grip.classList.remove('click', 'wheel')
      grip.classList.toggle('down', still.matches && i > 0)
      ptr.classList.remove('away')
    }
    function drag(v) {
      cancel()
      tint.mix(v)
      paint(v)
    }

    // The mouse: its pointer is over the column, in parts of the column's own size, and the mouse itself is drawn beside the key.
    const over = part => ({ x: (view.offsetLeft + view.offsetWidth * part) / col.offsetWidth, y: (view.offsetTop + view.offsetHeight * .46) / col.offsetHeight })
    function onto(el) {
      const its = el.getBoundingClientRect(), all = col.getBoundingClientRect()
      return { x: (its.left + its.width / 2 - all.left) / all.width, y: (its.top + its.height / 2 - all.top) / all.height }
    }
    function lay({ x, y }) {
      mouse.x = x
      mouse.y = y
      ptr.style.setProperty('--x', (x * 100).toFixed(2) + '%')
      ptr.style.setProperty('--y', (y * 100).toFixed(2) + '%')
      grip.style.setProperty('--slide', (x - .5).toFixed(3))
    }
    async function goTo({ along }, to, ms) {
      const from = { ...mouse }
      ptr.classList.remove('away')
      await along(ms, p => lay({ x: mix(from.x, to.x, p), y: mix(from.y, to.y, p) }))
    }

    // The next space, by a drag from the one before it, which the column follows; from anywhere else by its dot.
    const scene = to => async step => {
      if (Math.abs(at - to) !== 1) {
        if (at !== to) await byDot(step, to)
        else await step.wait(500)
        return
      }
      const from = at, way = to - from, begin = over(.5 + way * .31), end = over(.5 - way * .31)
      await goTo(step, begin, 520)
      grip.classList.add('down')
      await step.wait(420)
      grip.classList.add('click')
      await step.wait(160)
      await step.along(820, p => {
        lay({ x: mix(begin.x, end.x, p), y: begin.y })
        drag(from + way * .62 * p)
      })
      grip.classList.remove('click')
      go(to)
      await step.wait(260)
      grip.classList.remove('down')
      await step.wait(calmSpring.ms)
      if (to === 2) long.scrollTop = 0
    }
    async function byDot(step, to) {
      const { wait, press } = step
      await goTo(step, onto(dots[to]), 560)
      peek(to)
      await wait(260)
      grip.classList.add('click')
      await press(dots[to], () => go(to))
      grip.classList.remove('click')
      await wait(500)
      peek(-1)
    }
    async function everyTab(step) {
      if (at) await byDot(step, 0)
      await goTo(step, over(.6), 500)
      await step.wait(400)
      const from = long.scrollTop, far = long.scrollHeight - long.clientHeight
      grip.classList.add('wheel')
      await step.along(1500, p => {
        long.scrollTop = mix(from, far, p)
        grip.style.setProperty('--turn', (-27 * p).toFixed(2))
      })
      grip.classList.remove('wheel')
    }

    stand(0)
    mine = show('spaces', {
      scenes: [everyTab, scene(1), scene(2), scene(3)].map((play, i) => ({ play, pose: () => stand(i), long: i ? 4300 : 5200 })),
      calm: 1,
      next: () => (at + 1) % 4,
      taken() {
        peek(-1)
        grip.classList.remove('down', 'click', 'wheel')
        ptr.classList.add('away')
        if (at >= 0 && Math.abs(s - at) > .001) go(at)
      }
    })
    for (const one of dots) one.addEventListener('click', () => go(+one.dataset.i))
    window.nookSwipe(tab.querySelector('.sp-col'), { count: 4, get: () => s, at: () => at, width: () => view.getBoundingClientRect().width, drag, settle: go, take: () => mine.take() })
    addEventListener('keydown', event => {
      if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || !/^[1-4]$/.test(event.key) || !near()) return
      event.preventDefault()
      mine.take()
      go(+event.key - 1)
    })
  }

  // ---- Tidy tabs: twelve loose tabs from three errands lift, each group takes its own in turn, the groups are named, and two of them fold to a line ----

  {
    const tab = $('tidy-tabs'), stage = tab.querySelector('.stage'), list = tab.querySelector('.td-list'), rows = [...list.querySelectorAll('.td-t')]
    const key = tab.querySelector('.td-key'), caps = [...tab.querySelectorAll('.keys kbd')], note = tab.querySelector('.nk-put'), said = $('td-said')
    const bands = [...list.querySelectorAll('.td-b')].map((el, g) => ({ el, head: el.querySelector('.td-h'), name: el.querySelector('b'), tabs: rows.filter(row => +row.dataset.g === g) }))
    const calmly = [2 * Math.PI / .5, .94], landing = [2 * Math.PI / .4, .9]
    const lift = 80, gap = 80
    const turns = bands.map((one, g) => g).sort((a, b) => bands[b].tabs.length - bands[a].tabs.length)
    const near = nearly(tab)
    let made = [], loose = [...rows], folded = [false, false, false], named = [0, 0, 0]
    let queue = [], clock = 0, frame = 0, mine = null
    leavesOf(tab.querySelector('.nk-page'))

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

    // As tall as the app's own, or as much lower as it takes for all three groups to be in sight.
    let row = 34, head = 30
    function measure() {
      const room = list.clientHeight
      if (!room) return
      row = Math.max(24, Math.min(34, (room - 14 - 3 * 38) / 12 - 2))
      head = Math.max(24, Math.min(30, row))
      list.style.setProperty('--row', row.toFixed(2) + 'px')
      list.style.setProperty('--head', head.toFixed(2) + 'px')
    }
    function place(by) {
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
        soft(list)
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

    function tell(words, back) {
      note.firstElementChild.textContent = words
      note.lastElementChild.hidden = !back
      note.classList.add('up')
      drop('note')
      later(8000, 'note', hush)
    }
    function hush() {
      drop('note')
      if (note.contains(document.activeElement)) key.focus({ preventScroll: true })
      note.classList.remove('up')
    }
    const count = () => { said.textContent = made.length ? '12 tabs in 3 groups' : '12 loose tabs' }
    // A name arrives in the head's own place: the site's fades and the name takes it.
    function name(g) {
      named[g] = 2
      dress()
      if (!still.matches) bands[g].name.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' })
    }
    const nameSoon = () => turns.forEach((g, i) => { if (named[g] === 1) later(700 + i * 300, 'name', () => name(g)) })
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
        tell('12 tabs put in 3 groups', true)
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
    function fold(g, shut = !folded[g]) {
      hurry()
      if (folded[g] === shut) return
      folded[g] = shut
      soft(list)
      dress()
      place(calmly)
    }
    // How it stands after a scene, at once.
    function stand(i) {
      for (const kind of ['move', 'name', 'note']) drop(kind)
      note.classList.remove('up')
      for (const row of rows) row.classList.remove('lift')
      made = i < 0 ? [] : [0, 1, 2]
      loose = i < 0 ? [...rows] : []
      folded = [i === 2, i === 2, false]
      named = named.map(() => i > 0 ? 2 : 0)
      cancelAnimationFrame(frame)
      frame = 0
      dress()
      place()
      count()
      if (!i) tell('12 tabs put in 3 groups', true)
    }

    // The scenes. Each begins from how the one before it left the tabs, and from anywhere else puts them so first.
    async function together({ wait, press }) {
      if (made.length) { undo(); await wait(900) }
      await wait(1100)
      await press([...caps, key], tidy)
      await wait(1100)
    }
    async function called(step) {
      hush()
      if (!made.length) { await step.wait(300); await step.press([...caps, key], tidy); await step.wait(900); hush() }
      if (folded.includes(true)) { for (const g of [0, 1]) fold(g, false); await step.wait(500) }
      drop('name')
      named = [1, 1, 1]
      dress()
      await step.wait(1300)
      for (const g of turns) { name(g); await step.wait(650) }
    }
    async function shut({ wait, press }) {
      hush()
      if (!made.length) { stand(1); soft(list); await wait(300) }
      drop('name')
      for (const g of [0, 1, 2]) {
        if (named[g] < 2) name(g)
        fold(g, false)
      }
      await wait(700)
      for (const g of [1, 0]) {
        await press(bands[g].head, () => fold(g, true))
        await wait(620)
      }
    }

    measure()
    stand(-1)
    mine = show('tidy-tabs', {
      scenes: [together, called, shut].map((play, i) => ({ play, pose: () => stand(i), long: [4600, 5300, 4700][i] })),
      calm: 1,
      next: () => !made.length || folded.includes(true) ? 0 : named.includes(1) ? 1 : 2,
      taken() {
        hurry()
        nameSoon()
      }
    })
    key.addEventListener('click', () => {
      mine.mark(0)
      tidy()
      nameSoon()
    })
    note.querySelector('button').addEventListener('click', () => { mine.mark(0); undo() })
    bands.forEach(({ head }, g) => head.addEventListener('click', () => { mine.mark(2); fold(g) }))
    addEventListener('keydown', event => {
      if (!event.ctrlKey || !event.metaKey || event.altKey || event.shiftKey || event.key.toLowerCase() !== 't' || !near()) return
      event.preventDefault()
      mine.take()
      key.click()
    })
    new ResizeObserver(() => {
      measure()
      if (!frame && !queue.some(one => one.kind === 'move')) place()
    }).observe(list)
  }

  // ---- Sleeping tabs: the ones left fall asleep one after the other, then are let go, and the memory they hold goes down with them ----

  {
    const tab = $('sleeping-tabs'), rows = [...tab.querySelectorAll('.sl-t')], sum = $('sl-sum')
    const held = [2.6, 1.2, .4], times = ['Just now', 'After 10 minutes', 'After 1 hour'], woke = new Set()
    let at = still.matches ? 2 : 0   // how long they were left: 0 just now, 1 ten minutes, 2 an hour, and on the way between those
    const turn = i => .08 + .84 * (i - 2) / 17
    const stateOf = i => i < 2 || woke.has(i) ? 0 : at >= 1 + turn(i) ? 2 : at >= turn(i) ? 1 : 0

    function paint(to) {
      at = to
      rows.forEach((row, i) => { row.dataset.z = stateOf(i); row.classList.toggle('zz', stateOf(i) > 0) })
      let awake = 0
      for (let i = 0; i < 20; i++) if (!stateOf(i)) awake++
      const gb = at <= 1 ? mix(held[0], held[1], at) : mix(held[1], held[2], at - 1)
      $('sl-gb').textContent = gb.toFixed(1)
      $('sl-freed').textContent = (held[0] - gb).toFixed(1)
      $('sl-aw').textContent = awake
      $('sl-as').textContent = 20 - awake
      $('sl-word').textContent = at > 1.5 ? 'let go' : 'asleep'
      sum.style.setProperty('--u', (gb / held[0]).toFixed(4))
      sum.classList.toggle('none', at < .04)
    }
    const said = i => { $('sl-said').textContent = times[i] + ': ' + held[i] + ' GB' + (i ? ', ' + (held[0] - held[i]).toFixed(1) + ' GB given back' : '') }
    const stand = i => { woke.clear(); paint(i); said(i) }
    const scene = (i, long) => ({
      long,
      pose: () => stand(i),
      async play({ wait, along }) {
        woke.clear()
        await wait(i ? 500 : 300)
        const from = at
        if (from !== i) await along(i ? 2600 : 1500, p => paint(mix(from, i, p)))
        said(i)
        await wait(i ? 700 : 1300)
      }
    })
    rows.forEach((row, i) => row.addEventListener('click', () => { if (stateOf(i)) { woke.add(i); paint(at) } }))
    paint(at)
    show('sleeping-tabs', { scenes: [scene(0, 5100), scene(1, 5800), scene(2, 5800)], calm: 2, taken: () => paint(Math.round(at)) })
  }

  // ---- Chrome extensions: one is added on its page in the store, goes to its place beside the address, and is at work on the next page ----

  {
    const tab = $('chrome-extensions'), box = $('x-window'), layer = $('x-fly'), offer = box.querySelector('.x-add'), number = $('x-n'), hosts = [...box.querySelectorAll('.hosts > span')]
    const keys = ['op', 'ub', 'gr'], pages = [...box.querySelectorAll('.xp')], page = name => pages.find(one => one.dataset.p === name)
    const line = box.querySelector('.nk-line'), button = key => box.querySelector('.xb[data-x="' + key + '"]')
    const ads = [...page('ub').querySelectorAll('.room')]
    const words = [...page('gr').querySelectorAll('.x-say span')].map(span => ({ span, all: span.textContent }))
    const letters = words.reduce((n, { all }) => n + all.length, 0)

    function open(name) {
      for (const one of pages) one.classList.toggle('on', one.dataset.p === name)
      box.classList.toggle('in-store', name.endsWith('store'))
      hosts.forEach((host, i) => host.classList.toggle('on', (i === 0) === name.endsWith('store')))
      number.hidden = name !== 'ub' || number.textContent === '0'
    }
    const added = n => keys.forEach((key, i) => button(key).classList.toggle('on', i < n))
    function write(n) {
      for (const { span, all } of words) {
        const bit = Math.max(0, Math.min(all.length, Math.round(n)))
        if (span.textContent.length !== bit) span.textContent = all.slice(0, bit)
        if (span.classList.contains('x-word')) span.classList.toggle('odd', n > all.length)
        n -= all.length
      }
    }
    const block = n => { ads.forEach((ad, i) => ad.classList.toggle('gone', n > i * 3 + 1)); number.textContent = Math.round(n); number.hidden = n < .5 }

    // What each does on the page that is open: `done`, all of it at once.
    const work = {
      op: { ready: () => page('op').classList.remove('done', 'open'), done: () => { page('op').classList.remove('open'); page('op').classList.add('done') } },
      ub: { ready: () => block(0), done: () => block(9) },
      gr: { ready: () => { write(0); page('gr').classList.remove('done') }, done: () => { write(letters + 1); page('gr').classList.add('done') } }
    }
    const acts = {
      async op({ wait, press }) {
        page('op').classList.add('open')
        await wait(1300)
        await press(page('op').querySelector('.x-menu'), work.op.done)
      },
      async ub({ wait, along }) {
        await wait(300)
        await along(1900, p => block(9 * p))
      },
      async gr({ wait, along }) {
        await along(3000, p => write(letters * p + p))
        page('gr').classList.add('done')
        await wait(300)
      }
    }
    function adding(on) {
      offer.classList.toggle('adding', on)
      offer.firstElementChild.textContent = on ? 'Adding…' : 'Add to Nook'
    }
    function clear() {
      layer.replaceChildren()
      adding(false)
      for (const key of keys) button(key).classList.remove('coming')
    }
    // The one that is added stands right before the puzzle piece, at the end of the line.
    function place() {
      const all = line.getBoundingClientRect(), k = all.width / line.offsetWidth, side = 30 * k
      return new DOMRect(all.right - parseFloat(getComputedStyle(line).paddingRight) * k - 2 * side, all.top, side, all.height)
    }
    const scene = (i, long) => ({
      long,
      pose() { clear(); added(i + 1); open(keys[i]); work[keys[i]].done() },
      async play(step) {
        const key = keys[i], store = page(key + '-store'), { wait, press } = step
        clear()
        added(i)
        open(key + '-store')
        await wait(1500)
        await press(offer, () => adding(true))
        await wait(500)
        work[key].ready()
        button(key).classList.add('on', 'coming')
        fly(layer, store.querySelector('.x-logo'), place(), { size: 17, fade: 1, landed: () => button(key).classList.remove('coming') })
        await wait(1000)
        open(key)
        clear()
        await wait(900)
        await acts[key](step)
        await wait(400)
      }
    })
    show('chrome-extensions', {
      scenes: [scene(0, 8700), scene(1, 9000), scene(2, 10100)],
      calm: 0,
      taken: clear
    })
  }

  // ---- Other browsers: one press in Nook's settings, and what the other browser keeps comes over: from Arc its spaces and pins too ----

  {
    const tab = $('others'), board = $('mv'), win = $('mv-win'), layer = $('mv-fly'), bar = board.querySelector('.mv-bar')
    for (const [key, name, logo] of [['edge', 'Edge', 'microsoft-edge'], ['brave', 'Brave', 'brave'], ['firefox', 'Firefox', 'firefox']]) {
      const more = bar.cloneNode(true)
      more.dataset.b = key
      more.querySelector('.mv-who img').src = 'logos/' + logo + '.svg'
      more.querySelector('.mv-who b').textContent = name
      win.before(more)
    }
    const olds = [...board.querySelectorAll('.mv-old')], froms = [...win.querySelectorAll('.mv-from')], counts = [...tab.querySelectorAll('.mv-list li')]
    const pins = [...win.querySelectorAll('.nk-pins .thing')], rows = [...win.querySelectorAll('.nk-t.thing')], things = [...pins, ...rows], pane = win.querySelector('.mv-pane')
    const theirs = [...olds[0].querySelectorAll('.mv-favs > span'), ...olds[0].querySelectorAll('.mv-pin')]
    const round = n => Math.round(n).toLocaleString('en-GB')

    function count(k, p) {
      const b = counts[k].querySelector('b'), n = b.dataset.n * p
      b.textContent = round(n)
      counts[k].classList.toggle('got', p > 0)
    }
    function state(row, now) {
      row.classList.toggle('reading', now === 'reading')
      row.classList.toggle('done', now === 'done')
    }
    // This browser behind Nook, and all it has in Nook, or nothing yet.
    function put(i, all) {
      layer.replaceChildren()
      olds.forEach((old, k) => old.classList.toggle('on', k === i))
      counts.forEach((one, k) => { one.classList.toggle('na', i > 0 && k < 3); count(k, all && (!i || k > 2) ? 1 : 0) })
      froms.forEach((row, k) => { row.classList.toggle('its', k === i); state(row, all && k === i ? 'done' : '') })
      near()
      win.classList.toggle('arc', all && !i)
      for (const thing of things) thing.classList.toggle('out', !all || i > 0)
    }
    const over = n => fly(layer, theirs[n], things[n].getBoundingClientRect(), { size: things[n].offsetWidth, fade: 1, landed: () => things[n].classList.remove('out') })
    // Where the window is short, its page moves up to the browser in question.
    function near() {
      const row = froms.find(one => one.classList.contains('its'))
      if (row) pane.style.translate = '0 ' + Math.min(0, pane.parentElement.clientHeight - row.offsetTop - row.offsetHeight - 36) + 'px'
    }
    const scene = i => ({
      long: i ? 5300 : 8300,
      pose: () => put(i, true),
      async play({ wait, press, along }) {
        put(i, false)
        await wait(i ? 1000 : 1400)
        await press(froms[i].querySelector('.mv-in'), () => state(froms[i], 'reading'))
        await wait(700)
        if (!i) {
          win.classList.add('arc')
          await along(600, p => count(0, p))
          await wait(200)
          for (let n = 0; n < 6; n++) { over(n); await wait(90) }
          await along(700, p => count(1, p))
          for (let n = 6; n < 9; n++) { over(n); await wait(140) }
          await along(700, p => count(2, p))
        } else {
          const marks = [...olds[i].querySelectorAll('.mv-mark')], there = froms[i].firstElementChild
          for (const mark of marks.slice(0, 5)) { fly(layer, mark, there.getBoundingClientRect(), { size: mark.offsetWidth * .8, fade: 0, landed() {} }); await wait(110) }
          await wait(200)
        }
        await along(900, p => count(3, p))
        await along(700, p => count(4, p))
        state(froms[i], 'done')
        await wait(500)
      }
    })
    new ResizeObserver(near).observe(pane.parentElement)
    show('others', { scenes: [0, 1, 2, 3, 4].map(scene), calm: 0, taken: () => layer.replaceChildren() })
  }

  // ---- PC, Mac and iPhone: a tab opened on one of them goes to the lists of the other two. It waits there: what is open on them stays open ----

  {
    const tab = $('devices'), layer = $('dv-fly'), way = $('dv-way')
    const devices = [...tab.querySelectorAll('.dvd')].map(el => ({
      el, made: [...el.querySelectorAll('.made')], own: el.querySelector('.own'), start: el.querySelector('.nk-new, .ip-new'), count: el.querySelector('small'),
      leaves: leavesOf(el.querySelector('.nk-page')), hosts: [...el.querySelectorAll('.hosts > span')]
    }))
    const phone = devices[2].el
    new ResizeObserver(() => {
      const s = phone.clientWidth / 398
      phone.style.setProperty('--s', s.toFixed(4))
      phone.style.setProperty('--zoom', Math.max(1.25, Math.min(1.9, .7 / s)).toFixed(3))   // the smaller it is, the larger its type
    }).observe(phone)

    // On each of them, one page is in front: its own, or the tab that was opened there.
    function front({ made, own, leaves, hosts }, n) {
      own.classList.toggle('cur', !n)
      made.forEach((row, i) => row.classList.toggle('cur', i === n - 1))
      for (const all of [leaves, hosts]) all.forEach((one, i) => one.classList.toggle('on', i === n))
    }
    const many = (device, n) => { device.count.textContent = 2 + n }
    // The first n are in all three lists, each in front where it was opened.
    function put(n) {
      layer.replaceChildren()
      way.classList.remove('lit')
      devices.forEach((device, d) => {
        device.el.classList.remove('now')
        device.made.forEach((row, i) => { row.classList.toggle('out', i >= n); row.classList.remove('come') })
        front(device, d < n ? d + 1 : 0)
        many(device, n)
      })
    }
    // From the middle of one row to the middle of another.
    function send(from, to, landed) {
      const box = layer.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), chip = document.createElement('span')
      chip.className = 'dv-chip'
      chip.append(from.querySelector('svg').cloneNode(true), from.querySelector('span').cloneNode(true))
      layer.append(chip)
      const at = r => 'translate(' + (r.left + r.width / 2 - box.left - chip.offsetWidth / 2) + 'px, ' + (r.top + r.height / 2 - box.top - chip.offsetHeight / 2) + 'px)'
      chip.animate([{ transform: at(a), opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .9 }, { transform: at(b), opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'forwards' }).finished.then(() => {
        if (!chip.isConnected) return
        chip.remove()
        landed()
      }, () => {})
    }
    const scene = i => ({
      long: i ? 4700 : 5300,
      pose: () => put(i + 1),
      async play({ wait, press }) {
        put(i)
        const here = devices[i], others = devices.filter(device => device !== here)
        await wait(i ? 600 : 1200)
        here.el.classList.add('now')
        await wait(500)
        await press(here.start, () => {
          here.made[i].classList.remove('out')
          front(here, i + 1)
          many(here, i + 1)
        })
        await wait(700)
        way.classList.add('lit')
        for (const other of others) send(here.made[i], other.made[i], () => {
          other.made[i].classList.remove('out')
          other.made[i].classList.add('come')
          many(other, i + 1)
        })
        await wait(1500)
        way.classList.remove('lit')
        here.el.classList.remove('now')
        await wait(400)
      }
    })
    show('devices', { scenes: [scene(0), scene(1), scene(2)], calm: 2, taken: () => layer.replaceChildren() })
  }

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
  tell(null)
  siftTo('')
  for (const input of sift.querySelectorAll('input')) input.addEventListener('change', () => siftTo(input.value))
  sift.hidden = false
  lay($('page').clientWidth > 640)
})()
