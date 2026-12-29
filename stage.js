// The examples play for as long as they are clearly in view: one scene after another, a rest on what each ends in, and
// round again. Out of view or in a hidden tab, time stands still in them. Pressed or dragged by a visitor, an
// example is theirs, and takes up its round again a while after the last touch. What each one plays is in play.js and
// iphone.js. Where less motion is asked for nothing plays: what a scene ends in stands still, and its name shows it.

(function () {
  'use strict'

  const root = document.documentElement
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const nap = ms => new Promise(done => setTimeout(done, ms))
  const over = Symbol('over')        // what a scene is ended with, in the middle of anything
  const rest = 2000                  // on what a scene ends in
  const back = 6000                  // from the last touch to its own round
  const enough = .4, little = .3     // how much of it is seen as it begins, and as it stops
  const shows = []

  // ---- How large it is drawn: so that what its scenes are about, which `data-fit` says the size of, fits the room ----

  const least = 1, most = 1.4
  const sizes = new ResizeObserver(all => {
    for (const { target, contentRect: { width, height } } of all) {
      const [w, h] = target.dataset.fit.split(' ')
      target.style.setProperty('--size', Math.max(least, Math.min(most, width / w, height / h)).toFixed(3))
    }
  })
  for (const shown of document.querySelectorAll('.shown[data-fit]')) sizes.observe(shown)

  // ---- When it plays ----

  function look(one) {
    const on = !!one.run && one.seen && !document.hidden && !(one.paused && one.alone)
    if (one.on === on) return
    one.on = on
    one.tab.classList.toggle('held', !on && !!one.run)
    if (on) wake(one)
  }
  function wake(one) {
    for (const go of one.waiting.splice(0)) go()
  }
  const lookAll = () => { for (const one of shows) look(one) }

  const eye = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const one = shows.find(one => one.stage === entry.target)
      const part = entry.intersectionRect.height / Math.min(entry.boundingClientRect.height || 1, innerHeight)
      const seen = entry.isIntersecting && part >= (one.seen ? little : enough)
      if (seen === one.seen) continue
      one.seen = seen
      look(one)
    }
  }, { threshold: Array.from({ length: 41 }, (_, i) => i / 40) })

  // ---- What a scene is made of ----

  function steps(one, mine) {
    const on = () => { if (one.run !== mine) throw over }
    async function moving() {
      while (!one.on) { await new Promise(go => one.waiting.push(go)); on() }
    }
    async function wait(ms) {
      for (let left = ms; left > 0;) {
        await moving()
        const from = performance.now()
        await nap(Math.min(left, 80))
        on()
        if (!one.on) continue
        const gone = performance.now() - from
        left -= gone
        far(one, gone)
      }
    }
    async function along(ms, move) {
      for (let gone = 0; gone < ms;) {
        await moving()
        const from = performance.now()
        await new Promise(done => requestAnimationFrame(done))
        on()
        const bit = Math.min(50, performance.now() - from)
        gone = Math.min(ms, gone + bit)
        far(one, bit)
        const part = gone / ms
        move(part < .5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2)
      }
    }
    // The thing itself goes down, does what it does, and comes up.
    async function press(things, what) {
      const all = [].concat(things)
      for (const thing of all) thing.classList.add('pressed')
      await wait(240)
      what()
      await wait(220)
      for (const thing of all) thing.classList.remove('pressed')
    }
    return { wait, along, press, alone: one.alone }
  }

  // ---- The scenes: their words, their names, and how far the one that plays has come ----

  function far(one, ms) {
    one.gone += ms
    const name = one.names[one.at]
    if (name) name.style.setProperty('--p', Math.min(1, one.gone / one.scenes[one.at].long).toFixed(3))
  }
  function mark(one, i) {
    one.at = i
    one.gone = 0
    one.names.forEach((name, n) => {
      name.style.setProperty('--p', 0)
      if (n === i) name.setAttribute('aria-current', 'true')
      else name.removeAttribute('aria-current')
    })
    one.tells.forEach((tell, n) => tell.classList.toggle('on', n === i))
  }

  // What is said aloud when a visitor does something is not said when it happens by itself.
  function hush(one, on) {
    for (const said of one.tab.querySelectorAll('[role="status"], [aria-live="polite"]')) {
      if (on) { said.dataset.live = said.getAttribute('aria-live') || ''; said.setAttribute('aria-live', 'off') }
      else if (said.dataset.live !== undefined) {
        if (said.dataset.live) said.setAttribute('aria-live', said.dataset.live)
        else said.removeAttribute('aria-live')
        delete said.dataset.live
      }
    }
  }

  async function play(one, i, alone) {
    stop(one)
    clearTimeout(one.later)
    const mine = one.run = {}
    one.alone = alone
    if (alone) hush(one, true)
    look(one)
    const step = steps(one, mine)
    try {
      for (;;) {
        const scene = one.scenes[i]
        mark(one, i)
        await scene.play(step)
        await step.wait(scene.rest || rest)
        scene.long = one.gone   // so the next time round it is told to the moment
        if (!alone) break
        i = (i + 1) % one.scenes.length
      }
    } catch (why) { if (why !== over) throw why; return }
    stop(one)
    wait(one)
  }
  function stop(one) {
    if (!one.run) return
    one.run = null
    if (one.alone) hush(one, false)
    for (const thing of one.tab.querySelectorAll('.pressed')) thing.classList.remove('pressed')
    look(one)
    wake(one)
  }

  // ---- By a visitor ----

  // Its own round again, once nobody has touched it for a while: not while the keyboard is in it, and not after the pause.
  function wait(one) {
    clearTimeout(one.later)
    if (still.matches || one.paused) return
    one.later = setTimeout(() => {
      if (one.run || one.paused || one.tab.querySelector(':focus-visible')) return
      play(one, one.next ? one.next() : (one.at + 1) % one.scenes.length, true)
    }, Math.max(rest, one.touched + back - Date.now()))
  }
  function take(one) {
    const played = one.run
    one.touched = Date.now()
    stop(one)
    if (played && one.taken) one.taken()
    const name = one.names[one.at]
    if (name) name.style.setProperty('--p', 0)
    wait(one)
  }
  function choose(one, i) {
    one.touched = Date.now()
    stop(one)
    if (one.taken) one.taken()
    if (!still.matches || !one.scenes[i].pose) return void play(one, i, false)
    mark(one, i)
    one.scenes[i].pose()
    for (const thing of one.fades) thing.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' })
  }
  function pause(one, on) {
    one.paused = on
    one.button.setAttribute('aria-pressed', String(on))
    clearTimeout(one.later)
    look(one)
    if (!on && !one.run) play(one, one.next ? one.next() : (one.at + 1) % one.scenes.length, true)
  }

  // With less motion asked for: what tells the most, standing still.
  function calm(one) {
    stop(one)
    clearTimeout(one.later)
    if (one.button) one.button.hidden = still.matches
    if (one.taken) one.taken()
    if (!still.matches) return void play(one, 0, true)
    mark(one, one.calm)
    if (one.pose) one.pose()
    else one.scenes[one.calm].pose()
  }

  // An example. `scenes`: each with `play`, about how `long` it takes with its rest, and `pose`, what it ends in, at once.
  // `calm`: the scene that stands where less motion is asked for, or `pose` for the whole. `taken`: what is seen to as a
  // visitor takes it. `next`: where its own round goes on after them.
  function show(id, { scenes, calm: which = 0, pose, taken, next }) {
    const tab = document.getElementById(id), stage = tab.querySelector('.top + *')
    const one = {
      tab, stage, scenes, calm: which, pose, taken, next,
      names: [...tab.querySelectorAll('.names .slot')],
      tells: [...tab.querySelectorAll('.tell > div')],
      fades: [...tab.querySelectorAll('.shown')],
      at: 0, gone: 0, run: null, alone: false, on: false, seen: false, paused: false, touched: 0, later: 0, waiting: []
    }
    const its = {
      take: () => take(one),
      mark: i => { if (one.at !== i) mark(one, i) },
      /// A scene a visitor chose plays.
      chosen: () => !!one.run && !one.alone
    }
    one.names.forEach((name, i) => name.addEventListener('click', () => choose(one, i)))

    one.button = document.createElement('button')
    one.button.type = 'button'
    one.button.className = 'hold'
    one.button.setAttribute('aria-label', 'Pause ' + tab.dataset.name)
    one.button.setAttribute('aria-pressed', 'false')
    one.button.innerHTML = '<svg aria-hidden="true"><use href="#i-wait"/></svg>'
    one.button.addEventListener('click', () => pause(one, !one.paused))
    stage.append(one.button)

    const touched = event => {
      if (!event.isTrusted || event.target.closest('.hold')) return
      one.touched = Date.now()
      if (!one.run) wait(one)
    }
    const pressed = event => {
      if (event.isTrusted && event.target.closest('button:not(.hold), input, label') && !event.target.closest('.names')) take(one)
    }
    for (const what of ['pointerdown', 'pointerup', 'keydown', 'wheel', 'focusout']) tab.addEventListener(what, touched, { passive: true })
    tab.addEventListener('click', pressed, true)
    tab.addEventListener('input', pressed, true)
    shows.push(one)
    eye.observe(stage)
    calm(one)
    return its
  }

  window.nookStage = { show }

  document.addEventListener('visibilitychange', lookAll)
  still.addEventListener('change', () => { for (const one of shows) calm(one) })
})()
