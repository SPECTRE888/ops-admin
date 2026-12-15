// Ops HQ — coque Mac qui regroupe les super admins des plateformes Ops Suite.
// Chaque plateforme tourne dans sa propre <webview>, avec une session persistante séparée
// (partition persist:<id>) : la connexion à Event ne se mélange pas avec Venue ou Helm.
const { app, BrowserWindow, shell, Menu, session, ipcMain, Notification } = require('electron')
const path = require('path')

// Google refuse la connexion dans un navigateur intégré qui s'annonce comme Electron :
// on présente l'agent utilisateur d'un Chrome standard.
const CHROME_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'
const ALLOWED = [/^https:\/\/bar-ops-v2\.vercel\.app\//, /^https:\/\/bar-ops-venue\.vercel\.app\//, /^https:\/\/spectre888\.github\.io\/Helm-Ops\//, /^https:\/\/[a-z0-9]+\.supabase\.co\//, /^https:\/\/accounts\.google\.com\//, /^https:\/\/[a-z.]*google\.com\//, /^https:\/\/[a-z.]*gstatic\.com\//]
const inApp = u => ALLOWED.some(r => r.test(u))
const openOut = u => { if (/^(https?|mailto|tel):/.test(u)) shell.openExternal(u) }

// Interface en français : langue de Chromium et en-tête Accept-Language des plateformes
app.commandLine.appendSwitch('lang', 'fr-FR')
const FR = 'fr-FR,fr;q=0.9'

let win
function create() {
  win = new BrowserWindow({
    width: 1480, height: 960, minWidth: 900, minHeight: 600,
    title: 'Ops HQ', backgroundColor: '#14261f', titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 16, y: 16 },
    webPreferences: { preload: path.join(__dirname, 'shell', 'preload.js'), contextIsolation: true, nodeIntegration: false, webviewTag: true, sandbox: true },
  })
  win.loadFile(path.join(__dirname, 'shell', 'index.html'))
  win.webContents.on('did-finish-load', () => setTimeout(deliverAuth, 300))
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.webContents.setWindowOpenHandler(({ url }) => { openOut(url); return { action: 'deny' } })
}

app.on('web-contents-created', (_e, wc) => {
  if (wc.getType() !== 'webview') return
  wc.setUserAgent(CHROME_UA); wc.session.setUserAgent(CHROME_UA, FR)
  // Liens target=_blank (Stripe, Vercel, Supabase…) : navigateur du Mac
  wc.setWindowOpenHandler(({ url }) => { openOut(url); return { action: 'deny' } })
  // Navigation hors des plateformes et de la connexion Google : navigateur du Mac
  // Google refuse la connexion dans une webview Electron (« navigateur non sécurisé ») : pour Helm,
  // la connexion se fait dans le navigateur du Mac, puis la page admin renvoie ici via opshq://helm
  wc.on('will-navigate', (e, url) => { if (/^https:\/\/chlmqnrvnrgeaihryreb\.supabase\.co\/auth\/v1\/authorize/.test(url)) { e.preventDefault(); openOut(url); return }
    if (!inApp(url)) { e.preventDefault(); openOut(url) } })
})
// Les webviews ne peuvent charger que des adresses https autorisées, sans Node
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (e, prefs, params) => {
    delete prefs.preload
    prefs.nodeIntegration = false; prefs.contextIsolation = true; prefs.sandbox = true
    if (!inApp(params.src) && !params.src.startsWith('data:')) e.preventDefault()
  })
})

