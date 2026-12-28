// The site as Nook: a column of tabs and the page beside it. The tabs are the parts of the one page, in turn: scrolling goes
// through them and the column, the address and the phone's bar follow; a tab pressed in the column scrolls to its part.
// Here too: the first screen before the site becomes Nook, the spaces, the phone's column, and anything by its name with
// Ctrl+K. None of it is kept or sent anywhere.

(function () {
  'use strict'

  const $ = id => document.getElementById(id)
  const root = document.documentElement
  const page = $('page')
  const look = window.nookLook
  const tabs = [...page.querySelectorAll('.tab[id]')]
  const say = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }))

  // ---- On a Mac, the Mac's keys ----

  if (/Mac/.test(navigator.platform) && !navigator.maxTouchPoints) {
    for (const key of document.querySelectorAll('kbd[data-mac]')) key.textContent = key.dataset.mac
  }

  // ---- The tab being read: the raised one ----

  let now = null

  function be(tab) {
    if (tab === now) return
    const from = now
    now = tab
    for (const one of tabs) one.classList.toggle('open', one === tab)
    for (const link of document.querySelectorAll('.column a[href^="#"]')) {
      if (!link.closest('.tabs, .pins')) continue
      if (link.hash === '#' + tab.id) {
        link.setAttribute('aria-current', 'true')
        const band = link.closest('.band')
        if (band) band.querySelector('.head').setAttribute('aria-expanded', 'true')
        if (from) keepInSight(link)
      } else link.removeAttribute('aria-current')
    }
    const where = document.createElement('b')
    where.textContent = ' / ' + tab.dataset.name
    $('at-tab').replaceChildren(...(tab === tabs[0] ? [] : [where]))
    $('bar-name').textContent = tab.dataset.name
    $('bar-icon').setAttribute('href', '#i-' + tab.dataset.glyph)
    $('go-back').disabled = tab === tabs[0]
    $('go-forward').disabled = tab === tabs[tabs.length - 1]
    // The address says where you are, so that it can be kept or sent; Back is left as it was.
    if (from) history.replaceState(null, '', tab === tabs[0] ? location.pathname + location.search : '#' + tab.id)
    say('nook-tab', { tab: tab.id, from: from && from.id })
  }

  // The column scrolls by itself, and only as far as it has to; the page is left where it is.
  function keepInSight(link) {
    const list = link.closest('.places-of-it'), a = link.getBoundingClientRect(), b = list.getBoundingClientRect()
    if (a.top < b.top + 8) list.scrollTop -= b.top + 8 - a.top
    else if (a.bottom > b.bottom - 8) list.scrollTop += a.bottom - b.bottom + 8
  }

  const was = { quiet: 'shield', phone: 'iphone', gestures: 'iphone', 'ad-blocker': 'shield', words: 'reader-view', films: 'picture-in-picture', tidy: 'tidy-tabs', beside: 'split-view', asleep: 'sleeping-tabs', extensions: 'chrome-extensions', away: 'everything', find: 'everything', layout: 'everything' }
  const named = () => { const id = decodeURIComponent(location.hash.slice(1)); return $(was[id] || id) }
  const asked = () => tabs.find(tab => tab === named())
  // What had a tab of its own once and is a line in Everything it does now: its old address leads to that line.
  const line = () => { const one = named(); return one && one.matches('#cells .evc') ? one : null }
  const lead = at => { const one = line(); if (one) goToLine(one, at); else if (asked()) goTo(asked(), at); return one || asked() }

  // A tab asked for is the one in front while the page scrolls to it, and until you scroll yourself: near the end of the
  // page it may not reach the top.
  let held = null, arrived = null, quiet = 0
  function goTo(tab, at) {
    held = tab
    arrived = null
    settle()
    be(tab)
    scrollTo(0, 1)   // Safari holds the part the address named in its place until the window is scrolled; the window has nowhere to go
    page.scrollTo({ top: page.scrollTop + tab.getBoundingClientRect().top - page.getBoundingClientRect().top, behavior: at || 'auto' })
    showColumn(false)
  }
  // A line in Everything it does: the part as ever, further down only if the line, and the keys or the themes that go with
  // it, would be out of sight. The keyboard is on it, so what it is about is said.
  function goToLine(one, at) {
    if (one.getAttribute('aria-expanded') === 'false') one.click()   // the shortcuts are asked for, not only their name
    goTo($('everything'), at)
    window.nookStage.take('everything')
    one.focus({ preventScroll: true })
    one.classList.add('here')
    one.addEventListener('blur', () => one.classList.remove('here'), { once: true })
    const more = { keys: $('board'), themes: $('chooser') }[one.id] || one
    const top = $('everything').getBoundingClientRect().top
    const under = Math.min(more.getBoundingClientRect().bottom - top + 76 - page.clientHeight, one.getBoundingClientRect().top - top - 96)
    if (under > 0) page.scrollTo({ top: page.scrollTop + top - page.getBoundingClientRect().top + under, behavior: at || 'auto' })
  }
  for (const how of ['wheel', 'touchmove', 'keydown']) page.addEventListener(how, () => { held = null }, { passive: true })
  // However else the page is scrolled (its bar, the middle button): once it has come to rest, moving on lets go.
  function settle() {
    clearTimeout(quiet)
    quiet = setTimeout(() => { arrived = page.scrollTop }, 180)
  }
  page.addEventListener('scroll', () => {
    if (!held) return
    if (arrived === null) settle()
    else if (Math.abs(page.scrollTop - arrived) > 40) held = null
  }, { passive: true })

  function follow() {
    if (held) return be(held)
    const box = page.getBoundingClientRect(), line = box.top + box.height * .38
    let here = tabs[0]
    for (const tab of tabs) if (tab.getBoundingClientRect().top <= line) here = tab
    if (page.scrollTop + page.clientHeight >= page.scrollHeight - 4) here = tabs[tabs.length - 1]
    be(here)
  }

  // Where the page grows narrower or wider, the part being read stays where it is, whatever happens to those above it.
  let at = null
  const topOf = tab => tab.getBoundingClientRect().top - page.getBoundingClientRect().top
  const mark = () => { at = now && { tab: now, top: topOf(now) } }
  function keep(change) {
    if (change) { mark(); change() }
    if (at && Math.abs(topOf(at.tab) - at.top) > 1) page.scrollTo({ top: page.scrollTop + topOf(at.tab) - at.top, behavior: 'instant' })
  }
  page.keep = keep
  let across = page.clientWidth

  if (root.classList.contains('framed') && asked()) {
    // Beside another page: the one tab asked for, and nothing else.
    root.classList.add('only')
    for (const tab of tabs) tab.classList.toggle('open', tab === asked())
  } else if (tabs.length) {
    let waiting = false
    const soon = () => {
      if (waiting) return
      waiting = true
      requestAnimationFrame(() => { waiting = false; follow(); if (page.clientWidth === across) mark() })
    }
    page.addEventListener('scroll', () => { if (page.clientWidth === across) mark(); soon() }, { passive: true })
    new ResizeObserver(() => { if (page.clientWidth !== across) { across = page.clientWidth; keep() } }).observe(page)
    addEventListener('resize', soon)
    addEventListener('hashchange', () => { if (!lead()) goTo(tabs[0]) })
    $('go-back').addEventListener('click', () => goTo(tabs[Math.max(0, tabs.indexOf(now) - 1)]))
    $('go-forward').addEventListener('click', () => goTo(tabs[Math.min(tabs.length - 1, tabs.indexOf(now) + 1)]))
    $('again').addEventListener('click', () => say('nook-again', { tab: now.id }))
    // A tab pressed that is already in the address is gone to all the same.
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]')
      const tab = link && tabs.find(tab => '#' + tab.id === link.hash)
      if (!tab || event.ctrlKey || event.metaKey || event.shiftKey) return
      event.preventDefault()
      goTo(tab)
    })
  }
  if (!tabs.length) {
    $('go-back').addEventListener('click', () => history.back())
    $('go-forward').addEventListener('click', () => history.forward())
    $('again').addEventListener('click', () => { page.scrollTop = 0 })
  }

  // ---- The groups, folded and open ----

  for (const head of document.querySelectorAll('.head')) {
    head.addEventListener('click', () => head.setAttribute('aria-expanded', head.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'))
  }

  // ---- The phone's column, under the page ----

  function showColumn(on) {
    root.classList.toggle('open-column', on)
    $('open-column').setAttribute('aria-expanded', String(on))
  }
  $('open-column').addEventListener('click', () => showColumn(!root.classList.contains('open-column')))
  page.addEventListener('click', () => { if (root.classList.contains('open-column')) showColumn(false) })

  // ---- The first screen: the waitlist and a picture of Nook. Scrolled on, the column comes in and the site is Nook ----

  const hero = page.querySelector('.tab.start')
  if (hero && root.hasAttribute('data-start') && !root.classList.contains('framed')) {
    const parts = [...hero.children]
    let looking = false
    const atStart = () => {
      looking = false
      const top = page.getBoundingClientRect().top
      root.classList.toggle('at-start', parts.some(part => part.getBoundingClientRect().bottom > top + 1) && !root.classList.contains('open-column'))
    }
    new ResizeObserver(() => { root.style.setProperty('--hero', hero.offsetHeight + 'px'); atStart() }).observe(hero)
    page.addEventListener('scroll', () => { if (!looking) { looking = true; requestAnimationFrame(atStart) } }, { passive: true })
    atStart()
  } else root.classList.remove('at-start')

  // ---- Spaces: the window takes the colour, the name and the picture of the one chosen ----

  const places = $('places') ? [...$('places').querySelectorAll('button')] : []
  const face = document.querySelector('.column .face'), word = document.querySelector('.column .word')
  const own = face.firstElementChild

  for (const place of places) {
    place.addEventListener('click', () => {
      const id = place.dataset.space
      for (const one of places) one.setAttribute('aria-pressed', String(one === place))
      root.dataset.space = id
      word.textContent = place.textContent.trim()
      face.className = 'face ' + place.className
      face.replaceChildren(id ? place.querySelector('svg').cloneNode(true) : own)
    })
  }

  // ---- Anything by its name: Ctrl+K, as in Nook ----

  const glyph = from => { const one = from.querySelector('svg'); return one ? one.cloneNode(true) : document.createElement('i') }
  const all = [...document.querySelectorAll('.column a')].filter(link => link.closest('.pins, .tabs, .foot') && !link.closest('.maker'))
    .map(link => ({ name: link.textContent.trim(), where: '', icon: glyph(link), go: () => link.click() }))
  for (const one of document.querySelectorAll('#cells button')) {
    all.push({ name: one.textContent.trim(), where: 'Everything', icon: glyph(one), go: () => goToLine(one) })
  }
  for (const one of document.querySelectorAll('.asked summary')) {
    all.push({ name: one.textContent.trim(), where: 'Questions', icon: glyph(one), go: () => { one.parentElement.open = true; goTo($('questions')); one.focus({ preventScroll: true }) } })
  }

  let go = null

  function find() {
    if (go) return
    let listed = [], at = 0
    go = document.createElement('dialog')
    go.className = 'go'
    go.setAttribute('aria-label', 'Go to a tab by its name')
    const field = document.createElement('div'), list = document.createElement('ul'), input = document.createElement('input')
    field.className = 'go-field'
    field.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM15 15l4.5 4.5"/></svg>'
    input.type = 'text'
    input.placeholder = 'Type a few letters'
    input.autocomplete = 'off'
    input.spellcheck = false
    for (const [name, value] of [['role', 'combobox'], ['aria-expanded', 'true'], ['aria-controls', 'go-list'], ['aria-label', 'Which tab']]) input.setAttribute(name, value)
    list.id = 'go-list'
    list.setAttribute('role', 'listbox')
    field.append(input)
    go.append(field, list)
    document.body.append(go)

    const visit = place => { go.close(); place.go() }
    const pick = to => {
      if (!listed.length) return
      at = (to + listed.length) % listed.length
      ;[...list.children].forEach((row, i) => row.setAttribute('aria-selected', String(i === at)))
      input.setAttribute('aria-activedescendant', 'go-' + at)
      list.children[at].scrollIntoView({ block: 'nearest' })
    }
    const fill = () => {
      const typed = input.value.trim().toLowerCase()
      const seen = new Set()
      listed = all.filter(place => typed ? place.name.toLowerCase().includes(typed) : !place.where)
      if (typed) listed.sort((a, b) => b.name.toLowerCase().startsWith(typed) - a.name.toLowerCase().startsWith(typed))
      // A tab comes before the line about the same thing.
      listed = listed.filter(place => !(place.where && seen.has(place.name)) && seen.add(place.name))
      list.replaceChildren(...listed.map((place, i) => {
        const row = document.createElement('li'), name = document.createElement('span'), where = document.createElement('small')
        row.id = 'go-' + i
        row.setAttribute('role', 'option')
        const from = typed ? place.name.toLowerCase().indexOf(typed) : -1
        if (from < 0) name.textContent = place.name
        else {
          const found = document.createElement('mark')
          found.textContent = place.name.slice(from, from + typed.length)
          name.append(place.name.slice(0, from), found, place.name.slice(from + typed.length))
        }
        where.textContent = place.where
        row.append(place.icon.cloneNode(true), name, where)
        row.addEventListener('pointermove', () => { if (at !== i) pick(i) })
        row.addEventListener('click', () => visit(place))
        return row
      }))
      if (!listed.length) {
        const none = document.createElement('li')
        none.className = 'none'
        none.textContent = 'No tab by that name'
        list.append(none)
      }
      pick(0)
    }
    input.addEventListener('input', fill)
    go.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') pick(at + 1)
      else if (event.key === 'ArrowUp') pick(at - 1)
      else if (event.key === 'Enter' && listed[at]) visit(listed[at])
      else return
      event.preventDefault()
    })
    go.addEventListener('click', event => { if (event.target === go) go.close() })
    go.addEventListener('close', () => { go.remove(); go = null })
    fill()
    go.showModal()
    input.focus()
  }

  for (const id of ['address', 'bar-address']) if ($(id)) $(id).addEventListener('click', find)
  addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      if (go) go.close()
      else find()
    } else if (event.key === 'Escape' && !go && root.classList.contains('open-column')) showColumn(false)
  })

  // The wheel turned over the column or the address scrolls the page too, where the column has no more of its own to show.
  for (const frame of document.querySelectorAll('.column, .line')) {
    frame.addEventListener('wheel', event => {
      const list = event.target.closest('.places-of-it')
      if (event.ctrlKey || (list && list.scrollHeight > list.clientHeight + 1)) return
      held = null
      page.scrollBy({ top: event.deltaY * (event.deltaMode === 1 ? 32 : 1), behavior: 'instant' })
    }, { passive: true })
  }

  // The page has the keyboard from the start, so that the space bar and Page Down scroll it.
  if (!root.classList.contains('framed')) addEventListener('load', () => { if (document.activeElement === document.body) page.focus({ preventScroll: true }) })

  // Where the address leads, once the rest of the page's scripts are there to hear of it.
  if (tabs.length && !root.classList.contains('only')) addEventListener('DOMContentLoaded', () => { if (!lead('instant')) follow() })
  // A browser puts what the address names at the very top, under the edge of the card. Once it has: the line again, where it
  // can be read, unless you are already on your way.
  if (tabs.length && line()) {
    let off = false
    for (const how of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(how, () => { off = true }, { passive: true, once: true })
    addEventListener('load', () => requestAnimationFrame(() => { if (!off && line()) goToLine(line(), 'instant') }))
  }
})()
