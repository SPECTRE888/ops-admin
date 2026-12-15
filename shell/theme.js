// Même thème que Bar Ops Event / Venue : Sombre, Auto (clair en journée) ou Clair
function applyTheme(t) {
  try { localStorage.setItem('bcp_theme', t) } catch (_) {}
  let r = t
  if (t === 'auto') { const n = new Date(), h = n.getHours(), m = n.getMonth(), dst = m > 2 && m < 10; r = h >= (dst ? 7 : 8) && h < (dst ? 20 : 18) ? 'light' : 'dark' }
  document.documentElement.setAttribute('data-theme', r)
  document.querySelectorAll('#themeSw button').forEach(b => b.classList.toggle('on', b.dataset.t === t))
  window.dispatchEvent(new CustomEvent('hq-theme', { detail: t })) // shell.js le transmet aux onglets Event et Venue
}
let saved = 'auto'
try { saved = localStorage.getItem('bcp_theme') || 'auto' } catch (_) {}
applyTheme(saved)
function bindTheme() {
  applyTheme(saved)
  document.querySelectorAll('#themeSw button').forEach(b => b.onclick = () => { saved = b.dataset.t; applyTheme(saved) })
}
document.addEventListener('DOMContentLoaded', bindTheme)
setInterval(() => applyTheme(saved), 600000)
