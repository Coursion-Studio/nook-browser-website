(function () {
  'use strict'
  const asked = new URLSearchParams(location.search).get('os')
  const mac = asked ? asked === 'mac' : /Mac|iPhone|iPad/.test(navigator.platform)
  const root = document.documentElement
  if (root.dataset.chrome === 'native' && mac) root.dataset.os = 'mac'
  if (root.dataset.os !== 'mac') return
  const swap = () => { for (const one of document.querySelectorAll('.nk-k[data-mac]')) one.textContent = one.dataset.mac }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', swap)
  else swap()
})()