// Lien opshq://helm#access_token=… : jetons Supabase de la connexion Helm faite dans le navigateur
app.setAsDefaultProtocolClient('opshq')
let pendingAuth = null
const deliverAuth = () => { if (pendingAuth && win && !win.webContents.isLoading()) { win.webContents.send('helm-auth', pendingAuth); pendingAuth = null; win.show(); win.focus() } }
app.on('open-url', (e, url) => {
  e.preventDefault()
  const m = /^opshq:\/\/helm\/?(#access_token=[A-Za-z0-9_\-.=&%/+]+)$/.exec(url)
  if (!m) return
  pendingAuth = m[1]
  if (app.isReady()) deliverAuth()
})

// Clés admin (fichier local, lisible par l'utilisateur seul) : ajoutées uniquement aux appels de l'API
// d'admin de chaque plateforme, dans son propre onglet. Pas de connexion Google à faire.
const fs = require('fs')
const ADMIN_API = {
  event: 'https://bar-ops-v2.vercel.app/api/admin*',
  venue: 'https://bar-ops-venue.vercel.app/api/admin*',
  helm: 'https://chlmqnrvnrgeaihryreb.supabase.co/functions/v1/admin*',
}
function adminKeys() {
  try { return JSON.parse(fs.readFileSync(path.join(app.getPath('appData'), 'Ops HQ', 'admin-keys.json'), 'utf8')) } catch (_) { return {} }
}

// Vues réunies d'Ops HQ (vue d'ensemble, santé, rendez-vous) : le process principal interroge l'API
// d'admin de chaque plateforme avec sa clé. Seules des vues en lecture sont permises ici.
const API_BASE = { event: 'https://bar-ops-v2.vercel.app/api/admin', venue: 'https://bar-ops-venue.vercel.app/api/admin', helm: 'https://chlmqnrvnrgeaihryreb.supabase.co/functions/v1/admin' }
const HQ_VIEWS = { overview: ['event', 'venue', 'helm'], health: ['event', 'venue', 'helm'], demos: ['venue'] }
ipcMain.handle('hq-data', async (_e, view) => {
  if (!HQ_VIEWS[view]) return {}
  const keys = adminKeys(), out = {}
  await Promise.all(HQ_VIEWS[view].map(async id => {
    if (!keys[id]) return (out[id] = { error: 'Clé absente' })
    try {
      const r = await fetch(API_BASE[id] + '?view=' + view, { headers: { 'x-admin-key': keys[id] }, signal: AbortSignal.timeout(20000) })
      const j = await r.json().catch(() => ({}))
      out[id] = r.ok ? j : { error: j.error || 'HTTP ' + r.status }
    } catch (e) { out[id] = { error: e.message } }
  }))
  return out
})


// ── Mise à jour de l'app ─────────────────────────
// Dernière version publiée dans les « Releases » GitHub du dépôt (public, aucune clé). Le téléchargement n'a
// lieu qu'au clic sur « Mettre à jour » ; l'app est alors remplacée dans /Applications puis relancée.
const REPO = 'SPECTRE888/ops-admin'
const ASSET_PREFIX = 'https://github.com/' + REPO + '/releases/download/'
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) } return false }
let latest = null
ipcMain.handle('hq-update-check', async () => {
  const current = app.getVersion()
  try {
    const r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) })
    if (r.status === 404) return { current, none: true }
    if (!r.ok) return { current, error: 'GitHub : HTTP ' + r.status }
    const j = await r.json()
    const version = String(j.tag_name || '').replace(/^v/, '')
    const asset = (j.assets || []).find(a => /arm64-mac\.zip$/.test(a.name) && a.browser_download_url.startsWith(ASSET_PREFIX))
    latest = asset && newer(version, current) ? { version, url: asset.browser_download_url } : null
    return { current, latest: version, available: !!latest, notes: String(j.body || '').slice(0, 600), packaged: app.isPackaged }
  } catch (e) { return { current, error: e.message } }
})
ipcMain.handle('hq-update-install', async () => {
  if (!latest) return { error: 'Aucune mise à jour à installer' }
  if (!app.isPackaged) return { error: 'Disponible seulement dans l’app installée (pas en mode développement)' }
  const send = p => win && win.webContents.send('update-progress', p)
  try {
    const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ops-hq-'))
    const zip = path.join(dir, 'app.zip')
    const r = await fetch(latest.url)
    if (!r.ok || !r.body) throw new Error('Téléchargement : HTTP ' + r.status)
    const total = Number(r.headers.get('content-length')) || 0
    let got = 0
    const out = fs.createWriteStream(zip)
    for await (const chunk of r.body) { out.write(chunk); got += chunk.length; if (total) send(Math.round(got / total * 100)) }
    await new Promise((ok, ko) => out.end(e => e ? ko(e) : ok()))
    const cp = require('child_process')
    cp.execFileSync('/usr/bin/ditto', ['-xk', zip, path.join(dir, 'x')])
    const found = fs.readdirSync(path.join(dir, 'x')).find(f => f.endsWith('.app'))
    if (!found) throw new Error('Archive inattendue : application introuvable')
    const target = path.resolve(app.getPath('exe'), '../../..')
    // Script détaché : attend la fermeture de l'app, remplace le .app, le débloque et le rouvre
    const sh = path.join(dir, 'swap.sh')
    fs.writeFileSync(sh, '#!/bin/bash\nwhile kill -0 "$1" 2>/dev/null; do sleep 0.3; done\nxattr -cr "$2"\nrm -rf "$3"\nditto "$2" "$3"\nopen "$3"\nrm -rf "$4"\n', { mode: 0o755 })
    cp.spawn('/bin/bash', [sh, String(process.pid), path.join(dir, 'x', found), target, dir], { detached: true, stdio: 'ignore' }).unref()
    app.quit()
    return { ok: true }
  } catch (e) { return { error: e.message } }
})

