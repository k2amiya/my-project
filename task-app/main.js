const { app, BrowserWindow, Menu } = require('electron'); // Menuを追加
const path = require('path');

// デフォルトのメニューバーを完全に削除する
Menu.setApplicationMenu(null);

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    title: "TASK SCHEDULER", // 窓のタイトル
    // autoHideMenuBar: true, // メニューバーを隠すだけ（Altキーで再表示）にしたい場合はこれ
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // HTML読み込み後のタイトル上書き防止
  win.on('page-title-updated', (event) => {
    event.preventDefault();
  });

  // main.js の該当箇所を修正
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});