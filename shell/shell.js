// Onglets du haut : 3 vues réunies (données des 3 plateformes) puis le super admin de chaque plateforme.
const PLATFORMS = [
  { id: 'event', name: 'Bar Ops Event', label: 'Event', url: 'https://bar-ops-v2.vercel.app/admin.html' },
  { id: 'venue', name: 'Bar Ops Venue', label: 'Venue', url: 'https://bar-ops-venue.vercel.app/admin.html' },
  { id: 'helm', name: 'Helm Ops', label: 'Helm', url: 'https://spectre888.github.io/Helm-Ops/admin/' },
]
const HQ = [
  { id: 'overview', name: "Vue d'ensemble", label: "Vue d'ensemble" },
  { id: 'health', name: 'Santé des plateformes', label: 'Santé' },
  { id: 'demos', name: 'Rendez-vous de démo', label: 'Rendez-vous' },
]
const SETTINGS = { id: 'settings', name: 'Réglages', label: 'Réglages' }
const TABS = [...HQ, ...PLATFORMS, SETTINGS]
const NAME = Object.fromEntries(PLATFORMS.map(p => [p.id, p.name]))
const $ = id => document.getElementById(id)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const eur = n => (Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €'
const views = {}
let current = null
try { current = localStorage.getItem('hq_tab') } catch (_) {}
if (!TABS.some(p => p.id === current)) current = 'overview'

const ICON = Object.fromEntries(Object.entries({
  overview: '<rect x="1" y="1" width="6" height="7" rx="1"/><rect x="9" y="1" width="6" height="4" rx="1"/><rect x="1" y="10" width="6" height="5" rx="1"/><rect x="9" y="7" width="6" height="8" rx="1"/>',
  health: '<path d="M1 8h3l2-5 3 10 2-5h4"/>',
  demos: '<rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3"/>',
  event: '<path d="M2 6V3h12v3a2 2 0 000 4v3H2v-3a2 2 0 000-4z"/>',
  venue: '<path d="M2 14V7l6-4 6 4v7M6 14V9h4v5"/>',
  settings: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"/>',
  helm: '<circle cx="8" cy="8" r="2"/><circle cx="8" cy="8" r="6"/><path d="M8 2v4M8 10v4M2 8h4M10 8h4"/>',
}).map(([k, d]) => [k, `<svg class="nav-icon" viewBox="0 0 16 16">${d}</svg>`]))
const section = t => $('nav').appendChild(Object.assign(document.createElement('div'), { className: 'nav-sec', textContent: t }))
function addTab(p, extra, into) {
  const b = document.createElement('button')
  b.className = 'tab'; b.dataset.id = p.id; b.title = p.name + ' (⌘' + (p.id === 'settings' ? ',' : TABS.indexOf(p) + 1) + ')'
  b.innerHTML = ICON[p.id] + esc(p.label) + (extra || '')
  b.onclick = () => show(p.id)
  ;(into || $('nav')).appendChild(b)
}

section('Pilotage')
for (const p of HQ) {
  addTab(p, `<span class="n" id="n-${p.id}" hidden></span>`)
  const v = document.createElement('div')
  v.className = 'hqv'
  $('views').appendChild(v)
  views[p.id] = v
}
section('Plateformes')

// ── Thème transmis aux super admins Event et Venue : même palette vert bouteille et or que leurs apps,
// et même réglage bcp_theme (via leur propre applyTheme). Helm garde son style.
const THEMED = ['event', 'venue']
const PALETTE = `html[data-theme]{--bg:#14261f;--surface:#18302a;--surface2:#1d3830;--surface3:#234237;--border:#29453a;--border2:#3a5a4c;--text:#f1ece2;--text2:#c3cbc4;--text3:#a2b0a6;--gold:#dcab3c;--gold2:#ebc062;--gold3:#f2d792;--gold-bg:rgba(220,171,60,.15);--gold-border:rgba(220,171,60,.48);--red:#e3806a;--red-bg:rgba(227,128,106,.14);--green:#6cc49a;--green-bg:rgba(108,196,154,.14);--on-accent:#14261f}
html[data-theme="light"]{--bg:#f1f2ed;--surface:#ffffff;--surface2:#eef0ea;--surface3:#e3e8e0;--border:#dde2da;--border2:#c3ccc1;--text:#14261f;--text2:#33473e;--text3:#56675d;--gold:#7d5f17;--gold2:#94721f;--gold3:#5e470f;--gold-bg:rgba(125,95,23,.09);--gold-border:rgba(125,95,23,.32);--red:#a3402a;--red-bg:rgba(163,64,42,.09);--green:#1f7a52;--green-bg:rgba(31,122,82,.09);--on-accent:#ffffff}
html[data-theme] body{background:var(--bg)}`
const hqTheme = () => { try { return localStorage.getItem('bcp_theme') || 'auto' } catch (_) { return 'auto' } }
function themeView(v) {
  const t = hqTheme(), r = document.documentElement.getAttribute('data-theme') || 'dark'
  try { v.executeJavaScript(`(()=>{try{if(typeof applyTheme==='function')applyTheme(${JSON.stringify(t)});else{localStorage.setItem('bcp_theme',${JSON.stringify(t)});document.documentElement.setAttribute('data-theme',${JSON.stringify(r)})}}catch(_){}})()`).catch(() => {}) } catch (_) {} // vue pas prête : dom-ready s'en charge
}
window.addEventListener('hq-theme', () => THEMED.forEach(id => views[id] && themeView(views[id])))

// Entrée « Démos » ajoutée à la barre latérale du super admin Event (copie du bouton Comptes, même style)
const DEMOS_NAV = `(() => { try {
  if (document.getElementById('hq-demos-nav')) return
  const a = document.querySelector('.nav-item[data-tab="accounts"]'); if (!a) return
  const b = a.cloneNode(true); b.id = 'hq-demos-nav'; b.removeAttribute('data-tab'); b.classList.remove('active')
  b.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); b.querySelector('.nb')?.remove()
  const svg = b.querySelector('svg'); if (svg) svg.innerHTML = '${ICON.demos.replace(/^<svg[^>]*>|<\/svg>$/g, '')}'
  ;[...b.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = 'Démos' })
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); console.log('__hq_go__demos') }, true)
  a.after(b)
} catch (_) {} })()`

for (const p of PLATFORMS) {
  addTab(p, `<span class="n bad" id="n-${p.id}" hidden></span><span class="dot" id="dot-${p.id}"></span>`)
  const v = document.createElement('webview')
  v.setAttribute('partition', 'persist:' + p.id)
  v.setAttribute('src', p.url)
  const dot = c => { $('dot-' + p.id).className = 'dot ' + c }
  v.addEventListener('did-start-loading', () => dot('load'))
  v.addEventListener('did-stop-loading', () => { dot('ok'); if (p.id === current) bar() })
  v.addEventListener('did-fail-load', e => { if (e.errorCode !== -3 && e.isMainFrame) dot('bad') })
  // Après une connexion Google, la plateforme renvoie vers son app : on revient au super admin
  v.addEventListener('did-navigate', e => { if (/\/app\.html/.test(e.url)) v.loadURL(p.url); else if (p.id === 'helm' && e.url.startsWith('https://spectre888.github.io/Helm-Ops/') && !e.url.startsWith(p.url)) v.loadURL(p.url + (new URL(e.url).hash || '')); else if (p.id === current) bar() })
  v.addEventListener('did-navigate-in-page', () => p.id === current && bar())
  if (THEMED.includes(p.id)) v.addEventListener('dom-ready', () => { v.insertCSS(PALETTE).catch(() => {}); themeView(v) })
  if (p.id === 'event') { // Event partage le calendrier de démos de Venue : entrée « Démos » sous Comptes, qui ouvre Rendez-vous
    const inject = () => v.executeJavaScript(DEMOS_NAV).catch(() => {})
    v.addEventListener('dom-ready', inject); v.addEventListener('did-navigate-in-page', inject)
    v.addEventListener('console-message', e => { if (e.message === '__hq_go__demos') show('demos') })
  }
  $('views').appendChild(v)
  views[p.id] = v
}

{ // Réglages : en bas de la barre latérale
  addTab(SETTINGS, '<span class="n" id="n-settings" hidden></span>', $('foot'))
  const v = document.createElement('div'); v.className = 'hqv'; $('views').appendChild(v); views.settings = v
}

// ── Vues réunies ──────────────────────────────
const badge = (id, n, bad) => { const el = $('n-' + id); el.hidden = !n; el.textContent = n; el.className = 'n' + (bad ? ' bad' : '') }
const openBtn = id => `<button data-go="${id}">Ouvrir</button>`

// Historique local des chiffres (un relevé toutes les 10 min, 2 jours gardés) : tendances « vs hier » et courbes
let hist = []
try { hist = JSON.parse(localStorage.getItem('hq_hist') || '[]') } catch (_) {}
function record(d, t) {
  if (hist.length && t - hist[hist.length - 1].t < 600000) return
  const s = { t }
  PLATFORMS.forEach(p => { const o = d[p.id]; if (o && !o.error) s[p.id] = { mrr: +o.mrr || 0, paying: +o.paying || 0, users: +o.users || 0, active7: +o.active7 || 0, signups30: +o.signups30 || 0, arr: +o.arr || 0 } })
  hist.push(s)
  while (hist.length && t - hist[0].t > 2 * 864e5) hist.shift()
  try { localStorage.setItem('hq_hist', JSON.stringify(hist)) } catch (_) {}
}
// Relevé le plus récent qui a au moins 20 h : base de comparaison « vs hier » (rien tant qu'il n'existe pas)
const refSnap = () => [...hist].reverse().find(s => Date.now() - s.t >= 20 * 3600000)
const pick = (s, ids, k) => s && ids.length && ids.every(id => s[id]) ? ids.reduce((n, id) => n + s[id][k], 0) : null
function trend(cur, old, fmt = n => n.toLocaleString('fr-FR')) {
  if (old == null) return '<em class="tr"></em>'
  const dl = Math.round((cur - old) * 100) / 100
  if (!dl) return '<em class="tr">= stable</em>'
  return `<em class="tr ${dl > 0 ? 'up' : 'down'}">${dl > 0 ? '↑ +' : '↓ −'}${fmt(Math.abs(dl))}<small> vs hier</small></em>`
}
function spark(id, k) {
  const pts = hist.map(s => s[id]?.[k]).filter(n => n != null)
  if (pts.length < 2) return '<svg class="spark" viewBox="0 0 120 28" preserveAspectRatio="none"><path d="M0 14H120" class="flat"/></svg>'
  const lo = Math.min(...pts), hi = Math.max(...pts), r = hi - lo || 1
  const xy = pts.map((n, i) => [(i / (pts.length - 1) * 120).toFixed(1), (hi === lo ? 14 : 25 - (n - lo) / r * 22).toFixed(1)])
  const line = 'M' + xy.map(p => p.join(' ')).join('L')
  return `<svg class="spark" viewBox="0 0 120 28" preserveAspectRatio="none"><path d="${line}L120 28L0 28Z" class="fill"/><path d="${line}" class="ln"/></svg>`
}
const ago = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + ' s' : s < 3600 ? Math.round(s / 60) + ' min' : Math.round(s / 3600) + ' h' }
const age = t => `<span class="age" data-age="${t}">vérifié il y a ${ago(t)}</span>`
setInterval(() => document.querySelectorAll('[data-age]').forEach(e => e.textContent = 'vérifié il y a ' + ago(+e.dataset.age)), 1000)