// Alertes Mac (santé, démos) envoyées par la page ; clic : fenêtre au premier plan sur le bon onglet
const shown = new Set()
const notify = (title, body, go) => {
  // Journal des alertes : ~/Library/Logs/Ops HQ/alertes.log
  try { const d = app.getPath('logs'); fs.mkdirSync(d, { recursive: true }); fs.appendFileSync(path.join(d, 'alertes.log'), new Date().toISOString() + ' ' + title + ' | ' + body + '\n') } catch (_) {}
  if (!Notification.isSupported()) return
  const n = new Notification({ title: title.slice(0, 200), body: body.slice(0, 500), silent: true })
  shown.add(n)
  n.on('click', () => { if (win) { win.show(); win.focus(); if (['health', 'demos'].includes(go)) win.webContents.send('go', go) } })
  n.on('close', () => shown.delete(n))
  n.show()
  // Son joué par l'app elle-même : ne dépend pas du réglage « Émettre un son » de macOS
  require('child_process').execFile('/usr/bin/afplay', ['/System/Library/Sounds/' + (go === 'demos' ? 'Glass' : 'Sosumi') + '.aiff'], () => {})
}
// Tests du menu : macOS n'affiche pas de bannière pour l'app au premier plan, on la masque d'abord comme en vrai
const bg = fn => { app.hide(); setTimeout(fn, 1500) }
ipcMain.on('hq-notify', (_e, title, body, go) => notify(title, body, go))

