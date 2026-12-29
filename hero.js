(function () {
  'use strict'

  const win = document.querySelector('.nk.hero-win')
  const motion = window.nookMotion
  if (!win || !motion || !window.nookSwipe || !win.querySelector('.nk-col')) return
  const { sprung, springly, calmSpring, listSpring, opened } = motion
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const asked = new URLSearchParams(location.search).get('os')
  const mac = asked ? asked === 'mac' : /Mac|iPhone|iPad/.test(navigator.platform)
  const macKeys = document.documentElement.dataset.os === 'mac'
  const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const ico = (id, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true"><use href="#' + id + '"/></svg>'
  const favIco = id => ico(id, id.startsWith('f-') ? 'fav' : '')
  const plain = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

  const WIKI = { host: 'en.wikipedia.org', fav: 'f-wiki', kind: 'wiki' }
  const VOY = { host: 'en.wikivoyage.org', fav: 'f-voy', kind: 'voy' }
  const P = {
    osm: { host: 'openstreetmap.org', fav: 'f-osm', kind: 'map', title: 'OpenStreetMap', card: 'openstreetmap.org' },
    voy: { host: 'en.wikivoyage.org', fav: 'f-voy', kind: 'voyhome', title: 'Wikivoyage – The free worldwide travel guide' },
    wiki: { host: 'en.wikipedia.org', fav: 'f-wiki', kind: 'wikihome', title: 'Wikipedia, the free encyclopedia' },
    lisbon: { ...VOY, title: 'Lisbon – Travel guide at Wikivoyage', name: 'Lisbon', tone: 'sun', crumb: 'Europe › Iberia › Portugal › Lisbon Region',
      lead: 'Lisbon (Lisboa) is Portugal’s capital, a city of seven hills on the wide mouth of the Tagus, where small yellow trams climb streets of tiled houses up to the castle.',
      parts: [['Understand', 'Much of the old city was rebuilt after the earthquake of 1755. The Baixa is laid out on a grid; Alfama, older, is a tangle of steps and alleys.'], ['Get around', 'Trams, the metro and the ferries across the river take the same card. Wear shoes with grip: the pavements are polished stone.']] },
    sintra: { ...VOY, title: 'Sintra – Travel guide at Wikivoyage', name: 'Sintra', tone: 'green', crumb: 'Europe › Iberia › Portugal › Lisbon Region',
      lead: 'Sintra is a town in the wooded hills west of Lisbon, known for its palaces and gardens in the mist.',
      parts: [['Get in', 'Trains leave Lisbon’s Rossio station about every twenty minutes, and the ride takes forty.'], ['See', 'The Pena Palace, the Moorish Castle on the ridge, and the gardens of the Quinta da Regaleira, with a well of spiral stairs.']] },
    porto: { ...VOY, title: 'Porto – Travel guide at Wikivoyage', name: 'Porto', tone: 'dusk', crumb: 'Europe › Iberia › Portugal › Northern Portugal',
      lead: 'Porto is Portugal’s second city, on the steep north bank of the Douro, known for the wine aged in the lodges across the river.',
      parts: [['Get in', 'Trains from Lisbon take about three hours.'], ['See', 'The Ribeira by the water, and the iron bridge of Dom Luís I, walked over at the top.']] },
    trams: { ...WIKI, title: 'Trams in Lisbon - Wikipedia', name: 'Trams in Lisbon', tone: 'sun',
      lead: 'Trams in Lisbon have run since 1873, first drawn by horses and electric since 1901. Of the many lines there once were, a few remain, among them line 28, which climbs through Graça and Alfama.',
      box: [['Locale', 'Lisbon, Portugal'], ['Opened', '1873'], ['Gauge', '900 mm']],
      parts: [['Cars', 'The small yellow cars on the hill lines are rebuilt from ones of the 1930s, short enough for the tight bends.']] },
    lighthouse: { ...WIKI, title: 'Lighthouse - Wikipedia', name: 'Lighthouse', tone: 'sea',
      lead: 'A lighthouse is a tower that sends out light from lamps and lenses to guide ships at sea, marking dangerous coasts and the way into harbours.',
      box: [['Use', 'Aid to navigation'], ['Light', 'Lamp and lens']],
      parts: [['History', 'The Pharos of Alexandria, built in the third century BC, was counted among the Seven Wonders of the Ancient World.']] },
    belem: { ...WIKI, title: 'Belém Tower - Wikipedia', name: 'Belém Tower', tone: 'stone',
      lead: 'Belém Tower is a fortification of the early sixteenth century on the Tagus in Lisbon, built in the Manueline style, and long a gateway to the city from the sea.',
      box: [['Built', '1514–1519'], ['Style', 'Manueline'], ['Place', 'Belém, Lisbon']],
      parts: [['Today', 'It is part of a World Heritage Site with the Jerónimos Monastery nearby.']] },
    nata: { ...WIKI, title: 'Pastel de nata - Wikipedia', name: 'Pastel de nata', tone: 'sun',
      lead: 'Pastel de nata is a Portuguese custard tart in crisp pastry, often dusted with cinnamon. It is said to have been first made by monks at the Jerónimos Monastery in Belém.',
      box: [['Type', 'Custard tart'], ['Origin', 'Portugal'], ['Made of', 'Egg yolk, cream, pastry']], parts: [] },
    bacalhau: { ...WIKI, title: 'Bacalhau - Wikipedia', name: 'Bacalhau', tone: 'stone',
      lead: 'Bacalhau is dried and salted cod. It is soaked before cooking, and Portuguese cooks are said to know a way of making it for every day of the year.',
      box: [['Type', 'Salted fish'], ['Origin', 'Portugal']], parts: [] },
    ginja: { ...WIKI, title: 'Ginjinha - Wikipedia', name: 'Ginjinha', tone: 'dusk',
      lead: 'Ginjinha is a liqueur of sour cherries steeped in spirit with sugar, served in a small glass, sometimes with a cherry in it, from tiny bars around Rossio.',
      box: [['Type', 'Liqueur'], ['Origin', 'Lisbon']], parts: [] },
    archive: { host: 'archive.org', fav: 'f-arch', kind: 'archive', title: 'Internet Archive: Digital Library of Free & Borrowable Texts, Movies, Music' },
    wmail: { host: 'mail.example', fav: 'f-mail', kind: 'mail', from: 1, title: 'Inbox (2) – Mail' },
    wcal: { host: 'calendar.example', fav: 'f-cal', kind: 'cal', title: 'Calendar – This week' },
    wnotes: { host: 'notes.example', fav: 'f-notes', kind: 'doc', title: 'Notes', crumb: 'Notes', name: 'Notes', list: ['Book the room for Thursday', 'Ask Theo for the Q4 numbers', 'Send the invoices by Friday'] },
    q4: { host: 'docs.example', fav: 'f-doc', kind: 'doc', title: 'Q4 plan', crumb: 'Docs / Planning', name: 'Q4 plan', text: ['Three things for the quarter: ship the new onboarding, halve the support queue, and hire two engineers.', 'Each has one owner and a date. We look at them together every second Monday.'] },
    inv: { host: 'sheets.example', fav: 'f-sheet', kind: 'sheet', title: 'Invoices 2026', crumb: 'Sheets / Finance', name: 'Invoices 2026', rows: [['2289', 'Harbour Co.', '€1,200'], ['2290', 'Gull & Sons', '€860'], ['2291', 'Northwind', '€2,400'], ['2292', 'Tern Studio', '€540']], sum: ['', 'Total', '€5,000'] },
    standup: { host: 'notes.example', fav: 'f-notes', kind: 'doc', title: 'Standup notes', crumb: 'Notes / Team', name: 'Standup notes', list: ['Theo: numbers for Q4 are in', 'Jo: two candidates for Friday', 'Ada: review at 14:00'] },
    review: { host: 'chat.example', fav: 'f-chat', kind: 'chat', title: 'Design review', chat: [['Jo', 'teal', 'The new column looks calm. Ship it?'], ['Theo', 'blue', 'One thing: the close button should only show on hover.'], ['Ada', 'rose', 'Agreed. Review at 14:00.']] },
    hiring: { host: 'docs.example', fav: 'f-doc', kind: 'doc', title: 'Hiring', crumb: 'Docs / Team', name: 'Hiring', text: ['Two engineers this quarter. Interviews on Friday afternoons.'] },
    retro: { host: 'docs.example', fav: 'f-doc', kind: 'doc', title: 'Retro, last sprint', crumb: 'Docs / Team', name: 'Retro, last sprint', list: ['Went well: fewer meetings', 'To change: smaller pull requests'] },
    hmail: { host: 'mail.example', fav: 'f-mail', kind: 'mail', from: 2, title: 'Inbox (2) – Mail' },
    weather: { host: 'weather.example', fav: 'f-weather', kind: 'weather', title: 'Harbour Weather' },
    shop: { host: 'notes.example', fav: 'f-notes', kind: 'doc', title: 'Shopping list', crumb: 'Notes / Home', name: 'Shopping list', list: ['Flour, strong white', 'Lemons', 'Coffee', 'Bin bags'] },
    bread: { host: 'recipes.example', fav: 'f-bread', kind: 'doc', title: 'Sourdough, step by step', crumb: 'Recipes / Bread', name: 'Sourdough, step by step', steps: ['Feed the starter the night before.', 'Mix flour, water and starter; rest an hour.', 'Fold four times, half an hour apart.', 'Shape, then leave overnight in the fridge.', 'Bake at 250 °C in a lidded pot.'] },
    soup: { host: 'recipes.example', fav: 'f-bread', kind: 'doc', title: 'Lentil soup', crumb: 'Recipes / Soups', name: 'Lentil soup', steps: ['Soften an onion, a carrot and garlic.', 'Add red lentils, stock and cumin.', 'Simmer twenty minutes, then a squeeze of lemon.'] },
    rent: { host: 'sheets.example', fav: 'f-sheet', kind: 'sheet', title: 'Rent for January', crumb: 'Sheets / Home', name: 'Rent for January', rows: [['1 Jan', 'Rent', '€950'], ['1 Jan', 'Service charge', '€40'], ['3 Jan', 'Water', '€22']], sum: ['', 'To pay', '€1,012'] },
    bike: { host: 'bikes.example', fav: 'f-bike', kind: 'doc', title: 'Bike repair', crumb: 'Bike shop / Booking', name: 'Your bike is ready', text: ['The back wheel is trued and the brakes have new pads. Collect it any day before six.'] },
    plants: { host: 'notes.example', fav: 'f-notes', kind: 'doc', title: 'Watering the plants', crumb: 'Notes / Home', name: 'Watering the plants', list: ['Fern: twice a week', 'Fig: when the soil is dry', 'Basil: every morning'] }
  }

  const SP = [
    { name: 'Work', hue: 'rose', glyph: 'n-work', pins: ['wmail', 'wcal', 'wnotes'], items: [{ g: 'Q4', hue: 'amber', open: true, tabs: ['q4', 'inv'] }, 'standup', 'review'], recent: ['hiring', 'retro'] },
    { name: 'Home', hue: 'blue', glyph: 'n-home', pins: ['hmail', 'weather', 'shop'], items: [{ g: 'Kitchen', hue: 'green', open: true, tabs: ['bread', 'soup'] }, 'rent', 'bike'], recent: ['plants'] },
    { name: 'Travel', hue: 'teal', glyph: 'n-plane', pins: ['osm', 'voy', 'wiki'], items: [{ g: 'Lisbon', hue: 'rose', open: true, tabs: ['lisbon', 'sintra', 'trams'] }, { g: 'Things to eat', hue: 'blue', open: false, tabs: ['nata', 'bacalhau', 'ginja'] }, 'lighthouse'], recent: ['belem', 'porto', 'archive'] }
  ]
  const HUES = ['teal', 'rose', 'blue']

  const tabs = new Map()
  let made = 0
  const state = SP.map(() => ({ cur: { k: 'new' }, hist: [{ k: 'new' }], at: 0 }))
  const views = []
  let si = 2, s = 2, cancel = () => {}

  function rowHtml(id) {
    const t = tabs.get(id), p = P[t.page]
    return '<div class="nk-row nk-t" role="treeitem" tabindex="-1" aria-selected="false" data-t="' + id + '" aria-label="' + esc(p.title) + '">' + favIco(p.fav) + '<span>' + esc(p.title) + '</span><i class="hr-x" aria-hidden="true" title="Close tab"></i></div>'
  }
  function newTab(space, page, group) {
    const id = 't' + (++made)
    tabs.set(id, { id, page, space, group })
    return id
  }
  function groupHtml(gi, item, space) {
    const ids = item.tabs.map(page => newTab(space, page, gi))
    return '<div class="nk-g ' + item.hue + '" data-g="' + gi + '"><div class="nk-row nk-gh" role="treeitem" tabindex="-1" aria-expanded="' + item.open + '" aria-label="' + esc(item.g) + ', group">' + ico('n-right') + '<span>' + esc(item.g) + '</span><em>' + ids.length + '</em></div><div class="hr-gb" role="group"' + (item.open ? '' : ' hidden') + '>' + ids.map(rowHtml).join('') + '</div></div>'
  }
  function panelHtml(sp, i) {
    let gi = 0
    const list = sp.items.map(item => typeof item === 'string' ? rowHtml(newTab(i, item, null)) : groupHtml(i + '-' + gi++, item, i)).join('')
    const n = [...tabs.values()].filter(t => t.space === i).length
    return '<div class="sp-panel ' + sp.hue + '" data-i="' + i + '"><div class="nk-top"><div class="nk-space"><span class="nk-sp">' + ico(sp.glyph) + '</span><b>' + sp.name + '</b><small>' + n + '</small></div>' +
      '<div class="nk-pins">' + sp.pins.map(key => '<span role="button" tabindex="0" data-pin="' + key + '" aria-label="' + esc(P[key].title) + '">' + ico(P[key].fav, 'fav') + '</span>').join('') + '</div>' +
      '<div class="nk-row nk-new on" role="button" tabindex="0" aria-label="New tab" aria-keyshortcuts="' + (mac ? 'Meta+T' : 'Control+T') + '">' + ico('n-plus') + '<span>New tab</span><span class="nk-k">' + (macKeys ? '⌘T' : 'Ctrl+T') + '</span>' + ico('n-filter') + '</div></div>' +
      '<div class="nk-list" role="tree" aria-label="Tabs in ' + sp.name + '">' + list + '</div></div>'
  }
  function ntHtml(sp, i) {
    return '<div class="nk-nt hr-pg"><p class="nt-in">' + ico(sp.glyph) + 'New tab in ' + sp.name + '</p>' +
      '<div class="nt-field hr-field">' + ico('n-search') + '<i></i><input type="text" role="combobox" aria-label="Search or enter address" aria-autocomplete="list" aria-expanded="false" aria-controls="hr-sug-' + i + '" autocomplete="off" spellcheck="false" placeholder="Search or enter address"><ul class="hr-sug" id="hr-sug-' + i + '" role="listbox" aria-label="Suggestions" hidden></ul></div>' +
      '<p class="nt-h">Pinned in ' + sp.name + '</p><div class="nt-cards">' + sp.pins.map(key => '<button type="button" class="nt-card" data-pin="' + key + '">' + ico(P[key].fav, 'fav') + '<b>' + esc(P[key].card || P[key].title) + '</b><span>' + P[key].host + '</span></button>').join('') + '</div>' +
      '<p class="nt-h nt-h2"><span>Pick up where you left off</span><span class="nk-k">' + (macKeys ? '⇧⌘T' : 'Ctrl+Shift+T') + '</span></p><ul class="nt-recent">' +
      sp.recent.map(key => '<li><button type="button" data-open="' + key + '">' + ico(P[key].fav, 'fav') + '<b>' + esc(P[key].title) + '</b><span>' + P[key].host + '</span><time>Just now</time></button></li>').join('') + '</ul>' +
      '<p class="nt-note">From your own pinned tabs and history. Nothing here is fetched.</p></div>'
  }

  const para = text => '<p>' + esc(text) + '</p>'
  const parts = p => (p.parts || []).map(([h, text]) => '<h2>' + h + '</h2>' + para(text)).join('')
  const BUILD = {
    wiki: p => '<div class="wp hw"><div class="wp-bar"><span class="logo">' + ico('f-wiki', 'fav') + 'Wikipedia</span><span class="hr-find">' + ico('n-search') + 'Search Wikipedia</span></div><div class="hr-body"><h1>' + esc(p.name) + '</h1><p class="dim hw-from">From Wikipedia, the free encyclopedia</p>' +
      (p.box ? '<aside class="hw-box"><span class="hr-pic t-' + p.tone + '"></span><b>' + esc(p.name) + '</b><dl>' + p.box.map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl></aside>' : '') + para(p.lead) + parts(p) + '</div></div>',
    voy: p => '<div class="wp hv"><div class="wp-bar"><span class="logo">' + ico('f-voy', 'fav') + 'Wikivoyage</span><nav><b>Article</b><span>Talk</span></nav><span class="hr-find">' + ico('n-search') + 'Search</span></div><div class="hv-ban t-' + p.tone + '"><b>' + esc(p.name) + '</b></div><div class="hr-body"><p class="dim hv-crumb">' + esc(p.crumb) + '</p><p class="hv-lead">' + esc(p.lead) + '</p>' + parts(p) + '</div></div>',
    map: () => '<div class="wp sv-map hm"><div class="wp-bar"><span class="logo">' + ico('f-osm', 'fav') + 'OpenStreetMap</span><nav><span>Edit</span><span>History</span><span>Export</span></nav></div><span class="sv-land"></span><span class="sv-river"></span><span class="hm-road one"></span><span class="hm-road two"></span><span class="sv-pin one"></span><span class="sv-pin two"></span><span class="hm-l a">Alfama</span><span class="hm-l b">Baixa</span><span class="hm-l c">Belém</span><span class="hm-l d">Tejo</span><div class="hm-side"><span class="hm-q">' + ico('n-search') + 'Lisbon</span><b>Lisbon</b><span class="dim">City, Lisbon, Portugal</span></div><span class="hm-zoom"><i>+</i><i>−</i></span></div>',
    wikihome: () => '<div class="wp hw"><div class="wp-bar"><span class="logo">' + ico('f-wiki', 'fav') + 'Wikipedia</span><span class="hr-find">' + ico('n-search') + 'Search Wikipedia</span></div><div class="hr-body"><h1 class="hw-welcome">Welcome to Wikipedia,</h1><p class="dim">the free encyclopedia that anyone can edit.</p><div class="hr-two"><section><h2>From today’s featured article</h2>' + para(P.lighthouse.lead) + '</section><section><h2>Did you know</h2>' + para('… that Lisbon’s tram line 28 climbs some of the steepest streets of any tram line in Europe?') + '</section></div></div></div>',
    voyhome: () => '<div class="wp hv"><div class="wp-bar"><span class="logo">' + ico('f-voy', 'fav') + 'Wikivoyage</span><nav><b>Main page</b><span>Travel news</span></nav></div><div class="hv-ban t-sea"><b>Where to next?</b></div><div class="hr-body"><p class="hv-lead">The free worldwide travel guide that anyone can edit.</p><div class="hv-dest">' + ['lisbon', 'porto', 'sintra'].map(key => '<span class="t-' + P[key].tone + '"><b>' + P[key].name + '</b></span>').join('') + '</div></div></div>',
    archive: () => '<div class="wp ha"><div class="wp-bar ha-bar"><span class="logo">' + ico('f-arch', 'fav') + 'Internet Archive</span><nav><span>Texts</span><span>Video</span><span>Audio</span><span>Software</span></nav></div><div class="hr-body"><h1>A library of the internet</h1><p class="dim">Free books, films, music and old websites, kept by a non-profit.</p><span class="ha-q">' + ico('n-search') + 'Search the archive</span><div class="ha-kinds">' + ['Books', 'Video', 'Audio', 'Software', 'Images'].map(k => '<span><i></i>' + k + '</span>').join('') + '</div></div></div>',
    doc: p => '<div class="wp nt hd"><p class="nt-crumb">' + esc(p.crumb) + '</p><h4>' + esc(p.name) + '</h4>' + (p.text || []).map(para).join('') + (p.list ? '<ul>' + p.list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + (p.steps ? '<ol>' + p.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' : '') + '</div>',
    sheet: p => '<div class="wp nt hd"><p class="nt-crumb">' + esc(p.crumb) + '</p><h4>' + esc(p.name) + '</h4><table>' + p.rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '<tr class="sum">' + p.sum.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr></table></div>',
    chat: p => '<div class="wp hc"><div class="wp-bar"><span class="logo">' + ico('f-chat', 'fav') + '# design-review</span></div><div class="hr-body">' + p.chat.map(([who, hue, text]) => '<p class="hc-m"><i class="' + hue + '">' + who[0] + '</i><b>' + who + '</b><span>' + esc(text) + '</span></p>').join('') + '</div></div>',
    cal: () => '<div class="wp hk"><div class="wp-bar"><span class="logo">' + ico('f-cal', 'fav') + 'Calendar</span><nav><b>Week</b><span>Month</span></nav></div><div class="hk-week">' + [['Mon', [['Standup', 'blue']]], ['Tue', [['Q4 planning', 'amber']]], ['Wed', [['Standup', 'blue'], ['Design review', 'teal']]], ['Thu', [['Interviews', 'rose']]], ['Fri', [['Standup', 'blue']]]].map(([d, evs]) => '<div><b>' + d + '</b>' + evs.map(([e, h]) => '<span class="' + h + '">' + e + '</span>').join('') + '</div>').join('') + '</div></div>',
    results: p => '<div class="wp hs"><div class="hs-top"><span class="hs-q">' + ico('n-search') + esc(p.query) + '</span></div><div class="hr-body">' + (p.hits.length ? p.hits.map(key => '<button type="button" class="hs-hit" data-open="' + key + '"><span class="dim">' + P[key].host + '</span><b>' + esc(P[key].title) + '</b><span class="hs-sn">' + esc(P[key].lead || P[key].crumb || P[key].host) + '</span></button>').join('') : '<p class="hs-none">Nothing in this window matches “' + esc(p.query) + '”.</p>') + '<p class="hs-note dim">Searched only the pages drawn in this window. Nothing was sent anywhere.</p></div></div>',
    site: p => '<div class="wp hz"><div class="hr-body"><b>' + esc(p.host) + '</b><p class="dim">This window is a drawing of Nook, so it opens only its own pages. Nothing was fetched, and nothing was sent.</p></div></div>'
  }
  function pageNode(key) {
    const p = P[key]
    if (p.kind === 'mail' || p.kind === 'weather') {
      const from = p.kind === 'mail' ? document.getElementById('mails').content.querySelector('[data-i="' + p.from + '"]') : document.querySelector('.wp.wx[data-page="weather"]')
      if (from) {
        const copy = from.cloneNode(true)
        copy.removeAttribute('style')
        copy.removeAttribute('data-page')
        copy.removeAttribute('data-i')
        copy.classList.remove('pg')
        for (const one of [copy, ...copy.querySelectorAll('[id]')]) one.removeAttribute('id')
        copy.classList.add('hr-pg')
        return copy
      }
    }
    const box = document.createElement('div')
    box.innerHTML = (BUILD[p.kind] || BUILD.site)(p)
    const node = box.firstElementChild
    node.classList.add('hr-pg')
    return node
  }

  const col = win.querySelector('.nk-col'), page = win.querySelector('.nk-page')
  const line = win.querySelector('.nk-line')

  function build() {
    col.innerHTML = '<div class="sp-view"><div class="sp-track">' + SP.map(panelHtml).join('') + '</div></div>' +
      '<div class="nk-foot"><span class="nk-dots live" role="group" aria-label="Spaces">' + SP.map((sp, i) => '<button type="button" class="sp-dot ' + sp.hue + '" data-i="' + i + '" aria-label="' + sp.name + '" aria-pressed="' + (i === si) + '"><span class="sp-tip" aria-hidden="true">' + sp.name + '</span></button>').join('') + '</span><span class="nk-plus" aria-hidden="true">' + ico('n-plus') + '</span>' + ico('n-history') + ico('n-download') + ico('n-sliders') + '</div>'
    line.removeAttribute('aria-hidden')
    line.innerHTML = '<button type="button" class="hr-go" data-go="back" aria-label="Back" aria-disabled="true">' + ico('n-back') + '</button><button type="button" class="hr-go" data-go="fwd" aria-label="Forward" aria-disabled="true">' + ico('n-fwd') + '</button><button type="button" class="hr-go" data-go="reload" aria-label="Reload">' + ico('n-again') + '</button>' +
      '<span class="nk-pill hr-pill hr-off">' + ico('n-lock') + '<span></span>' + ico('n-star', 'nk-star') + '</span><span class="hr-hint">Everything here works. Try a tab.</span>'
    page.setAttribute('role', 'region')
    SP.forEach((sp, i) => {
      const panel = col.querySelector('.sp-panel[data-i="' + i + '"]')
      const box = document.createElement('div')
      box.innerHTML = ntHtml(sp, i)
      views[i] = { panel, list: panel.querySelector('.nk-list'), count: panel.querySelector('.nk-space small'), add: panel.querySelector('.nk-new'), nt: box.firstElementChild }
      for (const t of tabs.values()) if (t.space === i) t.el = panel.querySelector('[data-t="' + t.id + '"]')
    })
  }

  const track = () => col.querySelector('.sp-track')
  const bar = () => col.querySelector('.nk-dots')
  const pill = () => line.querySelector('.hr-pill')
  const rows = list => [...list.querySelectorAll('.nk-gh, .nk-t')].filter(el => !el.closest('[hidden]') && !el.classList.contains('gone'))
  const alive = e => e.k !== 'tab' || tabs.has(e.id)
  const same = (a, b) => a && b && a.k === b.k && a.id === b.id
  const elOf = e => e.k === 'new' ? views[si].add : e.k === 'pin' ? views[si].panel.querySelector('[data-pin="' + e.id + '"]') : tabs.has(e.id) ? tabs.get(e.id).el : null
  const keyOf = e => e.k === 'tab' ? tabs.get(e.id).page : e.id

  function rove(list, el) {
    for (const one of list.querySelectorAll('[role="treeitem"]')) one.tabIndex = one === el ? 0 : -1
  }
  function hint() {
    const one = line.querySelector('.hr-hint')
    if (one) one.classList.add('hr-gone')
  }

  function show(e, how) {
    const v = views[si]
    let node
    if (e.k === 'new') {
      node = v.nt
      const input = node.querySelector('input')
      input.value = ''
      closeSug(node)
    } else node = pageNode(keyOf(e))
    page.replaceChildren(node)
    const p = e.k === 'new' ? null : P[keyOf(e)]
    page.setAttribute('aria-label', p ? p.title : 'New tab in ' + SP[si].name)
    const pl = pill()
    pl.classList.toggle('hr-off', !p)
    pl.querySelector('span').textContent = p ? p.host : ''
    if (!still.matches && how !== 'quiet') node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
  }

  function unfold(g, open, quick) {
    const head = g.querySelector('.nk-gh'), body = g.querySelector('.hr-gb')
    if ((head.getAttribute('aria-expanded') === 'true') === open) return
    head.setAttribute('aria-expanded', String(open))
    for (const a of body.getAnimations()) a.cancel()
    if (open) body.hidden = false
    const h = body.scrollHeight
    if (still.matches || quick) { body.hidden = !open; return }
    const run = body.animate(open ? [{ height: '0px', opacity: 0, marginTop: '-2px' }, { height: h + 'px', opacity: 1, marginTop: '0px' }] : [{ height: h + 'px', opacity: 1, marginTop: '0px' }, { height: '0px', opacity: 0, marginTop: '-2px' }], { ...springly(calmSpring), fill: 'none' })
    body.classList.add('hr-moving')
    run.finished.then(() => { body.classList.remove('hr-moving'); if (!open) body.hidden = true }, () => body.classList.remove('hr-moving'))
  }

  function select(e, { push = true, glide = true, how } = {}) {
    hint()
    const st = state[si], v = views[si]
    const before = elOf(st.cur)
    if (e.k === 'tab') {
      const g = tabs.get(e.id).el.closest('.nk-g')
      if (g) unfold(g, true, true)
    }
    for (const one of v.panel.querySelectorAll('.cur, .on')) one.classList.remove('cur', 'on')
    for (const one of v.panel.querySelectorAll('[aria-selected="true"]')) one.setAttribute('aria-selected', 'false')
    for (const one of v.panel.querySelectorAll('.nk-pins [aria-current]')) one.removeAttribute('aria-current')
    const el = elOf(e)
    if (e.k === 'new') el.classList.add('on')
    else el.classList.add('cur')
    if (e.k === 'tab') { el.setAttribute('aria-selected', 'true'); rove(v.list, el) }
    if (e.k === 'pin') el.setAttribute('aria-current', 'page')
    if (glide && before && before !== el && before.classList.contains('nk-row') && el.classList.contains('nk-row') && before.offsetParent && el.offsetParent) opened(v.panel, el, before.getBoundingClientRect(), false)
    if (push && !same(st.cur, e)) {
      st.hist = st.hist.slice(0, st.at + 1)
      st.hist.push(e)
      st.at = st.hist.length - 1
    }
    st.cur = e
    show(e, how)
    nav()
  }

  function nav() {
    const st = state[si]
    const can = d => { for (let j = st.at + d; j >= 0 && j < st.hist.length; j += d) if (alive(st.hist[j])) return true; return false }
    line.querySelector('[data-go="back"]').setAttribute('aria-disabled', String(!can(-1)))
    line.querySelector('[data-go="fwd"]').setAttribute('aria-disabled', String(!can(1)))
  }
  function walk(d) {
    const st = state[si]
    for (let j = st.at + d; j >= 0 && j < st.hist.length; j += d) {
      if (!alive(st.hist[j])) continue
      st.at = j
      select(st.hist[j], { push: false })
      return
    }
  }
  function reload() {
    hint()
    const node = page.firstElementChild
    if (!node || still.matches) return
    node.animate([{ opacity: 1 }, { opacity: 0, offset: .3 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration: 620, easing: 'ease-out' })
    const go = line.querySelector('[data-go="reload"] svg')
    go.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 620, easing: 'cubic-bezier(.3, 0, .2, 1)' })
  }

  function count(i) {
    views[i].count.textContent = [...tabs.values()].filter(t => t.space === i).length
    for (const g of views[i].list.querySelectorAll('.nk-g')) g.querySelector('.nk-gh em').textContent = g.querySelectorAll('.nk-t:not(.gone)').length
  }

  function openPage(key) {
    const v = views[si]
    const from = (elOf(state[si].cur) || v.add)
    const fromBox = from.classList.contains('nk-row') && from.offsetParent ? from.getBoundingClientRect() : v.add.getBoundingClientRect()
    const id = newTab(si, key, null)
    const box = document.createElement('div')
    box.innerHTML = rowHtml(id)
    const row = box.firstElementChild
    v.list.append(row)
    tabs.get(id).el = row
    count(si)
    select({ k: 'tab', id }, { glide: false })
    opened(v.panel, row, fromBox, true)
    if (row.offsetTop + row.offsetHeight > v.list.scrollTop + v.list.clientHeight) v.list.scrollTop = v.list.scrollHeight
    return row
  }

  function close(id) {
    hint()
    const t = tabs.get(id)
    if (!t) return
    const row = t.el, v = views[si], st = state[si]
    const order = rows(v.list).filter(el => el.classList.contains('nk-t'))
    const i = order.indexOf(row)
    const next = order[i + 1] || order[i - 1]
    const wasFocused = v.list.contains(document.activeElement)
    const current = st.cur.k === 'tab' && st.cur.id === id
    if (current) {
      if (next) select({ k: 'tab', id: next.dataset.t }, { glide: false })
      else select({ k: 'new' }, { glide: false })
    }
    tabs.delete(id)
    row.classList.add('gone')
    row.classList.remove('cur')
    row.setAttribute('aria-hidden', 'true')
    const g = row.closest('.nk-g')
    const last = g && !g.querySelector('.nk-t:not(.gone)')
    const what = last ? g : row
    const h = what.offsetHeight
    count(si)
    const done = () => what.remove()
    if (still.matches) done()
    else what.animate([{ height: h + 'px', opacity: 1, marginBottom: '0px' }, { height: '0px', opacity: 0, marginBottom: last ? '-6px' : '-2px' }], { ...springly(calmSpring), easing: 'cubic-bezier(.3, .7, .2, 1)', duration: 300 }).finished.then(done, done)
    nav()
    if (wasFocused) {
      const to = st.cur.k === 'tab' ? tabs.get(st.cur.id).el : (next || v.add)
      if (to) { if (to.matches('[role="treeitem"]')) rove(v.list, to); to.focus({ preventScroll: true }) }
    }
  }

  const tint = window.nookTint(win, SP.map(sp => ({ rose: '--t-rose', blue: '--t-blue', teal: '--t-teal' })[sp.hue]))
  function paint(value) {
    s = value
    track().style.setProperty('--s', value.toFixed(4))
  }
  function goSpace(i) {
    hint()
    cancel()
    tint.clear()
    if (still.matches && Math.abs(s - i) > .001) col.querySelector('.sp-view').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })
    cancel = sprung(s, i, calmSpring, paint)
    if (i === si) return
    si = i
    bar().style.setProperty('--di', i)
    for (const one of HUES) win.classList.toggle(one, one === SP[i].hue)
    win.dataset.space = i
    win.setAttribute('aria-label', 'Nook’s window, to try: the ' + SP[i].name + ' space with its tabs down the left.')
    for (const dot of bar().querySelectorAll('.sp-dot')) dot.setAttribute('aria-pressed', String(+dot.dataset.i === i))
    views.forEach((v, j) => { v.panel.inert = j !== i })
    show(state[i].cur)
    nav()
  }
  window.nookSwipe(col, {
    count: SP.length,
    get: () => s,
    at: () => si,
    drag: v => { cancel(); tint.mix(v); paint(v) },
    settle: goSpace,
    take: hint
  })

  const sug = { list: [], at: 0 }
  function closeSug(nt) {
    const list = nt.querySelector('.hr-sug'), input = nt.querySelector('input')
    list.hidden = true
    list.replaceChildren()
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    sug.list = []
  }
  function suggest(nt) {
    const input = nt.querySelector('input'), list = nt.querySelector('.hr-sug')
    const q = input.value.trim()
    nt.querySelector('.hr-field').classList.toggle('typed', !!input.value)
    if (!q) return closeSug(nt)
    const words = plain(q).split(/\s+/)
    const fits = key => { const hay = plain(P[key].title + ' ' + P[key].host + ' ' + (P[key].name || '')); return words.every(w => hay.includes(w)) }
    const out = [], seen = new Set()
    for (const t of tabs.values()) if (t.space === si && fits(t.page) && !seen.has(t.page)) { seen.add(t.page); out.push({ k: 'tab', id: t.id, key: t.page, say: 'Switch to tab' }) }
    for (const key of SP[si].pins) if (fits(key) && !seen.has(key)) { seen.add(key); out.push({ k: 'pin', id: key, key, say: 'Pinned' }) }
    for (const key of [...SP[si].recent, ...Object.keys(P)]) if (!P[key].query && P[key].kind !== 'site' && fits(key) && !seen.has(key)) { seen.add(key); out.push({ k: 'open', key, say: SP[si].recent.includes(key) ? 'Recently closed' : 'Open' }) }
    const top = out.slice(0, 5)
    const site = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(q)
    top.push({ k: site ? 'site' : 'search', q })
    sug.list = top
    sug.at = 0
    list.innerHTML = top.map((o, j) => o.key
      ? '<li role="option" id="hr-o-' + si + '-' + j + '" data-j="' + j + '">' + favIco(P[o.key].fav) + '<b>' + esc(P[o.key].title) + '</b><span>' + o.say + '</span></li>'
      : '<li role="option" id="hr-o-' + si + '-' + j + '" data-j="' + j + '">' + ico(site ? 'n-lock' : 'n-search') + '<b>' + esc(q) + '</b><span>' + (site ? 'Go to address' : 'Search') + '</span></li>').join('')
    list.hidden = false
    input.setAttribute('aria-expanded', 'true')
    mark(nt)
  }
  function mark(nt) {
    const input = nt.querySelector('input')
    nt.querySelectorAll('.hr-sug li').forEach((li, j) => li.setAttribute('aria-selected', String(j === sug.at)))
    input.setAttribute('aria-activedescendant', 'hr-o-' + si + '-' + sug.at)
  }
  function pick(o) {
    if (!o) return
    if (o.k === 'tab') select({ k: 'tab', id: o.id })
    else if (o.k === 'pin') select({ k: 'pin', id: o.id })
    else if (o.k === 'open') openPage(o.key)
    else {
      const key = 'q' + (++made)
      if (o.k === 'site') {
        const host = o.q.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase()
        P[key] = { kind: 'site', host, fav: 'n-nook', title: host }
      } else {
        const words = plain(o.q).split(/\s+/)
        const hits = Object.keys(P).filter(k => !P[k].query && P[k].kind !== 'site' && words.some(w => w.length > 1 && plain(P[k].title + ' ' + (P[k].lead || '')).includes(w))).slice(0, 5)
        P[key] = { kind: 'results', host: 'search.example', fav: 'n-search', title: o.q + ' – Search', query: o.q, hits }
      }
      openPage(key)
    }
  }

  function treeKeys(event, list) {
    const all = rows(list), at = all.indexOf(document.activeElement)
    if (at < 0) return
    const el = all[at]
    const head = el.classList.contains('nk-gh')
    let to = null
    switch (event.key) {
      case 'ArrowDown': to = all[at + 1]; break
      case 'ArrowUp': to = all[at - 1] || views[si].add; break
      case 'Home': to = all[0]; break
      case 'End': to = all[all.length - 1]; break
      case 'ArrowRight': if (head) unfold(el.closest('.nk-g'), true); break
      case 'ArrowLeft': if (head) unfold(el.closest('.nk-g'), false); else if (el.closest('.nk-g')) to = el.closest('.nk-g').querySelector('.nk-gh'); break
      case 'Enter': case ' ': el.click(); break
      case 'Delete': case 'Backspace': if (!head) close(el.dataset.t); break
      default: return
    }
    event.preventDefault()
    if (to) { if (to.matches('[role="treeitem"]')) rove(list, to); to.focus() }
  }

  function wire() {
    win.addEventListener('pointerdown', event => {
      if (!event.target.closest('button, input, [tabindex="0"], [role="treeitem"], .nk-rail')) win.focus({ preventScroll: true })
    })
    col.addEventListener('click', event => {
      const x = event.target.closest('.hr-x')
      if (x) { event.stopPropagation(); close(x.closest('.nk-t').dataset.t); return }
      const t = event.target.closest('.nk-t')
      if (t && tabs.has(t.dataset.t)) { select({ k: 'tab', id: t.dataset.t }); return }
      const h = event.target.closest('.nk-gh')
      if (h) { hint(); unfold(h.closest('.nk-g'), h.getAttribute('aria-expanded') !== 'true'); rove(h.closest('.nk-list'), h); return }
      const pin = event.target.closest('[data-pin]')
      if (pin) { select({ k: 'pin', id: pin.dataset.pin }); return }
      if (event.target.closest('.nk-new')) { openNew(); return }
      const dot = event.target.closest('.sp-dot')
      if (dot) goSpace(+dot.dataset.i)
    })
    col.addEventListener('auxclick', event => {
      const t = event.target.closest('.nk-t')
      if (event.button === 1 && t) close(t.dataset.t)
    })
    col.addEventListener('keydown', event => {
      const list = event.target.closest('.nk-list')
      if (list) return treeKeys(event, list)
      if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[role="button"]')) { event.preventDefault(); event.target.click() }
      if (event.key === 'ArrowDown' && event.target.matches('.nk-new')) { event.preventDefault(); const first = rows(views[si].list)[0]; if (first) { rove(views[si].list, first); first.focus() } }
    })
    line.addEventListener('click', event => {
      const go = event.target.closest('.hr-go')
      if (!go || go.getAttribute('aria-disabled') === 'true') return
      if (go.dataset.go === 'back') walk(-1)
      else if (go.dataset.go === 'fwd') walk(1)
      else reload()
    })
    page.addEventListener('click', event => {
      const card = event.target.closest('[data-pin]')
      if (card) { select({ k: 'pin', id: card.dataset.pin }); return }
      const open = event.target.closest('[data-open]')
      if (open) { openPage(open.dataset.open); return }
      const li = event.target.closest('.hr-sug li')
      if (li) pick(sug.list[+li.dataset.j])
    })
    page.addEventListener('mousedown', event => { if (event.target.closest('.hr-sug')) event.preventDefault() })
    page.addEventListener('input', event => { if (event.target.matches('.hr-field input')) { hint(); suggest(views[si].nt) } })
    page.addEventListener('focusout', event => {
      if (event.target.matches('.hr-field input')) setTimeout(() => { if (!views[si].nt.contains(document.activeElement)) closeSug(views[si].nt) }, 0)
    })
    page.addEventListener('keydown', event => {
      if (!event.target.matches('.hr-field input')) return
      const nt = views[si].nt
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!sug.list.length) return
        event.preventDefault()
        sug.at = (sug.at + (event.key === 'ArrowDown' ? 1 : -1) + sug.list.length) % sug.list.length
        mark(nt)
      } else if (event.key === 'Enter') {
        event.preventDefault()
        if (sug.list.length) pick(sug.list[sug.at])
      } else if (event.key === 'Escape') {
        if (sug.list.length) { event.preventDefault(); event.stopPropagation(); closeSug(nt) }
      }
    })
    win.addEventListener('keydown', event => {
      if (event.key.toLowerCase() !== 't' || event.altKey || event.shiftKey || !(mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) return
      event.preventDefault()
      openNew()
    })
  }
  function openNew() {
    select({ k: 'new' })
    const input = views[si].nt.querySelector('input')
    input.focus({ preventScroll: true })
  }

  function start() {
    build()
    paint(si)
    bar().style.setProperty('--di', si)
    win.dataset.space = si
    views.forEach((v, j) => { v.panel.inert = j !== si })
    const first = rows(views[si].list)[0]
    if (first) rove(views[si].list, first)
    show({ k: 'new' }, 'quiet')
    wire()
    nav()
  }

  const sheet = document.createElement('link')
  sheet.rel = 'stylesheet'
  sheet.href = 'hero.css'
  sheet.addEventListener('load', start, { once: true })
  document.head.append(sheet)
})()