let demoDay = null
// Données des vues réunies gardées en mémoire (et sur disque) : un onglet s'affiche tout de suite avec les dernières
// données reçues, puis se met à jour en arrière-plan dès que les plateformes ont répondu
const cache = {}
try { Object.assign(cache, JSON.parse(localStorage.getItem('hq_cache') || '{}')) } catch (_) {}
const pending = {}
function fetchView(v) {
  return pending[v] = pending[v] || window.hq.data(v).then(d => {
    cache[v] = { d, t: Date.now() }
    try { localStorage.setItem('hq_cache', JSON.stringify(cache)) } catch (_) {}
    return d
  }).finally(() => { delete pending[v] })
}
let fresh = false // vrai pendant un rendu fait avec des données neuves (pas de nouvelle requête)
async function data(v) {
  if (fresh || !cache[v]) return cache[v] && fresh ? cache[v].d : fetchView(v)
  if (Date.now() - cache[v].t > 30000) fetchView(v).then(() => { fresh = true; render[v](views[v]).catch(() => {}).finally(() => { fresh = false }) })
  return cache[v].d
}
const forceView = v => { if (cache[v]) cache[v].t = 0 }
const toast = (msg, bad) => { let t = $('toast'); if (!t) { t = Object.assign(document.createElement('div'), { id: 'toast' }); document.body.appendChild(t) } t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(t._h); t._h = setTimeout(() => t.className = '', 2800) }
const render = {
  async settings(v) {
    let t = 'auto'
    try { t = localStorage.getItem('bcp_theme') || 'auto' } catch (_) {}
    const ct = (title, extra = '') => `<div class="ctitle">${title}<span class="ctitle-rule"></span>${extra}</div>`
    v.innerHTML = `
      <div class="card">${ct('Apparence')}
        <div class="set-row"><div><b>Thème</b><small>Auto : clair en journée, sombre le soir. Même réglage que Bar Ops Event et Venue.</small></div>
          <div class="theme-sw" id="themeSw"><button data-t="dark">Sombre</button><button data-t="auto">Auto</button><button data-t="light">Clair</button></div></div>
      </div>
      <div class="card">${ct('Mises à jour')}
        <div class="upd" id="upd"></div>
        <p class="hint">Ops HQ vérifie toute seule au démarrage puis toutes les 6 h, et t’envoie une alerte Mac quand une version est disponible. Au clic, l’app se télécharge, se remplace et se rouvre.</p>
      </div>
      <div class="card">${ct('Raccourcis')}
        <div class="keys">
          <span><kbd>⌘1</kbd>–<kbd>⌘3</kbd> Vue d’ensemble, Santé, Rendez-vous</span>
          <span><kbd>⌘4</kbd>–<kbd>⌘6</kbd> Event, Venue, Helm</span>
          <span><kbd>⌘K</kbd> Palette de commandes</span><span><kbd>⌘R</kbd> Actualiser</span><span><kbd>⇧⌘H</kbd> Revenir au super admin</span><span><kbd>⌘[</kbd> Précédent</span><span><kbd>⌘,</kbd> Réglages</span>
        </div>
      </div>`
    bindTheme(); updPaint()
  },
  async overview(v) {
    const d = await data('overview')
    const ok = PLATFORMS.filter(p => d[p.id] && !d[p.id].error).map(p => d[p.id])
    const sum = k => ok.reduce((s, o) => s + (Number(o[k]) || 0), 0)
    const watch = PLATFORMS.flatMap(p => (d[p.id]?.watch || []).map(w => ({ ...w, p: p.id })))
    badge('overview', watch.length)
    // Bandeau d'état : santé des plateformes + prochaine démo, d'un coup d'œil
    const [h, dm] = await Promise.all([data('health').catch(() => ({})), data('demos').catch(() => ({}))])
    const nko = id => { const x = h[id] || {}; return x.error ? 1 : (x.checks || []).filter(c => !c.ok).length + (Object.values(x.env || {}).some(on => !on) ? 1 : 0) }
    const bad = PLATFORMS.reduce((n, p) => n + nko(p.id), 0)
    const badPlats = PLATFORMS.filter(p => nko(p.id)).length
    const ts = Math.max(cache.overview?.t || 0, cache.health?.t || 0) || Date.now()
    record(d, cache.overview?.t || Date.now())
    const all = PLATFORMS.map(p => p.id), okIds = ok.length === PLATFORMS.length ? all : [], ref = refSnap()
    const cur = sum
    const nextDemo = (dm.venue?.bookings || []).filter(b => b.status === 'booked' && Date.parse(b.end_at) > Date.now()).sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at))[0]
    const whenFmt = s => new Date(s).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    const status = `<div class="status ${bad ? 'bad' : 'ok'}">
        <div class="st-main"><i></i><div><b>${bad ? bad + ' problème' + (bad > 1 ? 's' : '') + ' à traiter' : 'Tout est opérationnel'}</b>
          <div class="st-meta"><span class="cnt">${PLATFORMS.length - badPlats}/${PLATFORMS.length} plateformes OK</span>${age(ts)}</div>
          <small>${PLATFORMS.map(p => `<span class="${nko(p.id) ? 'bad' : 'ok'}">${esc(p.label)}</span>`).join('')}</small></div></div>
        <div class="st-side">
          <div><span>Prochaine démo</span><b>${nextDemo ? esc(nextDemo.name) + ' · ' + esc(whenFmt(nextDemo.start_at)) : 'Aucune de prévue'}</b></div>
          <div><span>À surveiller</span><b>${watch.length ? watch.length + ' compte' + (watch.length > 1 ? 's' : '') : 'Rien à signaler'}</b></div>
        </div>
        <div class="st-act">${bad ? '<button data-go="health" class="btn btn-gold">Voir la santé</button>' : ''}${nextDemo ? '<button data-go="demos" class="btn">Rendez-vous</button>' : ''}</div>
      </div>`
    v.innerHTML = status + `
      <div class="kpis">
        <div class="kpi gold">${trend(cur('mrr'), pick(ref, okIds, 'mrr'), eur)}<b>${eur(sum('mrr'))}</b><span>MRR total</span></div>
        <div class="kpi">${trend(cur('arr'), pick(ref, okIds, 'arr'), eur)}<b>${eur(sum('arr'))}</b><span>ARR total</span></div>
        <div class="kpi">${trend(cur('paying'), pick(ref, okIds, 'paying'))}<b>${sum('paying')}</b><span>Abonnés payants</span></div>
        <div class="kpi">${trend(cur('users'), pick(ref, okIds, 'users'))}<b>${sum('users')}</b><span>Utilisateurs</span></div>
        <div class="kpi">${trend(cur('signups30'), pick(ref, okIds, 'signups30'))}<b>${sum('signups30')}</b><span>Inscrits 30 j</span></div>
        <div class="kpi">${trend(cur('active7'), pick(ref, okIds, 'active7'))}<b>${sum('active7')}</b><span>Actifs 7 j</span></div>
      </div>
      <h3>Par plateforme</h3><div class="plats">${PLATFORMS.map(p => {
        const o = d[p.id] || {}
        return `<div class="plat"><header><b>${esc(p.name)}</b><span class="tag ${nko(p.id) ? 'bad' : 'ok'}">${nko(p.id) ? 'Problème' : 'OK'}</span><button data-go="${p.id}" title="Ouvrir ${esc(p.name)}" class="go">→</button></header>${o.error ? `<p class="err">${esc(o.error)}</p>` : `<div class="hero">
          <div><span>MRR</span><b>${eur(o.mrr)}</b>${trend(+o.mrr || 0, pick(ref, [p.id], 'mrr'), eur)}</div>
          <div><span>Abonnés</span><b>${esc(o.paying)}</b>${trend(+o.paying || 0, pick(ref, [p.id], 'paying'))}</div>
          <div><span>Utilisateurs</span><b>${esc(o.users)}</b>${trend(+o.users || 0, pick(ref, [p.id], 'users'))}</div></div>
          ${spark(p.id, 'active7')}<div class="spark-l">Actifs 7 j · 48 h</div><dl>
          <dt>Accès offerts</dt><dd>${esc(o.gifted ?? 0)}</dd><dt>Paiements en échec</dt><dd class="${o.pastDue > 0 ? 'badv' : ''}">${esc(o.pastDue ?? 0)}</dd>
          <dt>Sans abonnement</dt><dd>${esc(o.noSub ?? 0)}</dd>
          <dt>Inscrits 7 j / 30 j</dt><dd>${esc(o.signups7)} / ${esc(o.signups30)}</dd><dt>Actifs 7 j / 30 j</dt><dd>${esc(o.active7)} / ${esc(o.active30)}</dd></dl>`}</div>`
      }).join('')}</div>
      <h3>À surveiller (${watch.length})</h3>${watch.length ? `<table><tr><th>Plateforme</th><th>Compte</th><th>Raison</th><th></th></tr>${watch.map(w => `<tr><td><span class="tag gold">${esc(NAME[w.p])}</span></td><td>${esc(w.email)}</td><td>${esc(w.why)}</td><td>${openBtn(w.p)}</td></tr>`).join('')}</table>` : '<p class="muted">Rien à signaler.</p>'}`
  },
  async health(v) {
    const d = await data('health')
    // Menu « Simuler un problème de santé » : faux problème sur Helm → Stripe, sans toucher aux alertes vues
    const fake = fakeHealth && d.helm?.checks?.[2]
    if (fake) { fakeHealth = false; Object.assign(d.helm.checks[2], { ok: false, detail: 'FAUX PROBLÈME pour tester, rien de cassé' }) }
    let bad = 0
    const issues = [], rows = []
    PLATFORMS.forEach(p => {
      const h = d[p.id] || {}
      if (h.error) { bad++; issues.push([p.name + ' : injoignable', h.error]); rows.push({ p, name: 'Joignabilité', ok: false, detail: h.error }); return }
      const missing = Object.entries(h.env || {}).filter(([, on]) => !on).map(([k]) => k)
      bad += (h.checks || []).filter(c => !c.ok).length + (missing.length ? 1 : 0)
      ;(h.checks || []).filter(c => !c.ok).forEach(c => issues.push([p.name + ' : ' + c.name, c.detail]))
      if (missing.length) issues.push([p.name + ' : variables manquantes', missing.join(', ')])
      ;(h.checks || []).forEach(c => rows.push({ p, name: c.name, ok: c.ok, detail: c.detail }))
      rows.push({ p, name: 'Variables', ok: !missing.length, detail: missing.length ? missing.join(', ') : Object.keys(h.env || {}).length + ' présentes' })
    })
    rows.sort((x, y) => x.ok - y.ok) // les problèmes d'abord
    PLATFORMS.forEach(p => badge(p.id, rows.filter(r => !r.ok && r.p === p).length || '', true)) // pastille rouge dans la barre latérale
    badge('health', bad, true)
    if (fake) { let old = null; try { old = localStorage.getItem('hq_alerts'); localStorage.setItem('hq_alerts', '[]') } catch (_) {}; alertHealth(issues); try { localStorage.setItem('hq_alerts', old || '[]') } catch (_) {} } else alertHealth(issues)
    const nbad = rows.filter(r => !r.ok).length
    v.innerHTML = `<div class="hsum ${nbad ? 'bad' : 'ok'}"><i></i><b>${nbad ? nbad + ' vérification' + (nbad > 1 ? 's' : '') + ' en échec' : 'Toutes les vérifications passent'}</b><span class="cnt">${rows.length - nbad}/${rows.length} OK</span>${age(cache.health?.t || Date.now())}</div>
      ${PLATFORMS.map(p => { const rs = rows.filter(r => r.p === p), nb = rs.filter(r => !r.ok).length
        return `<section class="pgrp ${nb ? 'bad' : 'ok'}"><header><b>${esc(p.name)}</b><span class="tag ${nb ? 'bad' : 'ok'}">${nb ? nb + ' problème' + (nb > 1 ? 's' : '') : 'OK'}</span><span class="cnt">${rs.length - nb}/${rs.length}</span>${openBtn(p.id)}</header>
          <table class="dense">${rs.map(r => `<tr class="${r.ok ? '' : 'bad'}"><td class="st1"><span class="tag ${r.ok ? 'ok' : 'bad'}">${r.ok ? 'OK' : 'Problème'}</span></td><td class="nm">${esc(r.name)}</td><td class="muted">${esc(r.detail || '')}</td></tr>`).join('')}</table></section>` }).join('')}`
  },
  async demos(v) {
    const d = (await data('demos')).venue || {}
    if (d.error) return void (v.innerHTML = `<p class="err">${esc(d.error)}</p>`)
    const now = Date.now(), CH = { visio: 'Visio Meet', whatsapp: 'WhatsApp', phone: 'Téléphone' }
    const when = s => new Date(s).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    const all = d.bookings || []
    const up = all.filter(b => b.status === 'booked' && Date.parse(b.end_at) > now)
    const past = all.filter(b => !up.includes(b)).reverse()
    badge('demos', up.length)
    alertDemos(all, up, when, CH)
    // Même écran que l'onglet Démos du super admin Venue, avec ses actions (passées par l'app Mac avec la clé admin)
    const WD = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'], days = d.days || [], st = d.settings || { open_days: [] }
    if (!demoDay || !days.some(x => x.date === demoDay)) demoDay = days[0]?.date
    const day = days.find(x => x.date === demoDay) || { slots: [] }
    const dayBlock = day.slots.length && day.slots.every(s => s.state === 'blocked' && s.blockId === day.slots[0].blockId) ? day.slots[0].blockId : null
    const dshort = s => new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' })
    const ctitle = (t, extra = '') => `<div class="ctitle">${t}<span class="ctitle-rule"></span>${extra}</div>`
    const bk = (b, actions) => `<div class="bk"><div class="when">${esc(when(b.start_at))}</div>
      <div class="who"><strong>${esc(b.name)}</strong>${b.bar ? ' · ' + esc(b.bar) : ''} <span class="tag plain ${b.status === 'cancelled' ? 'bad' : 'gold'}">${b.status === 'cancelled' ? 'Annulé' + (b.cancelled_by === 'client' ? ' par le client' : '') : esc(CH[b.channel] || b.channel)}</span><br>
      <span class="muted">${esc(b.phone || '')}${b.phone ? ' · ' : ''}${esc(b.email)}</span>${b.message ? `<div class="muted">« ${esc(b.message)} »</div>` : ''}</div>
      ${actions ? `<button class="btn btn-sm btn-danger" data-cancel="${esc(b.id)}">Annuler</button>` : ''}</div>`
    const warn = [d.notify === false && 'Aucune adresse pour vos e-mails (DEMO_NOTIFY_EMAIL ou SUPER_ADMIN_EMAILS)', d.cron === false && 'CRON_SECRET absent : le récap du matin ne partira pas', d.settings && !st.meet_link && 'Pas de lien Meet : la visio n\'est pas proposée aux clients'].filter(Boolean)
    // Réglages repliés quand tout va bien, avec leur résumé sur une ligne
    const od = [1, 2, 3, 4, 5, 6, 0].filter(n => (st.open_days || []).includes(n)).map(n => WD[n])
    const setSum = d.settings ? `${od.length === 7 ? 'Tous les jours' : od.join(' ')} · ${st.start_time}–${st.end_time} · ${st.slot_minutes} min · ${st.horizon_days} jours${st.meet_link ? ' · Meet' : ''}` : ''
    const blocks = {}; days.forEach(x => x.slots.forEach(s => { if (!s.blockId) return; const k = blocks[s.blockId] = blocks[s.blockId] || { id: s.blockId, from: x.date, to: x.date, n: 0 }; k.to = x.date; k.n++ }))
    const big = Object.values(blocks).filter(k => k.n > 1)
    v.innerHTML = `
      ${warn.length ? `<div class="card" style="border-color:var(--red-bg)">${warn.map(w => `<div class="row"><span class="dot bad"></span>${esc(w)}</div>`).join('')}</div>` : ''}
      <div class="card">${ctitle('Rendez-vous à venir', `<span class="cnt">${up.length}</span>`)}
        ${up.length ? up.map(b => bk(b, true)).join('') : '<div class="empty">Aucune démo prévue</div>'}
        <div class="hint">Page publique : bar-ops-venue.vercel.app/demo.html · Récap par e-mail chaque matin vers 7 h s'il y a des démos dans la journée.</div></div>
      ${days.length ? `<div class="card">${ctitle('Créneaux', '<span class="cnt">cliquez un créneau pour le fermer ou le rouvrir</span>')}
        <div class="days">${days.map(x => { const dd = new Date(x.date + 'T12:00:00Z'), free = x.slots.filter(s => s.state === 'free').length, nb = x.slots.filter(s => s.state === 'booked').length
          return `<button class="day${x.date === demoDay ? ' on' : ''}${x.open && free + nb ? '' : ' shut'}" data-day="${x.date}">${WD[x.weekday]}<b>${dd.getUTCDate()}</b><small>${!x.open || (!free && !nb && x.slots.some(s => s.state === 'blocked')) ? 'fermé' : nb ? nb + ' rdv' : free ? free + ' libre' + (free > 1 ? 's' : '') : 'complet'}</small></button>` }).join('')}</div>
        <div class="slots">${day.slots.map(s => `<button class="slot ${s.state}" data-slot="${esc(s.start)}" data-block="${esc(s.blockId || '')}" ${['booked', 'past', 'closed'].includes(s.state) ? 'disabled' : ''}>${s.time}<small>${{ free: 'libre', blocked: 'fermé', booked: 'réservé', past: 'passé', closed: 'jour fermé' }[s.state]}</small></button>`).join('') || '<div class="empty">Aucun créneau ce jour-là</div>'}</div>
        <div class="bar" style="margin:16px 0 0">
          ${dayBlock ? '<button class="btn" id="dayOpen">Rouvrir la journée</button>' : '<button class="btn btn-danger" id="dayShut">Fermer la journée</button>'}
          <span class="muted" style="font-size:11px;margin-left:8px">Fermer une période :</span>
          <input type="date" id="pFrom" min="${days[0]?.date || ''}"><input type="date" id="pTo" min="${days[0]?.date || ''}">
          <input id="pNote" placeholder="Motif (facultatif)" maxlength="120" style="width:160px">
          <button class="btn" id="pShut">Fermer</button>
        </div>
        ${big.length ? `<div class="hint">Fermetures en cours : ${big.map(k => `${dshort(k.from)}${k.to !== k.from ? ' → ' + dshort(k.to) : ''} <a href="#" data-unblock="${esc(k.id)}" style="color:var(--gold)">rouvrir</a>`).join(' · ')}</div>` : ''}
      </div>` : ''}
      ${d.settings ? `<details class="card set"${!st.meet_link || !(st.open_days || []).length ? ' open' : ''}><summary>${ctitle('Réglages', `<span class="cnt">${esc(setSum)}</span><span class="chev"></span>`)}</summary>
        <div class="wd">${[1, 2, 3, 4, 5, 6, 0].map(n => `<label><input type="checkbox" class="owd" value="${n}" ${st.open_days.includes(n) ? 'checked' : ''}>${WD[n]}</label>`).join('')}</div>
        <div class="fgrid">
          <label>Début<input type="time" id="sStart" value="${esc(st.start_time)}" step="900"></label>
          <label>Fin<input type="time" id="sEnd" value="${esc(st.end_time)}" step="900"></label>
          <label>Durée d'une démo<select id="sDur">${[15, 20, 30, 45, 60].map(n => `<option value="${n}" ${n === st.slot_minutes ? 'selected' : ''}>${n} min</option>`).join('')}</select></label>
          <label>Délai minimum<select id="sNotice">${[[0, 'Aucun'], [1, '1 h'], [2, '2 h'], [3, '3 h'], [6, '6 h'], [12, '12 h'], [24, '24 h'], [48, '48 h']].map(([n, l]) => `<option value="${n}" ${n === st.min_notice_hours ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label>Réservable sur<select id="sHor">${[7, 14, 30, 60, 90].map(n => `<option value="${n}" ${n === st.horizon_days ? 'selected' : ''}>${n} jours</option>`).join('')}</select></label>
        </div>
        <label class="flab">Lien Google Meet fixe<input id="sMeet" value="${esc(st.meet_link || '')}" placeholder="https://meet.google.com/abc-defg-hij"></label>
        <div class="bar" style="margin:14px 0 0"><button class="btn btn-gold" id="sSave">Enregistrer</button></div>
        <div class="hint">Changer les horaires ne touche pas aux rendez-vous déjà pris.</div></details>` : ''}
      ${past.length ? `<div class="card">${ctitle('Passés et annulés', '<span class="cnt">60 derniers jours</span>')}${past.map(b => bk(b, false)).join('')}</div>` : ''}`

    const $v = sel => v.querySelector(sel), all$ = sel => v.querySelectorAll(sel)
    const post = async (body, okMsg) => { const r = await window.hq.demo(body); if (r?.error) return toast(r.error, true); toast(okMsg); delete cache.demos; load('demos') }
    all$('[data-day]').forEach(x => x.onclick = () => { demoDay = x.dataset.day; load('demos') })
    all$('.slot.free').forEach(x => x.onclick = () => post({ action: 'demo_block', start: x.dataset.slot }, 'Créneau fermé'))
    all$('.slot.blocked').forEach(x => x.onclick = () => {
      const n = day.slots.filter(s => s.blockId === x.dataset.block).length
      if (n > 1 && !confirm('Ce créneau fait partie d\'une fermeture plus large. Rouvrir toute la fermeture ?')) return
      post({ action: 'demo_unblock', id: x.dataset.block }, 'Créneau rouvert')
    })
    all$('[data-unblock]').forEach(x => x.onclick = e => { e.preventDefault(); if (confirm('Rouvrir cette période ?')) post({ action: 'demo_unblock', id: x.dataset.unblock }, 'Période rouverte') })
    if ($v('#dayShut')) $v('#dayShut').onclick = () => { if (day.slots.some(s => s.state === 'booked') && !confirm('Des démos sont déjà prévues ce jour-là : elles restent maintenues. Fermer le reste de la journée ?')) return; post({ action: 'demo_block', date: demoDay }, 'Journée fermée') }
    if ($v('#dayOpen')) $v('#dayOpen').onclick = () => post({ action: 'demo_unblock', id: dayBlock }, 'Journée rouverte')
    if ($v('#pShut')) $v('#pShut').onclick = () => {
      const f = $v('#pFrom').value, t = $v('#pTo').value || f
      if (!f) return toast('Choisissez la date de début', true)
      if (t < f) return toast('La date de fin est avant la date de début', true)
      post({ action: 'demo_block', date: f, dateTo: t, note: $v('#pNote').value }, 'Période fermée')
    }
    all$('[data-cancel]').forEach(x => x.onclick = () => {
      const b = all.find(y => y.id === x.dataset.cancel)
      if (!confirm(`Annuler la démo de ${b.name} (${when(b.start_at)}) ?`)) return
      const notify = confirm('Prévenir le client par e-mail ?')
      post({ action: 'demo_cancel', id: b.id, notify }, notify ? 'Démo annulée, client prévenu' : 'Démo annulée')
    })
    if ($v('#sSave')) $v('#sSave').onclick = () => post({ action: 'demo_settings', open_days: [...all$('.owd:checked')].map(i => Number(i.value)),
      start_time: $v('#sStart').value, end_time: $v('#sEnd').value, slot_minutes: Number($v('#sDur').value), min_notice_hours: Number($v('#sNotice').value),
      horizon_days: Number($v('#sHor').value), meet_link: $v('#sMeet').value.trim() }, 'Réglages enregistrés')
  },
}
// Micro-animation : un chiffre ou un statut qui change d'un rafraîchissement à l'autre s'illumine brièvement
const WATCH = '.kpi b,.hero b,.plat dd,.st-main > div > b,.hsum b,.pgrp .tag,.plat header .tag'
for (const k of ['overview', 'health']) {
  const f = render[k]
  render[k] = async v => {
    const prev = [...v.querySelectorAll(WATCH)].map(e => e.textContent)
    await f(v)
    const now = [...v.querySelectorAll(WATCH)]
    if (prev.length && prev.length === now.length) now.forEach((e, i) => { if (e.textContent !== prev[i]) e.classList.add('chg') })
  }
}
// Alerte Mac : une notification par nouveau problème, puis une quand tout est revenu au vert
function alertHealth(issues) {
  let seen = []
  try { seen = JSON.parse(localStorage.getItem('hq_alerts') || '[]') } catch (_) {}
  const keys = issues.map(i => i[0])
  const notify = (title, body) => window.hq.notify(title, body, 'health')
  issues.filter(i => !seen.includes(i[0])).forEach(i => notify('⚠️ ' + i[0], i[1]))
  if (seen.length && !keys.length) notify('✅ Ops HQ : tout est revenu au vert')
  try { localStorage.setItem('hq_alerts', JSON.stringify(keys)) } catch (_) {}
}
// Alertes Mac des démos : nouvelle réservation, annulation, et rappel 15 min avant
let upcoming = []
const bid = b => b.id ?? (b.start_at + '|' + b.email)
function alertDemos(all, up, when, CH) {
  upcoming = up.map(b => ({ ...b, label: when(b.start_at), ch: CH[b.channel] || b.channel }))
  let seen = null
  try { seen = JSON.parse(localStorage.getItem('hq_demos')) } catch (_) {}
  const notify = (title, body) => window.hq.notify(title, body, 'demos')
  if (seen) {
    upcoming.filter(b => !seen.includes(bid(b))).forEach(b => notify('📅 Nouvelle démo : ' + b.name, `${b.label} · ${b.ch}${b.bar ? ' · ' + b.bar : ''}`))
    all.filter(b => b.status === 'cancelled' && seen.includes(bid(b))).forEach(b => notify('❌ Démo annulée : ' + b.name, when(b.start_at)))
  }
  try { localStorage.setItem('hq_demos', JSON.stringify(upcoming.map(bid))) } catch (_) {}
}
const reminded = new Set()
setInterval(() => {
  const now = Date.now()
  upcoming.forEach(b => {
    const t = Date.parse(b.start_at) - now
    if (t > 0 && t <= 15 * 60000 && !reminded.has(bid(b))) {
      reminded.add(bid(b))
      window.hq.notify('⏰ Démo dans ' + Math.ceil(t / 60000) + ' min : ' + b.name, `${b.ch}${b.phone ? ' · ' + b.phone : ''}${b.bar ? ' · ' + b.bar : ''}`, 'demos')
    }
  })
}, 60000)
let fakeHealth = false
window.hq.on('fake-health', () => { fakeHealth = true; show('health') })
// Menu « Simuler une démo » : fausse démo dans 10 min → alerte « Nouvelle démo » puis rappel dans la minute
window.hq.on('fake-demo', () => {
  const when = s => new Date(s).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  const fake = { id: 'fake-' + Date.now(), name: 'Démo test', bar: 'Le Bar Test', email: 'test@example.com', phone: '06 00 00 00 00', channel: 'visio', status: 'booked', start_at: new Date(Date.now() + 10 * 60000).toISOString() }
  const list = [...upcoming, fake]
  try { localStorage.setItem('hq_demos', JSON.stringify(upcoming.map(bid))) } catch (_) {}
  alertDemos(list, list, when, { visio: 'Visio Meet', whatsapp: 'WhatsApp', phone: 'Téléphone' })
})
async function load(id) {
  const v = views[id]
  if (!v.innerHTML) v.innerHTML = '<p class="loading">Chargement…</p>'
  try { await render[id](v) } catch (e) { v.innerHTML = `<p class="err">Erreur : ${esc(e.message)}</p>` }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) show(b.dataset.go) })

function bar() {
  const p = TABS.find(x => x.id === current), v = views[current]
  $('title').textContent = p.name
  let u = ''
  try { u = v.getURL ? v.getURL() : '' } catch (_) {}
  $('url').textContent = u.replace(/^https:\/\//, '')
}
function show(id) {
  current = id
  try { localStorage.setItem('hq_tab', id) } catch (_) {}
  document.querySelectorAll('.tab[data-id]').forEach(t => t.classList.toggle('on', t.dataset.id === id))
  Object.entries(views).forEach(([k, v]) => v.classList.toggle('on', k === id))
  const vv = views[id]; vv.classList.remove('enter'); void vv.offsetWidth; vv.classList.add('enter') // entrée en fondu à chaque changement d'onglet
  clearTimeout(vv._enter); vv._enter = setTimeout(() => vv.classList.remove('enter'), 800)
  bar()
  if (render[id]) load(id)
}
// ── Palette de commandes ⌘K ──
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const COMMANDS = () => [
  ...TABS.map(t => ({ name: t.name, sec: 'Aller à', key: t.id === 'settings' ? '⌘,' : '⌘' + (TABS.indexOf(t) + 1), icon: ICON[t.id], run: () => show(t.id) })),
  { name: 'Actualiser la vue', sec: 'Actions', key: '⌘R', run: () => act.reload() },
  { name: 'Revenir au super admin', sec: 'Actions', key: '⇧⌘H', run: () => act.home() },
  { name: 'Page précédente', sec: 'Actions', key: '⌘[', run: () => act.back() },
  { name: 'Vérifier les mises à jour', sec: 'Actions', run: () => checkUpdate(true) },
  { name: 'Thème sombre', sec: 'Thème', run: () => { saved = 'dark'; applyTheme('dark') } },
  { name: 'Thème clair', sec: 'Thème', run: () => { saved = 'light'; applyTheme('light') } },
  { name: 'Thème auto', sec: 'Thème', run: () => { saved = 'auto'; applyTheme('auto') } },
]
const pal = document.createElement('div')
pal.id = 'pal'; pal.hidden = true
pal.innerHTML = '<div class="pal-box"><input id="palq" placeholder="Aller à, actualiser, thème…" autocomplete="off" spellcheck="false"><div id="pall"></div></div>'
document.body.appendChild(pal)
let palList = [], palSel = 0
function palPaint() {
  const q = norm($('palq').value).split(/\s+/).filter(Boolean)
  palList = COMMANDS().filter(c => q.every(w => norm(c.name + ' ' + c.sec).includes(w)))
  palSel = Math.min(palSel, Math.max(0, palList.length - 1))
  let last = ''
  $('pall').innerHTML = palList.map((c, i) => { const h = c.sec !== last ? `<div class="pal-sec">${esc(c.sec)}</div>` : ''; last = c.sec
    return h + `<button class="pal-i${i === palSel ? ' on' : ''}" data-i="${i}">${c.icon || ''}<span>${esc(c.name)}</span>${c.key ? `<kbd>${esc(c.key)}</kbd>` : ''}</button>` }).join('') || '<div class="empty">Aucun résultat</div>'
  $('pall').querySelector('.on')?.scrollIntoView({ block: 'nearest' })
}
function palOpen() { pal.hidden = false; $('palq').value = ''; palSel = 0; palPaint(); $('palq').focus() }
function palClose() { pal.hidden = true; try { views[current].focus() } catch (_) {} }
function palRun(i) { const c = palList[i]; if (!c) return; palClose(); c.run() }
$('palq').addEventListener('input', () => { palSel = 0; palPaint() })
$('pall').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) palRun(+b.dataset.i) })
pal.addEventListener('mousedown', e => { if (e.target === pal) { e.preventDefault(); palClose() } })
$('palq').addEventListener('keydown', e => {
  if (e.key === 'Escape') return palClose()
  if (e.key === 'Enter') return palRun(palSel)
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palList.length) % (palList.length || 1); palPaint() }
})
window.hq.on('palette', () => pal.hidden ? palOpen() : palClose())
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); pal.hidden ? palOpen() : palClose() } })

const wv = () => views[current]?.reload ? views[current] : null
const act = {
  reload: () => render[current] ? (delete cache[current], load(current)) : wv()?.reload(),
  back: () => { const v = wv(); if (v?.canGoBack()) v.goBack() },
  home: () => { const p = PLATFORMS.find(x => x.id === current); if (p && wv()) wv().loadURL(p.url) },
}
window.hq.on('go', show)
// Retour de la connexion Google faite dans le navigateur du Mac (lien opshq://helm#jetons)
window.hq.on('helm-auth', hash => { show('helm'); views.helm.loadURL(PLATFORMS.find(p => p.id === 'helm').url + '?hq=1' + hash) })
window.hq.on('reload', act.reload); window.hq.on('home', act.home); window.hq.on('back', act.back)
// Pastilles des vues réunies chargées au démarrage, puis toutes les 10 min
// (la santé est vérifiée toutes les 5 min, même si son onglet est ouvert, pour les alertes Mac)
const refreshBadges = () => HQ.forEach(p => p.id !== current && load(p.id))
show(current); refreshBadges(); setInterval(refreshBadges, 600000)
setInterval(() => { forceView('health'); forceView('demos'); load('health'); load('demos') }, 300000)

// ── Mise à jour de l'app ──────────────────────────
let updInfo = null
function updPaint(msg, pct) {
  const upd = $('upd')
  const u = updInfo || {}
  badge('settings', u.available ? '1' : '')
  if (!upd) return
  const head = `<div class="upd-row"><span class="v">Ops HQ <b>${esc(u.current || '…')}</b>${u.checked ? `<small>Dernière vérification : ${esc(new Date(u.checked).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))}</small>` : ''}</span>`
  let st
  if (msg) st = `<span class="st load"><i></i>${esc(msg)}</span>`
  else if (u.available) st = `<span class="st new"><i></i>Nouvelle version</span>`
  else if (u.error) st = `<span class="st bad"><i></i>Vérification impossible</span>`
  else st = `<span class="st ok"><i></i>À jour</span>`
  upd.innerHTML = head + st + '</div>'
    + (pct != null ? `<div class="bar-prog"><span style="width:${pct}%"></span></div>` : '')
    + (!msg ? `<div class="upd-act">${u.available ? `<button class="btn btn-gold" id="updGo">Mettre à jour vers ${esc(u.latest)}</button>` : ''}<button class="btn" id="updChk">Vérifier maintenant</button></div>` : '')
    + (u.available && u.notes ? `<p class="hint">${esc(u.notes)}</p>` : '')
  if ($('updGo')) $('updGo').onclick = install
  if ($('updChk')) $('updChk').onclick = () => checkUpdate(true)
}
async function checkUpdate(manual) {
  updPaint('Vérification…')
  updInfo = await window.hq.update.check()
  updInfo.checked = Date.now()
  updPaint()
  if (updInfo.available) { if (!window._updAlerted) { window._updAlerted = true; window.hq.notify('⬆️ Ops HQ ' + updInfo.latest + ' disponible', 'Clic : ouvrir l’app, puis « Mettre à jour » en bas à gauche', '') } if (manual) toast('Version ' + updInfo.latest + ' disponible') }
  else if (manual) toast(updInfo.error ? 'Vérification impossible : ' + updInfo.error : 'Ops HQ est à jour', !!updInfo.error)
}
async function install() {
  if (!confirm('Installer Ops HQ ' + updInfo.latest + ' ? L’app va se fermer puis se rouvrir toute seule.' + (updInfo.notes ? '\n\n' + updInfo.notes : ''))) return
  updPaint('Téléchargement…')
  const r = await window.hq.update.install()
  if (r && r.error) { updPaint(); toast(r.error, true) } else updPaint('Installation…')
}
window.hq.on('update-progress', n => updPaint('Téléchargement ' + n + ' %', n))
window.hq.on('update', () => checkUpdate(true))
checkUpdate(false); setInterval(() => checkUpdate(false), 6 * 3600000)