// Actions sur les démos de Venue (annuler, fermer/rouvrir des créneaux, réglages) : seules ces 4 actions passent
const DEMO_ACTIONS = ['demo_block', 'demo_unblock', 'demo_cancel', 'demo_settings']
ipcMain.handle('hq-demo', async (_e, body) => {
  if (!body || typeof body !== 'object' || !DEMO_ACTIONS.includes(body.action)) return { error: 'Action refusée' }
  const key = adminKeys().venue
  if (!key) return { error: 'Clé absente' }
  try {
    const r = await fetch(API_BASE.venue, { method: 'POST', headers: { 'x-admin-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) })
    const j = await r.json().catch(() => ({}))
    return r.ok ? j : { error: j.error || 'HTTP ' + r.status }
  } catch (e) { return { error: e.message } }
})

app.whenReady().then(() => {
  // Ouverture automatique à la connexion au Mac (app installée seulement, pas en développement)
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: true })
  const keys = adminKeys()
  for (const [id, url] of Object.entries(ADMIN_API)) {
    if (!keys[id]) continue
    session.fromPartition('persist:' + id).webRequest.onBeforeSendHeaders({ urls: [url] }, (d, cb) => cb({ requestHeaders: { ...d.requestHeaders, 'x-admin-key': keys[id] } }))
  }
  for (const id of ['event', 'venue', 'helm']) session.fromPartition('persist:' + id).setPermissionRequestHandler((_wc, _p, cb) => cb(false))
  const send = ch => () => win && win.webContents.send(ch)
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Ops HQ', submenu: [
      { role: 'about', label: 'À propos d’Ops HQ' },
      { label: 'Réglages…', accelerator: 'Cmd+,', click: () => win && win.webContents.send('go', 'settings') },
      { label: 'Rechercher des mises à jour…', click: () => win && win.webContents.send('update') },
      { type: 'separator' },
      { role: 'services', label: 'Services' },
      { type: 'separator' },
      { role: 'hide', label: 'Masquer Ops HQ' },
      { role: 'hideOthers', label: 'Masquer les autres' },
      { role: 'unhide', label: 'Tout afficher' },
      { type: 'separator' },
      { role: 'quit', label: 'Quitter Ops HQ' },
    ] },
    { label: 'Édition', submenu: [
      { role: 'undo', label: 'Annuler' },
      { role: 'redo', label: 'Rétablir' },
      { type: 'separator' },
      { role: 'cut', label: 'Couper' },
      { role: 'copy', label: 'Copier' },
      { role: 'paste', label: 'Coller' },
      { role: 'pasteAndMatchStyle', label: 'Coller et adapter le style' },
      { role: 'delete', label: 'Supprimer' },
      { role: 'selectAll', label: 'Tout sélectionner' },
    ] },
    { label: 'Plateformes', submenu: [
      { label: "Vue d'ensemble", accelerator: 'Cmd+1', click: () => win.webContents.send('go', 'overview') },
      { label: 'Santé', accelerator: 'Cmd+2', click: () => win.webContents.send('go', 'health') },
      { label: 'Rendez-vous', accelerator: 'Cmd+3', click: () => win.webContents.send('go', 'demos') },
      { type: 'separator' },
      { label: 'Bar Ops Event', accelerator: 'Cmd+4', click: () => win.webContents.send('go', 'event') },
      { label: 'Bar Ops Venue', accelerator: 'Cmd+5', click: () => win.webContents.send('go', 'venue') },
      { label: 'Helm Ops', accelerator: 'Cmd+6', click: () => win.webContents.send('go', 'helm') },
      { type: 'separator' },
      { label: 'Actualiser', accelerator: 'Cmd+R', click: send('reload') },
      { label: 'Revenir au super admin', accelerator: 'Cmd+Shift+H', click: send('home') },
      { label: 'Précédent', accelerator: 'Cmd+[', click: send('back') },
      { label: 'Palette de commandes…', accelerator: 'Cmd+K', click: send('palette') },
      { type: 'separator' },
      { label: 'Envoyer une alerte de test', click: () => bg(() => notify('⚠️ Alerte de test', 'Rien de cassé : clic pour ouvrir Santé', 'health')) },
      { label: 'Simuler une démo', click: () => bg(() => win.webContents.send('fake-demo')) },
      { label: 'Simuler un problème de santé', click: () => bg(() => win.webContents.send('fake-health')) },
    ] },
    { role: 'windowMenu', label: 'Fenêtre', submenu: [
      { role: 'minimize', label: 'Placer dans le Dock' },
      { role: 'zoom', label: 'Réduire/agrandir' },
      { type: 'separator' },
      { role: 'front', label: 'Tout ramener au premier plan' },
    ] },
  ]))
  create()
  // Test : HQ_SHOT=/chemin.png capture la fenêtre après chargement, puis quitte
  if (process.env.HQ_SHOT) setTimeout(async () => { require('fs').writeFileSync(process.env.HQ_SHOT, (await win.capturePage()).toPNG()); app.quit() }, 9000)
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) create() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
