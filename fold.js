(function () {
  'use strict'

  const asked = new URLSearchParams(location.search).get('os')
  const mac = asked ? asked === 'mac' : /Mac|iPhone|iPad/.test(navigator.platform)
  const wins = [...document.querySelectorAll('.nk[data-fold]')]
  const NS = 'http://www.w3.org/2000/svg'

  function icon(id) {
    const svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use')
    svg.setAttribute('aria-hidden', 'true')
    use.setAttribute('href', '#' + id)
    svg.append(use)
    return svg
  }
  function tile(names, art, source) {
    const one = document.createElement(source ? 'button' : 'span')
    one.className = ['tile', ...names].join(' ')
    if (source) {
      one.type = 'button'
      one.setAttribute('aria-label', source.getAttribute('aria-label') || source.textContent.trim())
      one.addEventListener('click', () => source.click())
    }
    if (art) one.append(art.cloneNode(true))
    return one
  }
  const hues = ['teal', 'rose', 'blue', 'amber', 'slate']
  const hueOf = el => hues.find(name => el.classList.contains(name)) || 'teal'

  function draw(win, rail) {
    const col = win.querySelector('.nk-col')
    const scope = col.querySelector('.sp-panel[data-i="' + (win.dataset.space || 0) + '"]') || col
    const live = win.dataset.rail === 'live'
    const from = el => live && el ? el : null
    const parts = [...rail.querySelectorAll('.tile, .vd > *')]
    const had = parts.indexOf(document.activeElement)
    const tiles = []
    for (const pin of scope.querySelectorAll('.nk-pins svg')) tiles.push(tile(pin.parentElement.classList.contains('cur') ? ['cur'] : [], pin, from(pin.parentElement)))
    const list = scope.querySelector('.nk-list')
    if (list) {
      for (const row of list.querySelectorAll('.nk-g, .nk-t')) {
        if (row.classList.contains('nk-g')) {
          const fav = row.querySelector('.nk-t svg') || row.querySelector('.nk-gh svg')
          tiles.push(tile(['grp', hueOf(row)], fav, from(row.querySelector('.nk-t') || row.querySelector('.nk-gh'))))
          continue
        }
        if (row.closest('.nk-g') || +(row.style.opacity || 1) < .5 || row.classList.contains('gone')) continue
        const fav = row.querySelector('svg')
        tiles.push(tile(['cur', 'zz'].filter(name => row.classList.contains(name)), fav, from(row)))
      }
    }
    tiles.push(tile(['plus'], icon('n-plus'), from(scope.querySelector('.nk-new'))))
    const dots = document.createElement('span')
    dots.className = 'vd'
    for (const dot of win.querySelectorAll('.nk-foot .nk-dots > *')) {
      const i = document.createElement(live ? 'button' : 'i')
      const on = dot.classList.contains('on') || dot.getAttribute('aria-pressed') === 'true'
      i.className = [hueOf(dot), on ? 'on' : ''].join(' ').trim()
      if (live) {
        i.type = 'button'
        i.setAttribute('aria-label', dot.getAttribute('aria-label'))
        i.setAttribute('aria-pressed', String(on))
        i.addEventListener('click', () => dot.click())
      }
      dots.append(i)
    }
    const top = document.createElement('span')
    top.className = 'rt'
    top.append(...tiles)
    rail.replaceChildren(top, dots, tile(['gear'], icon('n-sliders')))
    if (had >= 0) { const again = rail.querySelectorAll('.tile, .vd > *')[had]; if (again) again.focus() }
  }

  function railFor(win) {
    if (win.querySelector('.nk-rail') || !win.querySelector('.nk-col')) return
    const rail = document.createElement('div')
    rail.className = 'nk-rail'
    if (win.dataset.rail === 'live') rail.setAttribute('aria-label', 'Tabs')
    else rail.setAttribute('aria-hidden', 'true')
    win.querySelector('.nk-col').after(rail)
    let soon = 0
    const later = () => {
      if (soon || win.dataset.fold !== 'shut') return
      soon = requestAnimationFrame(() => { soon = 0; draw(win, rail) })
    }
    const watch = new MutationObserver(later)
    watch.observe(win.querySelector('.nk-col'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'aria-pressed'] })
    watch.observe(win, { attributes: true, attributeFilter: ['data-fold', 'data-space'] })
    draw(win, rail)
  }

  function set(win, shut) {
    const button = win.querySelector('.nk-fold')
    win.dataset.fold = shut ? 'shut' : 'open'
    button.setAttribute('aria-expanded', String(!shut))
    button.setAttribute('aria-label', shut ? 'Show tabs' : 'Hide tabs')
    button.title = (shut ? 'Show tabs' : 'Hide tabs') + (mac ? '  ⌘S' : '  Ctrl+S')
  }

  for (const win of wins) {
    const button = win.querySelector('.nk-fold')
    railFor(win)
    if (win.getAttribute('aria-hidden') === 'true') {
      win.removeAttribute('aria-hidden')
      for (const part of win.children) if (part !== button) part.setAttribute('aria-hidden', 'true')
    }
    if (win.getAttribute('role') === 'img') {
      win.setAttribute('role', 'group')
      for (const part of win.children) if (part !== button) part.setAttribute('aria-hidden', 'true')
    }
    set(win, win.dataset.fold === 'shut')
    button.addEventListener('click', () => set(win, win.dataset.fold !== 'shut'))
  }

  document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() !== 's' || event.altKey || event.shiftKey || !(mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) return
    const win = document.activeElement && document.activeElement.closest('.nk[data-fold]')
    if (!win) return
    event.preventDefault()
    set(win, win.dataset.fold !== 'shut')
  })
})()
