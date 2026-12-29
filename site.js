// The themes, where an address of old leads, and the waitlist form. Without this file the form still works: it is sent
// the ordinary way, and Formspree shows a page of its own after it.

(function () {
  'use strict'

  const $ = id => document.getElementById(id)

  const look = window.nookLook

  // ---- The themes ----

  const still = matchMedia('(prefers-reduced-motion: reduce)')

  // The colour the browser takes on round the page, and the themes in the list, follow the theme and the side.
  function dress() {
    const chosen = look.look === 'automatic' ? '' : look.look
    const put = (one, address) => {
      const name = one.localName === 'source' ? 'srcset' : 'src'
      if (one.getAttribute(name) !== address) one.setAttribute(name, address)
    }
    for (const one of document.querySelectorAll('[data-icon]')) put(one, (chosen || one.dataset.icon) === 'dark' ? 'icon-dark.svg' : 'icon.svg')
    for (const one of document.querySelectorAll('.evt [data-theme]')) one.dataset.look = look.side
    round()
    setTimeout(round, 700)   // where the colours change little by little, once they have
  }
  function round() {
    const frame = getComputedStyle(document.documentElement).getPropertyValue($('join') ? '--frame' : '--card').trim()   // what is at its top
    for (const one of document.querySelectorAll('meta[name="theme-color"]')) one.content = frame
  }

  const chooser = $('chooser'), side = $('side')

  if (look) {
    dress()
    document.addEventListener('nook-look', dress)
  }

  function wear(what) {
    // Some themes set their headings wider: the one that was pressed stays where it is.
    const change = () => {
      const top = 'theme' in what ? chooser.getBoundingClientRect().top : 0
      look.change(what)
      if (top) scrollBy({ top: chooser.getBoundingClientRect().top - top, behavior: 'instant' })
    }
    if (document.startViewTransition && !still.matches) document.startViewTransition(change)
    else change()
  }

  if (look && side) {
    for (const input of side.querySelectorAll('input')) {
      input.checked = input.value === look.look
      input.addEventListener('change', () => wear({ look: input.value }))
    }
    side.hidden = false
  }

  if (look && chooser) {
    for (const input of chooser.querySelectorAll('input')) {
      input.checked = input.value === look.theme
      input.addEventListener('change', () => wear({ theme: input.value }))
    }
    chooser.hidden = false
  }

  // ---- On a Mac, the Mac's keys ----

  if (/Mac/.test(navigator.platform) && !navigator.maxTouchPoints) {
    for (const key of document.querySelectorAll('kbd[data-mac]')) key.textContent = key.dataset.mac
  }

  // ---- Where an address leads ----

  const was = { quiet: 'shield', phone: 'iphone', gestures: 'iphone', 'ad-blocker': 'shield', words: 'reader-view', films: 'picture-in-picture', tidy: 'tidy-tabs', beside: 'split-view', asleep: 'sleeping-tabs', extensions: 'chrome-extensions', away: 'everything', find: 'everything', layout: 'everything' }
  const named = () => { const id = decodeURIComponent(location.hash.slice(1)); return $(was[id] || id) }

  // A line in Everything it does: the part as ever, further down only if the line, and the keys or the themes that go with
  // it, would be out of sight. The keyboard is on it, so what it is about is said.
  function goToLine(one, behavior) {
    if (one.getAttribute('aria-expanded') === 'false') one.click()   // the shortcuts are asked for, not only their name
    const top = $('everything').getBoundingClientRect().top
    const more = { keys: $('board'), themes: chooser }[one.id] || one
    const under = Math.min(more.getBoundingClientRect().bottom - top + 24 - innerHeight, one.getBoundingClientRect().top - top - 96)
    scrollTo({ top: scrollY + top + Math.max(0, under), behavior })
    one.focus({ preventScroll: true })
    one.classList.add('here')
    one.addEventListener('blur', () => one.classList.remove('here'), { once: true })
  }

  // The browser goes to what the address names by itself. Not to what has another name now, nor to a line as it should be read.
  function lead(behavior) {
    const one = location.hash && named()
    if (!one) return
    if (one.matches('#cells .evc')) goToLine(one, behavior)
    else if (one.id !== decodeURIComponent(location.hash.slice(1))) one.scrollIntoView({ behavior })
  }
  if ($('everything')) {
    addEventListener('hashchange', () => lead('auto'))
    addEventListener('load', () => requestAnimationFrame(() => {
      lead('instant')
      requestAnimationFrame(() => document.documentElement.classList.add('there'))
    }))
  }

  // ---- The waitlist ----

  const form = $('join')
  if (!form) return

  const email = $('email'), emailWrong = $('email-wrong')
  const where = $('where')
  const notSent = $('not-sent'), spoken = $('spoken')
  const sent = $('sent'), button = form.querySelector('button')
  const boxes = [...where.querySelectorAll('input')]
  const support = 'support@coursion.studio'
  const patience = 20000   // how long an answer is waited for
  let sending = false

  form.noValidate = true   // Nook's own words, beside the thing they are about

  function say(place, words, ...about) {
    const target = place.querySelector('span') || place
    target.textContent = words
    place.hidden = !words
    for (const input of about) {
      if (words) {
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', place.id)
      } else {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
      }
    }
  }

  // Why the address cannot be right, or nothing.
  function emailProblem() {
    const address = email.value.trim()
    if (!address || !email.validity.valid || !/@[^@\s]+\.[^@\s.]{2,}$/.test(address)) return 'Not a full address yet'
    return ''
  }

  function device() {
    const agent = navigator.userAgent
    if (/iPhone|iPod/.test(agent)) return 'iPhone'
    if (/Android|iPad/.test(agent)) return ''
    if (/Macintosh|Mac OS X/.test(agent)) return navigator.maxTouchPoints > 1 ? '' : 'Mac'
    if (/Windows/.test(agent)) return 'Windows'
    return ''
  }

  function preselect() {
    const mine = device()
    for (const box of boxes) box.checked = box.name === mine
  }

  preselect()

  function failed(words, withMail) {
    notSent.textContent = words
    if (withMail) {
      const link = document.createElement('a')
      link.href = 'mailto:' + support
      link.textContent = support
      notSent.append(' If it keeps happening, write to ', link, ' and we’ll add you.')
    }
  }

  function busy(now) {
    sending = now
    form.classList.toggle('sending', now)
    email.readOnly = now
    if (now) {
      button.setAttribute('aria-disabled', 'true')
      button.setAttribute('aria-busy', 'true')
    } else {
      button.removeAttribute('aria-disabled')
      button.removeAttribute('aria-busy')
    }
    spoken.textContent = now ? 'Sending' : ''
  }

  function arrived(address, chosen) {
    $('sent-words').textContent = address
    const forWords = $('sent-for')
    forWords.textContent = chosen.length < 2 ? chosen.join('') : chosen.slice(0, -1).join(', ') + ' and ' + chosen[chosen.length - 1]
    forWords.hidden = !chosen.length
    form.hidden = true
    sent.hidden = false
    $('sent-title').focus()
  }

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (sending) return
    notSent.textContent = ''

    email.value = email.value.trim()
    const wrongEmail = emailProblem()
    say(emailWrong, wrongEmail, email)
    if (wrongEmail) return email.focus()

    if (navigator.onLine === false) {
      failed('You’re offline, so nothing was sent. Your address is still here: try again once you’re connected.')
      return
    }

    const address = email.value, chosen = boxes.filter(box => box.checked).map(box => box.name)
    const stop = new AbortController()
    const timer = setTimeout(() => stop.abort(), patience)
    busy(true)
    try {
      const answer = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        signal: stop.signal
      })
      if (answer.ok) {
        busy(false)
        form.reset()
        preselect()
        return arrived(address, chosen)
      }
      const said = await answer.json().catch(() => null)
      busy(false)
      const errors = said && Array.isArray(said.errors) ? said.errors : []
      if (errors.some(error => error && error.field === 'email')) {
        say(emailWrong, 'The waitlist didn’t take that address. Check it and try again.', email)
        email.focus()
      } else if (answer.status === 429) {
        failed('The waitlist is busy just now, so you’re not on it yet. Wait a minute and try again.', true)
      } else {
        failed('Something went wrong at the waitlist’s end, so you’re not on it yet. Try again in a minute.', true)
      }
    } catch (error) {
      busy(false)
      if (stop.signal.aborted) failed('No answer came, so we can’t tell whether it arrived. Trying again does no harm.', true)
      else if (navigator.onLine === false) failed('You went offline before it was sent. Your address is still here: try again once you’re connected.')
      else failed('We couldn’t reach the waitlist, so you’re not on it yet. Check your connection and try again.', true)
    } finally {
      clearTimeout(timer)
    }
  })

  // What was wrong is taken back as soon as it is put right.
  email.addEventListener('input', () => { if (!emailWrong.hidden && !emailProblem()) say(emailWrong, '', email) })
  addEventListener('online', () => { if (notSent.textContent && !sending) notSent.textContent = 'You’re connected again. Press Join waitlist to send it.' })

  $('another').addEventListener('click', () => {
    sent.hidden = true
    form.hidden = false
    email.focus()
  })

  // "Go to the waitlist", for the keyboard, leads to the field itself, ready to type in.
  for (const link of document.querySelectorAll('[data-join]')) {
    link.addEventListener('click', () => setTimeout(() => (form.hidden ? $('sent-title') : email).focus({ preventScroll: true }), 60))
  }
})()
