// Runs before the page is drawn, so that it comes up as it was left: the theme, and light or dark. They are kept in this
// tab of the browser only, until it is closed, and sent nowhere.

(function () {
  'use strict'

  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const themes = ['nook', 'paper', 'moss', 'dusk', 'harbour', 'clay', 'graphite', 'spaces']

  let was = null
  try { was = JSON.parse(sessionStorage.getItem('nook')) } catch { /* not allowed to keep anything: it starts anew */ }
  was = was || {}
  const kept = {
    theme: themes.includes(was.theme) ? was.theme : 'nook',
    look: was.look === 'light' || was.look === 'dark' ? was.look : 'automatic'
  }

  const look = {
    theme: kept.theme,
    look: kept.look,

    /// Light or dark, as it is now.
    get side() { return this.look === 'automatic' ? (system.matches ? 'dark' : 'light') : this.look },

    /// The theme that was chosen, whatever is being shown.
    get own() { return kept.theme },

    /// What is only shown is not kept.
    change(what, keep = true) {
      Object.assign(this, what)
      wear()
      if (!keep) return
      Object.assign(kept, what)
      try { sessionStorage.setItem('nook', JSON.stringify(kept)) } catch { /* as above */ }
    }
  }

  function wear() {
    root.dataset.theme = look.theme
    root.dataset.look = look.side
    document.dispatchEvent(new Event('nook-look'))
  }

  wear()
  system.addEventListener('change', wear)
  window.nookLook = look
})()
