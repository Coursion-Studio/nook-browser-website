// How the column folds, the themes, and the waitlist form. Without this file the form still works: it is sent the
// ordinary way, and Formspree shows a page of its own after it.

(function () {
  'use strict'

  const $ = id => document.getElementById(id)

  // ---- The column folded to its icons, and back ----

  const look = window.nookLook
  const fold = $('fold')

  if (fold && look) {
    const say = () => { fold.querySelector('.label').textContent = look.folded ? 'Open the column' : 'Fold the column' }
    fold.hidden = false
    say()
    fold.addEventListener('click', () => look.change({ folded: !look.folded }))
    document.addEventListener('nook-look', say)
  }

  // ---- The themes ----

  const still = matchMedia('(prefers-reduced-motion: reduce)')

  // The colour round the page, and the windows drawn in the list of themes, follow the theme and the side.
  function dress() {
    const chosen = look.look === 'automatic' ? '' : look.look
    const put = (one, address) => {
      const name = one.localName === 'source' ? 'srcset' : 'src'
      if (one.getAttribute(name) !== address) one.setAttribute(name, address)
    }
    for (const one of document.querySelectorAll('[data-icon]')) put(one, (chosen || one.dataset.icon) === 'dark' ? 'icon-dark.svg' : 'icon.svg')
    for (const one of document.querySelectorAll('.thc .win')) one.dataset.look = look.side
    round()
    setTimeout(round, 700)   // where the colours change little by little, once they have
  }
  function round() {
    const frame = getComputedStyle(document.documentElement).getPropertyValue('--frame').trim()
    for (const one of document.querySelectorAll('meta[name="theme-color"]')) one.content = frame
  }

  const chooser = $('chooser')
  const sides = [$('looks'), $('side')].filter(Boolean)

  if (look) {
    dress()
    document.addEventListener('nook-look', dress)
  }

  function wear(what) {
    // Some themes set their headings wider: where you are on the page stays where it is.
    const page = $('page')
    const change = () => page && page.keep ? page.keep(() => look.change(what)) : look.change(what)
    if (document.startViewTransition && !still.matches) document.startViewTransition(change)
    else change()
  }

  if (look && sides.length) {
    let marked = null
    const mark = () => {
      if (look.look === marked) return
      marked = look.look
      for (const set of sides) for (const input of set.querySelectorAll('input')) input.checked = input.value === marked
    }
    for (const set of sides) {
      for (const input of set.querySelectorAll('input')) input.addEventListener('change', () => wear({ look: input.value }))
      set.hidden = false
    }
    mark()
    document.addEventListener('nook-look', mark)
  }

  if (look && chooser) {
    const line = $('theme-line')

    function name(input) {
      const strong = document.createElement('strong')
      strong.textContent = input.parentElement.querySelector('.choice-name').textContent
      line.replaceChildren(strong, ' ', input.dataset.line)
    }

    for (const input of chooser.querySelectorAll('input')) {
      input.checked = input.value === look.theme
      if (input.checked) name(input)
      input.addEventListener('change', () => { name(input); wear({ theme: input.value }) })
    }
    chooser.hidden = false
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
