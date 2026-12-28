// A part of the page plays once you stop on it: when it has been the one in the middle for a moment, a hand goes to its
// buttons and presses them, and what they do is seen, once. Then it rests, with Again by its name. It does not begin while a
// pointer moves about there; once begun it runs to its end, and a part that a visitor presses something in is theirs from
// then on, as they left it. What each part plays is in play.js. Where less motion is asked for, nothing plays until Play is
// pressed.

(function () {
  'use strict'

  const root = document.documentElement
  const page = document.getElementById('page')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const nap = ms => new Promise(done => setTimeout(done, ms))
  const over = Symbol('over')   // what a play is ended with, in the middle of anything
  const stay = 300
  const shows = []
  let front = null   // the part most in view
  let soon = 0

  function makeHand() {
    const hand = document.createElement('span')
    hand.className = 'hand out'
    hand.setAttribute('aria-hidden', 'true')
    hand.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5.500 3.500l13.500 7.700-6 1.700-3.300 5.600z"/></svg>'
    return hand
  }

  // It does not begin while somebody is about: a pointer moving over it, or the keyboard in it. Once begun it waits only
  // while a list or the phone's column lies over it.
  const about = show => !show.free && (Date.now() < show.held || !!show.tab.querySelector('.top ~ :focus-visible, .top ~ * :focus-visible, .top :focus-visible:not(.self)'))
  const covered = () => !!document.querySelector('dialog[open]') || root.classList.contains('open-column')
  const busy = show => show.paused || covered()

  // ---- What a play is made of ----

  function steps(show, mine) {
    const hand = show.hand
    const on = () => { if (show.run !== mine) throw over }

    // Time stands still while it is held.
    async function wait(ms) {
      for (let left = ms; left > 0;) {
        const bit = Math.min(left, 100)
        await nap(bit)
        on()
        const now = busy(show)
        hand.classList.toggle('away', now)
        if (!now) left -= bit
      }
    }

    const place = (x, y) => { hand.style.transform = 'translate(' + x + 'px, ' + y + 'px)' }
    function spot(thing, x, y) {
      const a = thing.getBoundingClientRect(), b = show.tab.getBoundingClientRect()
      return [Math.min(a.left - b.left + a.width * x, b.width - 8), a.top - b.top + a.height * y]
    }

    async function to(thing, x = .5, y = .5, ms = 620) {
      const [left, top] = spot(thing, x, y)
      hand.style.transitionDuration = ms === 620 ? '' : ms + 'ms'
      if (hand.classList.contains('out')) {   // it comes in from a little way off
        show.tab.append(hand)
        hand.classList.add('at-once')
        place(Math.min(left + 80, show.tab.clientWidth - 30), top + 110)
        hand.getBoundingClientRect()
        hand.classList.remove('at-once', 'out')
      }
      place(left, top)
      await wait(ms)
    }

    async function press(thing, what, x, y, ms = 620) {
      await to(thing, x, y, ms)
      hand.classList.add('down')
      await wait(ms < 620 ? 80 : 140)
      what ? what() : thing.click()
      hand.classList.remove('down')
      await wait(ms < 620 ? 100 : 160)
    }

    async function along(ms, move) {
      for (let gone = 0; gone < ms;) {
        const was = performance.now()
        await new Promise(done => requestAnimationFrame(done))
        on()
        if (busy(show)) { await wait(100); continue }
        gone = Math.min(ms, gone + Math.min(50, performance.now() - was))
        const part = gone / ms
        move(part < .5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2)
      }
    }

    // Carried along: what is moved is told how far it is, and the hand keeps to it.
    async function carry(thing, ms, move, x = .5, y = .5, lead = 620) {
      await to(thing, x, y, lead)
      hand.classList.add('down', 'at-once')
      await along(ms, part => { move(part); place(...spot(thing, x, y)) })
      hand.classList.remove('down', 'at-once')
    }

    const finger = on => hand.classList.toggle('finger', on)

    return { wait, to, press, carry, along, finger, rest: () => hand.classList.add('out') }
  }

  // ---- Play, Playing, Again ----

  const words = {
    ready: ['#i-play', 'Play', 'Play'],
    waiting: ['#i-play', 'Play', 'Play'],
    playing: ['#i-wait', 'Playing', 'Stop'],
    done: ['#i-undo', 'Again', 'Play again']
  }
  function be(show, state) {
    show.state = state
    if (!show.ctrl) return
    const [icon, word, name] = words[state]
    show.ctrl.dataset.state = state
    show.button.querySelector('use').setAttribute('href', icon)
    show.button.lastElementChild.textContent = word
    show.button.setAttribute('aria-label', name)
  }

  // What is said aloud when a visitor does something is not said when it happens by itself.
  function hush(show, on) {
    for (const one of show.tab.querySelectorAll('[role="status"], [aria-live="polite"]')) {
      if (on) { one.dataset.live = one.getAttribute('aria-live') || ''; one.setAttribute('aria-live', 'off') }
      else if (one.dataset.live !== undefined) {
        if (one.dataset.live) one.setAttribute('aria-live', one.dataset.live)
        else one.removeAttribute('aria-live')
        delete one.dataset.live
      }
    }
  }

  function play(show, alone) {
    clearTimeout(show.staying)
    show.staying = 0
    for (const one of shows) if (one !== show && one.run && !one.paused) pause(one, true)
    stop(show)
    show.theirs = false
    show.played = true
    show.paused = false
    show.fresh = alone ? Date.now() + 700 : 0
    const mine = show.run = {}
    hush(show, true)
    show.rest('play')
    show.tab.classList.add('by-itself')
    be(show, 'playing')
    const step = steps(show, mine)
    ;(async () => {
      try { await show.how(step) } catch (why) { if (why !== over) throw why; return }
      if (show.run !== mine) return
      stop(show)
      be(show, 'done')
    })()
  }
  function stop(show) {
    if (!show.run) return
    show.run = null
    show.paused = false
    show.hand.className = 'hand out'
    show.hand.remove()
    show.tab.classList.remove('by-itself')
    hush(show, false)
  }
  function pause(show, on) {
    if (show.paused === on) return
    show.paused = on
    show.hand.classList.toggle('away', on)
  }
  // Well out of view, a play in the middle is put back as it was, and a finished one is set to play again on return. One
  // a visitor has made theirs is left as it is.
  function reset(show) {
    clearTimeout(show.staying)
    show.staying = 0
    if (show.run) {
      stop(show)
      show.rest('away')
      show.played = false
      be(show, 'ready')
    } else if (show.state === 'waiting') be(show, 'ready')
    else if (show.state === 'done' && !show.theirs) show.played = false
  }

  // ---- Which part plays: the one most in view, as soon as it is mostly there ----

  const may = show => !show.played && !show.theirs && !still.matches && !document.hidden && !covered() && !about(show) &&
    (!root.classList.contains('at-start') || show.seen.part >= .9)

  const seenOf = show => {
    const a = show.tab.getBoundingClientRect(), b = page.getBoundingClientRect()
    const most = Math.min(a.height, b.height)
    return { part: (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) / most, off: Math.abs(a.top + a.bottom - b.top - b.bottom) }
  }
  let fromTop = 0, fromAt = 0, pace = 0
  function choose() {
    const now = performance.now()
    if (now - fromAt >= 40) {
      pace = Math.abs(page.scrollTop - fromTop) / (now - fromAt)
      fromTop = page.scrollTop
      fromAt = now
    }
    let best = null, near = Infinity, going = null
    for (const show of shows) {
      show.seen = seenOf(show)
      const { part, off } = show.seen
      if (show.run && part >= .1 && (!going || part > going.seen.part)) going = show
      if (part > (show === front ? .4 : pace < .05 ? .4 : .6) && off < near) { best = show; near = off }
    }
    if (!going && !best) for (const show of shows) if (show.run && show.seen.part >= .02 && (!going || show.seen.part > going.seen.part)) going = show
    front = going || best
    for (const show of shows) {
      const { part } = show.seen
      if (show.run) {
        if (part < .02) reset(show)
        else pause(show, show !== front || document.hidden)
      } else if (show.state === 'waiting' && show !== front) reset(show)
      else if (part < .02) reset(show)
    }
    if (front && !front.run && !front.staying && pace < .8 && (front.state === 'ready' || front.state === 'done') && may(front)) {
      const show = front
      if (show.state === 'ready') be(show, 'waiting')
      show.staying = setTimeout(() => {
        show.staying = 0
        if (front === show && !show.run && may(show) && show.seen.part > .35 && pace < .8) play(show, true)
        else if (show.state === 'waiting') be(show, 'ready')
      }, stay)
    }
  }

  function later() {
    clearTimeout(soon)
    soon = setTimeout(choose, 60)
  }

  // A part: what it plays, how it is put back to where its play begins, and what is seen to as a visitor takes it.
  function show(id, how, rest, taken, opts = {}) {
    const tab = document.getElementById(id)
    const one = {
      tab, how, rest,
      free: !!opts.free,
      theirs: false,
      paused: false,
      held: 0,
      fresh: 0,
      staying: 0,
      run: null,
      hand: makeHand(),
      seen: { part: 0, off: 0 },
      played: false,
      state: 'ready',
      take() {
        if (one.theirs && !one.run) return
        one.theirs = true
        clearTimeout(one.staying)
        one.staying = 0
        stop(one)
        if (taken) taken()
        be(one, 'ready')
      }
    }
    if (root.classList.contains('framed')) return one   // beside another page it is there to be read

    one.ctrl = document.createElement('div')
    one.ctrl.className = 'ctrl'
    one.button = document.createElement('button')
    one.button.type = 'button'
    one.button.className = 'self'
    one.button.innerHTML = '<svg aria-hidden="true"><use href="#i-play"/></svg><span></span>'
    one.ctrl.append(one.button)
    one.button.addEventListener('click', () => {
      one.held = 0
      if (one.state !== 'playing') return play(one)
      if (Date.now() < one.fresh) return
      stop(one)
      one.rest('stop')
      be(one, 'ready')
    })
    tab.querySelector('.top').append(one.ctrl)
    be(one, 'ready')

    const seen = ms => event => {
      if (!event.isTrusted || event.target.closest('.self')) return
      if (event.type !== 'pointermove' || event.movementX || event.movementY) one.held = Date.now() + ms
    }
    tab.addEventListener('pointermove', seen(900), { passive: true })
    tab.addEventListener('pointerdown', seen(1500), { passive: true })
    tab.addEventListener('pointerleave', () => { if (Date.now() < one.held) one.held = Date.now() + 300 })
    const pressed = event => { if (event.isTrusted && event.target.closest('button:not(.self, .nk-fold), input, label')) one.take() }
    tab.addEventListener('click', pressed, true)
    tab.addEventListener('input', pressed, true)
    shows.push(one)
    return one
  }

  window.nookStage = {
    show,
    /// The arrow in the line above: the part in front, from its beginning.
    again(id) {
      const one = shows.find(one => one.tab.id === id)
      if (!one || !one.ctrl) return false
      play(one)
      return true
    },
    /// A part taken as a visitor's press takes it, by an address or a name that leads into it.
    take(id) {
      const one = shows.find(one => one.tab.id === id)
      if (one) one.take()
    }
  }

  page.addEventListener('scroll', later, { passive: true })
  addEventListener('resize', later)
  document.addEventListener('visibilitychange', later)
  still.addEventListener('change', () => { if (still.matches) for (const show of shows) reset(show); later() })
  addEventListener('load', later)
  setInterval(choose, 150)
})()
