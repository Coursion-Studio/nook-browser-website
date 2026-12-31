(function () {
  'use strict'

  const win = document.querySelector('.nk.hero-win')
  const motion = window.nookMotion
  if (!win || !motion || !window.nookSwipe || !window.nookLeaf || !window.nookPages || !win.querySelector('.nk-col')) return
  const { sprung, springly, calmSpring, listSpring, opened } = motion
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const asked = new URLSearchParams(location.search).get('os')
  const mac = asked ? asked === 'mac' : /Mac|iPhone|iPad/.test(navigator.platform)
  const macKeys = document.documentElement.dataset.os === 'mac'
  const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const ico = (id, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true"><use href="#' + id + '"/></svg>'
  const favIco = id => ico(id, id.startsWith('f-') ? 'fav' : '')
  const plain = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

  const WIKI = { host: 'lorebook.example', fav: 'f-wiki', kind: 'wiki' }
  const VOY = { host: 'wayward.example', fav: 'f-voy', kind: 'voy' }
  const P = {
    osm: { host: 'openfold.example', fav: 'f-osm', kind: 'map', title: 'Openfold Maps' },
    voy: { host: 'wayward.example', fav: 'f-voy', kind: 'voyhome', title: 'Wayward Guides – Towns and cities on foot' },
    wiki: { host: 'lorebook.example', fav: 'f-wiki', kind: 'wikihome', title: 'Lorebook, the everyday encyclopedia', about: 'The everyday encyclopedia' },
    lisbon: { ...VOY, title: 'Lisbon – Wayward Guides', name: 'Lisbon', pic: 'lisbon/castle', size: [1100, 495], crumb: 'Europe › Iberia › Portugal › Lisbon Region',
      lead: 'Lisbon (Lisboa) is Portugal’s capital, a city of seven hills on the wide mouth of the Tagus, where small yellow trams climb streets of tiled houses up to the castle.',
      facts: [['Currency', 'Euro (EUR)'], ['Population', '545,000 (2021)'], ['Electricity', '230 V, 50 Hz'], ['Time zone', 'UTC±0'], ['Emergencies', '112']],
      parts: [['Understand', 'Much of the old city was rebuilt after the earthquake of 1755. The Baixa is laid out on a grid; Alfama, older, is a tangle of steps and alleys.'], ['Get around', 'Trams, the metro and the ferries across the river take the same card. Wear shoes with grip: the pavements are polished stone.'], ['See', 'The castle of São Jorge for the view, the cathedral below it, and the tower and monastery out at Belém.'], ['Eat', 'Grilled sardines in June, salted cod all year, and a custard tart with every coffee.']] },
    sintra: { ...VOY, title: 'Sintra – Wayward Guides', name: 'Sintra', pic: 'lisbon/pena', size: [900, 420], crumb: 'Europe › Iberia › Portugal › Lisbon Region',
      lead: 'Sintra is a town in the wooded hills west of Lisbon, known for its palaces and gardens in the mist.',
      facts: [['Currency', 'Euro (EUR)'], ['From Lisbon', '40 min by train'], ['Time zone', 'UTC±0'], ['Emergencies', '112']],
      parts: [['Get in', 'Trains leave Lisbon’s Rossio station about every twenty minutes, and the ride takes forty.'], ['See', 'The Pena Palace, the Moorish Castle on the ridge, and the gardens of the Quinta da Regaleira, with a well of spiral stairs.'], ['Get around', 'The road up to the palaces is steep and narrow. Take the bus from the station, or walk through the woods in an hour.']] },
    porto: { ...VOY, title: 'Porto – Wayward Guides', name: 'Porto', pic: 'lisbon/porto', size: [900, 456], crumb: 'Europe › Iberia › Portugal › Northern Portugal',
      lead: 'Porto is Portugal’s second city, on the steep north bank of the Douro, known for the wine aged in the lodges across the river.',
      facts: [['Currency', 'Euro (EUR)'], ['Population', '232,000 (2021)'], ['Time zone', 'UTC±0'], ['Emergencies', '112']],
      parts: [['Get in', 'Trains from Lisbon take about three hours.'], ['See', 'The Ribeira by the water, and the iron bridge of Dom Luís I, walked over at the top.'], ['Drink', 'The lodges in Vila Nova de Gaia pour port by the glass and show the barrels it ages in.']] },
    trams: { ...WIKI, title: 'Trams in Lisbon – Lorebook', name: 'Trams in Lisbon', pic: 'lisbon/tram', size: [480, 344], shows: 'A tram of the older type in Lisbon',
      lead: 'Trams in Lisbon have run since 1873, first drawn by horses and electric since 1901. Of the many lines there once were, a few remain, among them line 28, which climbs through Graça and Alfama.',
      box: [['Locale', 'Lisbon, Portugal'], ['Opened', '1873'], ['Electrified', '1901'], ['Lines', '6'], ['Gauge', '900 mm']],
      parts: [['History', 'The first line opened on 17 November 1873, with cars drawn by horses. Electric trams replaced them from 1901, and the network grew until the middle of the century, when buses and the metro took over many of its lines.'], ['Cars', 'The small yellow cars on the hill lines are rebuilt from ones of the 1930s, short enough for the tight bends. Longer modern trams run along the river to Belém.']] },
    lighthouse: { ...WIKI, title: 'Lighthouse – Lorebook', name: 'Lighthouse', pic: 'lisbon/lighthouse', size: [440, 297], shows: 'The lighthouse at Cabo da Roca, Portugal',
      lead: 'A lighthouse is a tower that sends out light from lamps and lenses to guide ships at sea, marking dangerous coasts and the way into harbours.',
      box: [['Use', 'Aid to navigation'], ['Light', 'Lamp and lens'], ['Known by', 'Colour and rhythm']],
      parts: [['History', 'The Pharos of Alexandria, built in the third century BC, was counted among the Seven Wonders of the Ancient World. Before towers were built, fires were lit on hilltops.'], ['Light', 'The Fresnel lens, first used in a lighthouse in 1823, gathers the light of a small lamp into a beam that can be seen far beyond the horizon of a boat’s deck. Each lighthouse has a rhythm of flashes of its own.'], ['Today', 'Most lights are now automatic, and few keepers are left.']] },
    belem: { ...WIKI, title: 'Belém Tower – Lorebook', name: 'Belém Tower', pic: 'lisbon/belem', size: [440, 364], shows: 'The tower from the river bank',
      lead: 'Belém Tower is a fortification of the early sixteenth century on the Tagus in Lisbon, built in the Manueline style, and long a gateway to the city from the sea.',
      box: [['Built', '1514–1519'], ['Architect', 'Francisco de Arruda'], ['Style', 'Manueline'], ['Place', 'Belém, Lisbon']],
      parts: [['Architecture', 'The tower stands on a bastion with places for cannon near the water. Ropes, shields and crosses are carved in the pale limestone.'], ['Today', 'It has been part of a World Heritage Site with the Jerónimos Monastery nearby since 1983.']] },
    nata: { ...WIKI, title: 'Pastel de nata – Lorebook', name: 'Pastel de nata', pic: 'lisbon/nata', size: [440, 349], shows: 'A pastel de nata',
      lead: 'Pastel de nata is a Portuguese custard tart in crisp pastry, often dusted with cinnamon. It is said to have been first made by monks at the Jerónimos Monastery in Belém.',
      box: [['Type', 'Custard tart'], ['Origin', 'Portugal'], ['Served', 'Warm or cold'], ['Made of', 'Egg yolk, cream, pastry']],
      parts: [['History', 'Egg whites were used to starch the monks’ clothes, which left many yolks for cakes. After the monasteries were closed in the 1830s the recipe was sold, and a bakery in Belém has made the tarts since 1837.'], ['Making', 'The pastry is pressed into small round tins and filled with custard, then baked very hot, so that the top is marked with dark spots.']] },
    bacalhau: { ...WIKI, title: 'Bacalhau – Lorebook', name: 'Bacalhau', pic: 'lisbon/cod', size: [440, 244], shows: 'Salted cod at a market stall',
      lead: 'Bacalhau is dried and salted cod. It is soaked before cooking, and Portuguese cooks are said to know a way of making it for every day of the year.',
      box: [['Type', 'Salted fish'], ['Origin', 'Portugal'], ['Main fish', 'Atlantic cod']],
      parts: [['Before cooking', 'The fish is left in cold water for a day or more, and the water is changed several times to take out the salt.'], ['Dishes', 'Bacalhau à Brás has thin fried potatoes and scrambled egg; bacalhau com natas is baked with cream. On Christmas Eve it is boiled with potatoes and cabbage.']] },
    ginja: { ...WIKI, title: 'Ginjinha – Lorebook', name: 'Ginjinha', pic: 'lisbon/ginjinha', size: [440, 318], shows: 'A stall in a square in Lisbon',
      lead: 'Ginjinha is a liqueur of sour cherries steeped in spirit with sugar, served in a small glass, sometimes with a cherry in it, from tiny bars around Rossio.',
      box: [['Type', 'Liqueur'], ['Origin', 'Portugal'], ['Fruit', 'Ginja, a sour cherry']],
      parts: [['Serving', 'It is asked for com elas, with cherries, or sem elas, without. In Óbidos it comes in a small cup of chocolate.'], ['Making', 'The cherries steep in aguardente with sugar and often cinnamon, for months or longer.']] },
    archive: { host: 'stacks.example', fav: 'f-arch', kind: 'archive', title: 'Reading Stacks – Old books, maps and films to borrow' },
    wmail: { host: 'mail.example', fav: 'f-mail', kind: 'mail', from: 1, title: 'Inbox (2) – Mail' },
    wcal: { host: 'calendar.example', fav: 'f-cal', kind: 'cal', title: 'Calendar – This week' },
    wnotes: { host: 'notes.example', fav: 'f-notes', kind: 'note', title: 'Notes', name: 'This week', folder: 'Work', date: 'Monday 14 December, 08:50', list: ['Book the room for Thursday', 'Ask Theo for the Q4 numbers', 'Send the invoices by Friday'], did: 1, more: [['For the review', ['Phones, the small ones too', 'Print of the door sign']], ['Ask', 'Does the archive need its own page, or a line under Contact?']], others: [['This week', 'Monday', 'Book the room for Thursday'], ['Standup notes', 'Monday', 'Theo: numbers for Q4 are in'], ['Door sign, wording', 'Friday', 'Open from ten in winter'], ['Questions for interviews', 'Thursday', 'What did you leave out, and why?'], ['Books to order', '2 Dec', 'Two on type, one on maps'], ['Wi-Fi in the small room', '26 Nov', 'Ask the front desk']] },
    q4: { host: 'docs.example', fav: 'f-doc', kind: 'doc', title: 'Q4 plan', name: 'Q4 plan', saved: 'Saved, edited today at 09:41', text: ['Three things for the quarter: ship the new onboarding, halve the support queue, and hire two engineers. Each has one owner and a date. We look at them together every second Monday.'], table: [['What', 'Who', 'By', 'Where it is'], ['New onboarding', 'Theo', '11 Dec', 'In review'], ['Support queue, 40 to 20', 'Ada', '18 Dec', '26 open'], ['Two engineers', 'Jo', '22 Dec', 'One signed']], parts: [['Onboarding', ['Three steps instead of seven', 'The import can be left for later']], ['Support', ['Answers for the ten questions asked most', 'One person a day, by turns']], ['Not this quarter', ['The new price page', 'Windows on ARM']]], note: ['Theo', 'Numbers are in the invoice sheet, second tab.', 'Today, 09:20'] },
    inv: { host: 'sheets.example', fav: 'f-sheet', kind: 'sheet', title: 'Invoices 2026', name: 'Invoices 2026', saved: 'Saved, edited today at 08:55', at: 'E11', fx: '=SUM(E2:E10)', num: 4, sheets: ['Invoices', 'Q4', 'Clients'], rows: [['No.', 'Client', 'Sent', 'Due', 'Amount', 'State'], ['2284', 'Lowtide', '2 Nov', '2 Dec', '€980.00', 'Paid'], ['2285', 'Pier Nine', '5 Nov', '5 Dec', '€1,450.00', 'Paid'], ['2286', 'Oak & Ember', '9 Nov', '9 Dec', '€620.00', 'Paid'], ['2287', 'Marlow Print', '16 Nov', '16 Dec', '€310.00', 'Late'], ['2288', 'Field Notes Café', '20 Nov', '20 Dec', '€275.00', 'Paid'], ['2289', 'Harbour Co.', '24 Nov', '24 Dec', '€1,200.00', 'Paid'], ['2290', 'Gull & Sons', '30 Nov', '30 Dec', '€860.00', 'Due'], ['2291', 'Northwind', '3 Dec', '2 Jan', '€2,400.00', 'Paid'], ['2292', 'Tern Studio', '7 Dec', '6 Jan', '€540.00', 'Due'], { sum: ['', 'Total', '', '', '€8,635.00', ''] }] },
    standup: { host: 'notes.example', fav: 'f-notes', kind: 'note', title: 'Standup notes', name: 'Standup notes', folder: 'Team', date: 'Monday 14 December, 09:12', list: ['Theo: numbers for Q4 are in', 'Jo: two candidates for Friday', 'Ada: review at 14:00'], did: 1, more: [['In the way', 'Waiting for the key to the archive. Jo asks the front desk again after lunch.'], ['Tomorrow', ['Final wording for the winter hours', 'Bring the phones to the review']]], others: [['Standup notes', 'Monday', 'Theo: numbers for Q4 are in'], ['Friday’s standup', 'Friday', 'Booking page on small phones'], ['Wednesday’s standup', 'Wednesday', 'Lena is back on Thursday'], ['Holidays', '7 Dec', 'Closed from the 24th to the 3rd'], ['Rooms and keys', '1 Dec', 'Small room: ask at the desk'], ['Who does what', '16 Nov', 'Support by turns, one a day']] },
    review: { host: 'chat.example', fav: 'f-chat', kind: 'chat', title: 'Design review', chat: [['Lena', 'green', '09:48', 'New photographs for the booking page are in the folder, second set.'], ['Jo', 'teal', '10:02', 'The new column looks calm. Ship it?'], ['Theo', 'blue', '10:05', 'One thing: the close button should only show on hover.', 'column, version 4'], ['Jo', 'teal', '10:06', 'It does in version 5. I’ll put it on the small phone too.'], ['Ada', 'rose', '10:11', 'Agreed. Review at 14:00, small room. Bring both phones.']] },
    hiring: { host: 'docs.example', shot: 'hiring', fav: 'f-doc', kind: 'doc', title: 'Hiring', name: 'Hiring', saved: 'Saved, edited on Friday', text: ['Two engineers this quarter. Interviews on Friday afternoons, two people in each, and an answer to everyone within a week.'], table: [['Who', 'Role', 'Stage', 'Next'], ['R. Alves', 'Mac engineer', 'Signed', 'Starts 4 Jan'], ['M. Lindqvist', 'Web engineer', 'Second talk', 'Fri 18 Dec'], ['S. Okafor', 'Web engineer', 'Second talk', 'Fri 18 Dec']], parts: [['What we ask', ['Show us something you made and would change', 'An hour on a real bug, together']], ['What we do not do', ['Puzzles', 'Homework over a weekend']]], note: ['Jo', 'Both can come on Friday, 14:00 and 15:30.', 'Mon, 16:04'] },
    retro: { host: 'docs.example', fav: 'f-doc', kind: 'doc', title: 'Retro, last sprint', name: 'Retro, last sprint', saved: 'Saved, edited on Friday', text: ['Forty minutes, five people. What we keep and what we change, with a name against each change.'], parts: [['Went well', ['Fewer meetings: two mornings with none', 'The booking page was tried on six phones']], ['To change', ['Smaller pull requests, under 300 lines (Theo)', 'Say sooner when something is stuck (everyone)', 'Release notes written with the change (Ada)']], ['Left from last time', ['A second key to the archive (Jo)']]], note: ['Lena', 'Can we try the shorter reviews for one more sprint?', 'Fri, 11:32'] },
    hmail: { host: 'mail.example', fav: 'f-mail', kind: 'mail', from: 2, title: 'Inbox (2) – Mail' },
    weather: { host: 'weather.example', fav: 'f-weather', kind: 'card', from: 'weather', title: 'Harbour Weather' },
    shop: { host: 'notes.example', fav: 'f-notes', kind: 'note', title: 'Shopping list', name: 'Shopping list', folder: 'Home', date: 'Saturday 12 December, 10:20', list: ['Coffee', 'Flour, strong white', 'Lemons', 'Red lentils', 'Bin bags'], did: 1, more: [['Bakery', ['Rye for the starter', 'Baking paper']], ['Not again', 'The other coffee. It was sour.']], others: [['Shopping list', 'Saturday', 'Coffee, flour, lemons'], ['Watering the plants', 'Friday', 'Fern: twice a week'], ['Presents', '6 Dec', 'Mum: the book on lighthouses'], ['Measurements, hall', '29 Nov', 'Shelf 112 by 30'], ['Lisbon in January', '22 Nov', 'Ferry, tram 28, Belém'], ['Boiler', '3 Nov', 'Pressure at 1.5']] },
    bread: { host: 'recipes.example', fav: 'f-bread', kind: 'card', from: 'bread', title: 'Sourdough, step by step' },
    soup: { host: 'recipes.example', fav: 'f-bread', kind: 'soup', title: 'Lentil soup', name: 'Lentil soup', steps: ['Soften an onion, a carrot and garlic in oil, ten minutes on a low heat.', 'Add the cumin and stir until you smell it.', 'Add red lentils and a litre of stock. Simmer twenty minutes.', 'Blend half of it, then a squeeze of lemon and salt.'] },
    rent: { host: 'sheets.example', fav: 'f-sheet', kind: 'sheet', title: 'Rent for January', name: 'Rent for January', saved: 'Saved, edited on Sunday', at: 'C8', fx: '=SUM(C2:C7)', num: 2, sheets: ['January', 'December', 'Year'], rows: [['Date', 'What', 'Amount', 'Paid from', 'State'], ['1 Jan', 'Rent', '€950.00', 'Joint', 'Due'], ['1 Jan', 'Service charge', '€40.00', 'Joint', 'Due'], ['3 Jan', 'Water', '€22.00', 'Joint', 'Due'], ['5 Jan', 'Electricity', '€64.20', 'Ada', 'Due'], ['9 Jan', 'Internet', '€32.00', 'Ada', 'Paid'], ['15 Jan', 'Contents insurance', '€11.80', 'Joint', 'Paid'], { sum: ['', 'To pay', '€1,120.00', '', ''] }] },
    bike: { host: 'bikes.example', fav: 'f-bike', kind: 'job', title: 'Bike repair' },
    hotel: { host: 'harbour-hotel.example', fav: 'f-hotel', kind: 'card', from: 'hotel', shot: 'hotel', title: 'Rooms from 8 January – Harbour Hotel' },
    ferries: { host: 'ferries.example', fav: 'f-ferry', kind: 'card', from: 'ferry', title: 'Terreiro do Paço to Barreiro – Tejo Ferries' },
    flights: { host: 'flights.example', fav: 'f-fly', kind: 'card', from: 'flights', title: 'London to Lisbon – Skylark' },
    line28: { host: 'rail.example', fav: 'f-tram', kind: 'card', from: 'tram', title: 'Tram 28E – Lisboa Rail' },
    flat: { host: 'bikes.example', fav: 'f-bike', kind: 'card', from: 'bike', shot: 'flat', title: 'Fix a flat in five steps – The Bike Bench' },
    plants: { host: 'notes.example', fav: 'f-notes', kind: 'note', title: 'Watering the plants', name: 'Watering the plants', folder: 'Home', date: 'Friday 11 December, 18:05', list: ['Fern: twice a week', 'Fig: when the soil is dry', 'Basil: every morning'], did: 0, more: [['While we are away', 'Mira has the key. Fern in the bath with two fingers of water, blinds half down.'], ['In spring', ['Bigger pot for the fig', 'Feed from March']]], others: [['Watering the plants', 'Friday', 'Fern: twice a week'], ['Shopping list', 'Saturday', 'Coffee, flour, lemons'], ['Presents', '6 Dec', 'Mum: the book on lighthouses'], ['Measurements, hall', '29 Nov', 'Shelf 112 by 30'], ['Lisbon in January', '22 Nov', 'Ferry, tram 28, Belém']] }
  }

  // The sites' own names, as the app says them on a new tab
  const SITES = { 'openfold.example': 'Openfold Maps', 'wayward.example': 'Wayward Guides', 'lorebook.example': 'Lorebook', 'stacks.example': 'Reading Stacks', 'mail.example': 'Mail', 'calendar.example': 'Calendar', 'notes.example': 'Notes', 'docs.example': 'Docs', 'sheets.example': 'Sheets', 'chat.example': 'Chat', 'weather.example': 'Harbour Weather', 'recipes.example': 'Crust & Crumb', 'bikes.example': 'The Bike Bench', 'harbour-hotel.example': 'Harbour Hotel', 'ferries.example': 'Tejo Ferries', 'flights.example': 'Skylark', 'rail.example': 'Lisboa Rail' }
  const about = p => p.about || p.title.split(' – ').filter(part => part !== SITES[p.host]).join(' – ')

  const SP = [
    { name: 'Work', hue: 'rose', glyph: 'n-work', pins: ['wmail', 'wcal', 'wnotes'], items: [{ g: 'Q4', hue: 'amber', open: true, tabs: ['q4', 'inv'] }, 'standup', 'review'], closed: [['hiring', '1 hr ago'], ['archive', '3 hr ago']], often: ['inv', 'review', 'wiki', 'osm', 'weather'] },
    { name: 'Home', hue: 'blue', glyph: 'n-home', pins: ['hmail', 'weather', 'shop'], items: [{ g: 'Kitchen', hue: 'green', open: true, tabs: ['bread', 'soup'] }, 'rent', 'bike'], closed: [['flat', '20 min ago'], ['ferries', 'Yesterday']], often: ['bread', 'rent', 'wiki', 'archive', 'osm'] },
    { name: 'Travel', hue: 'teal', glyph: 'n-plane', pins: ['osm', 'voy', 'wiki'], items: [{ g: 'Lisbon', hue: 'rose', open: true, tabs: ['lisbon', 'sintra', 'trams'] }, { g: 'Things to eat', hue: 'blue', open: false, tabs: ['nata', 'bacalhau', 'ginja'] }, 'lighthouse'], closed: [['hotel', '1 hr ago'], ['archive', '2 hr ago'], ['ferries', '2 hr ago']], often: ['flights', 'line28', 'weather', 'bread'] }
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
  // The page a new tab opens on, as in the app (StartView.swift): the space, the field, the page closed last, the pins, and Lately
  const gone = SP.map(sp => sp.closed.slice())
  function ntHtml(sp, i) {
    return '<div class="nk-nt"><div class="nt-sky" aria-hidden="true">' + ico(sp.glyph) + '</div><div class="nt-col"><p class="nt-name"><span>' + ico(sp.glyph) + '</span><b>' + sp.name + '</b></p>' +
      '<div class="nt-field hr-field">' + ico('n-search') + '<i></i><input type="text" role="combobox" aria-label="Search or enter address" aria-autocomplete="list" aria-expanded="false" aria-controls="hr-sug-' + i + '" autocomplete="off" spellcheck="false" placeholder="Search or enter address"></div>' +
      '<ul class="hr-sug" id="hr-sug-' + i + '" role="listbox" aria-label="Suggestions" hidden></ul><div class="nt-items"></div></div></div>'
  }
  function cellHtml(key, under, how) {
    const p = P[key]
    return '<li><button type="button" class="nt-cell" ' + how + '="' + key + '" title="' + esc(p.title) + '">' + ico(p.fav, 'fav') + '<span><b>' + esc(SITES[p.host]) + '</b><small>' + esc(under) + '</small></span></button></li>'
  }
  function itemsHtml(i) {
    const sp = SP[i], [last, ...rest] = gone[i], p = last && P[last[0]]
    const seen = new Set(sp.pins.map(key => P[key].host).concat(p ? p.host : []))
    const lately = [...rest.map(([key, when]) => [key, when, 'data-back']), ...sp.often.map(key => [key, P[key].host, 'data-open'])]
      .filter(([key]) => !seen.has(P[key].host) && seen.add(P[key].host)).slice(0, 6)
    return (p ? '<button type="button" class="nt-again" data-back="' + last[0] + '" title="' + esc(p.title) + '" aria-label="Reopen ' + esc(about(p) || SITES[p.host]) + '">' +
      '<span class="nt-pic">' + (p.shot ? '<img src="pictures/start/' + p.shot + '.webp" width="464" height="290" alt="">' : ico(p.fav, 'fav')) + '</span>' +
      '<span class="nt-say"><small>Pick up again</small><b>' + esc(about(p) || SITES[p.host]) + '</b><small class="nt-when">' + esc(about(p) ? SITES[p.host] : p.host) + ' · ' + last[1] + '</small>' +
      '<span class="nt-go">Reopen <kbd>' + (macKeys ? '⇧⌘T' : 'Ctrl+Shift+T') + '</kbd></span></span></button>' : '') +
      '<p class="nt-h">Pinned</p><ul class="nt-grid nt-pinned">' + sp.pins.map(key => cellHtml(key, about(P[key]) || P[key].host, 'data-pin')).join('') + '</ul>' +
      '<p class="nt-h">Lately</p><ul class="nt-grid">' + lately.map(cell => cellHtml(...cell)).join('') + '</ul>'
  }

  const BUILD = {
    results: p => '<div class="wp hs"><div class="hs-top"><span class="hs-q">' + ico('n-search') + esc(p.query) + '</span></div><div class="hr-body">' + (p.hits.length ? p.hits.map(key => '<button type="button" class="hs-hit" data-open="' + key + '"><span class="dim">' + P[key].host + '</span><b>' + esc(P[key].title) + '</b><span class="hs-sn">' + esc(P[key].lead || P[key].crumb || P[key].host) + '</span></button>').join('') : '<p class="hs-none">Nothing in this window matches “' + esc(p.query) + '”.</p>') + '<p class="hs-note dim">Searched only the pages drawn in this window. Nothing was sent anywhere.</p></div></div>',
    site: p => '<div class="wp hz"><div class="hr-body"><b>' + esc(p.host) + '</b><p class="dim">This window is a drawing of Nook, so it opens only its own pages. Nothing was fetched, and nothing was sent.</p></div></div>'
  }
  const leaf = window.nookLeaf
  function pageNode(key) {
    const p = P[key]
    if (p.kind === 'mail') {
      const copy = document.getElementById('mails').content.querySelector('[data-i="' + p.from + '"]').cloneNode(true)
      copy.removeAttribute('data-i')
      copy.classList.add('hr-pg')
      return copy
    }
    const box = document.createElement('div')
    if (window.nookPages[p.kind] || p.kind === 'card') {
      if (p.kind === 'card') box.append(leaf.cardOf(p.from))
      else box.innerHTML = window.nookPages[p.kind](p)
      box.className = 'leaf'
      box.firstElementChild.hidden = false
      box.firstElementChild.removeAttribute('data-k')
      return box
    }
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
      node.querySelector('.nt-items').innerHTML = itemsHtml(si)
      closeSug(node)
    } else node = pageNode(keyOf(e))
    page.replaceChildren(node)
    leaf.fit(page)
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

  function reopen(key) {
    gone[si] = gone[si].filter(one => one[0] !== key)
    openPage(key)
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
    if (SITES[P[t.page].host]) {
      gone[si] = [[t.page, 'Just now'], ...gone[si].filter(one => one[0] !== t.page)]
      if (st.cur.k === 'new') v.nt.querySelector('.nt-items').innerHTML = itemsHtml(si)
    }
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
    nt.classList.remove('finding')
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
    for (const key of [...gone[si].map(one => one[0]), ...Object.keys(P)]) if (!P[key].query && P[key].kind !== 'site' && fits(key) && !seen.has(key)) { seen.add(key); out.push({ k: 'open', key, say: gone[si].some(one => one[0] === key) ? 'Recently closed' : 'Open' }) }
    const top = out.slice(0, 5)
    const site = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(q)
    top.push({ k: site ? 'site' : 'search', q })
    sug.list = top
    sug.at = 0
    list.innerHTML = top.map((o, j) => o.key
      ? '<li role="option" id="hr-o-' + si + '-' + j + '" data-j="' + j + '">' + favIco(P[o.key].fav) + '<b>' + esc(P[o.key].title) + '</b><span>' + o.say + '</span></li>'
      : '<li role="option" id="hr-o-' + si + '-' + j + '" data-j="' + j + '">' + ico(site ? 'n-lock' : 'n-search') + '<b>' + esc(q) + '</b><span>' + (site ? 'Go to address' : 'Search') + '</span></li>').join('')
    list.hidden = false
    nt.classList.add('finding')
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
    else if (o.k === 'open') reopen(o.key)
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
      const back = event.target.closest('[data-back]')
      if (back) { reopen(back.dataset.back); return }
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
      if (event.key.toLowerCase() !== 't' || event.altKey || !(mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)) return
      if (event.shiftKey && !gone[si].length) return
      event.preventDefault()
      if (event.shiftKey) { hint(); reopen(gone[si][0][0]) } else openNew()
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
    leaf.widths.observe(page)
  }

  const sheet = document.createElement('link')
  sheet.rel = 'stylesheet'
  sheet.href = 'hero.css'
  sheet.addEventListener('load', start, { once: true })
  document.head.append(sheet)
})()
