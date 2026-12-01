const { app, BrowserWindow, protocol, net, session, Menu, shell, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { externalUrl, localUrl } = require('./navigation.cjs');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
if (process.env.ROSALIE_SMOKE_TEST === '1' && process.env.ROSALIE_TEST_DATA_DIR) app.setPath('userData', process.env.ROSALIE_TEST_DATA_DIR);
let window;
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.whenReady().then(async () => {
    const root = app.isPackaged ? path.join(app.getAppPath(), 'web') : path.resolve(__dirname, '../dist-native');
    if (!fs.existsSync(path.join(root, 'index.html'))) { dialog.showErrorBox('Rosalie', 'Execute o build nativo antes de abrir o aplicativo.'); app.quit(); return; }
    const security = JSON.parse(fs.readFileSync(path.join(root, 'security-headers.json'), 'utf8'));
    protocol.handle('app', async request => {
      if (!localUrl(request.url) || request.method !== 'GET') return new Response(null, { status: 403 });
      let pathname;
      try { pathname = decodeURIComponent(new URL(request.url).pathname); } catch { return new Response(null, { status: 400 }); }
      if (pathname.includes('\\') || pathname.includes('\0')) return new Response(null, { status: 403 });
      let file = path.resolve(root, '.' + pathname);
      const relative = path.relative(root, file);
      if (relative.startsWith('..') || path.isAbsolute(relative)) return new Response(null, { status: 403 });
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(root, 'index.html');
      const response = await net.fetch(pathToFileURL(file).href);
      return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...security } });
    });
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    window = new BrowserWindow({ width: 1280, height: 900, minWidth: 390, minHeight: 640, title: 'Rosalie', icon: path.join(root, 'icons', 'icon-512.png'), backgroundColor: '#FFF9F7', autoHideMenuBar: true, show: process.env.ROSALIE_SMOKE_TEST !== '1',
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, allowRunningInsecureContent: false, webviewTag: false, devTools: !app.isPackaged } });
    window.webContents.setWindowOpenHandler(({ url }) => { if (externalUrl(url)) void shell.openExternal(url); return { action: 'deny' }; });
    window.webContents.on('will-navigate', (event, url) => { if (!localUrl(url)) { event.preventDefault(); if (externalUrl(url)) void shell.openExternal(url); } });
    window.webContents.on('will-attach-webview', event => event.preventDefault());
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Rosalie', submenu: [
      { label: 'Recarregar', accelerator: 'CmdOrCtrl+R', click: () => window.reload() },
      { label: 'Tela cheia', role: 'togglefullscreen' }, { type: 'separator' }, { label: 'Sair', role: 'quit' }
    ] }]));
    await window.loadURL('app://rosalie/');
  }).catch(() => { dialog.showErrorBox('Rosalie', 'Não foi possível iniciar o aplicativo. Reinstale uma versão oficial.'); app.quit(); });
  app.on('window-all-closed', () => app.quit());
}
