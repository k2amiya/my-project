const { app, BrowserWindow, Menu, ipcMain } = require('electron'); // Menuを追加
const fs = require('fs');
const path = require('path');

// デフォルトのメニューバーを完全に削除する
Menu.setApplicationMenu(null);

const isStore = process.windowsStore === true || require('./package.json').taskEdition === 'store';

function getDataDir() {
  if (isStore) return path.join(app.getPath('userData'), 'data');
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    return process.env.PORTABLE_EXECUTABLE_DIR;
  }
  if (app.isPackaged) {
    return path.dirname(app.getPath('exe'));
  }
  return app.getAppPath();
}

function getDataFilePath() {
  return path.join(getDataDir(), 'tasks.json');
}

function loadData() {
  const filePath = getDataFilePath();
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
      throw new Error('Invalid tasks.json format');
    }
    return {
      ...parsed,
      missedTasks: Array.isArray(parsed.missedTasks) ? parsed.missedTasks : []
    };
  } catch (err) {
    console.error('Failed to load tasks.json:', err);
    if (!(err instanceof SyntaxError) && err.message !== 'Invalid tasks.json format') throw err;
    try {
      const backupPath = `${filePath}.corrupt.${Date.now()}.bak`;
      fs.renameSync(filePath, backupPath);
    } catch (renameErr) {
      console.error('Failed to backup corrupt tasks.json:', renameErr);
      throw renameErr;
    }
    return null;
  }
}

function saveData(data) {
  const filePath = getDataFilePath();
  const tmpPath = `${filePath}.tmp`;
  const json = JSON.stringify(data, null, 2);
  try {
    if (isStore) fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(tmpPath, json, 'utf8');
    try {
      fs.renameSync(tmpPath, filePath);
    } catch (_renameErr) {
      fs.writeFileSync(filePath, json, 'utf8');
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch (_unlinkErr) {
          // ignore cleanup error
        }
      }
    }
    return { ok: true, path: filePath };
  } catch (err) {
    console.error('Failed to save tasks.json:', err);
    if (fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath);
      } catch (_unlinkErr) {
        // ignore cleanup error
      }
    }
    return { ok: false, error: err.message };
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    title: "TASK SCHEDULER", // 窓のタイトル
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    // autoHideMenuBar: true, // メニューバーを隠すだけ（Altキーで再表示）にしたい場合はこれ
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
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
  ipcMain.handle('task-storage:load', () => {
    const saved = loadData();
    if (saved !== null) return saved;
    const defaults = isStore ? [] : JSON.parse(
      fs.readFileSync(path.join(__dirname, 'personal-defaults.json'), 'utf8')
    );
    return { defaults };
  });
  ipcMain.handle('task-storage:save', (_event, data) => saveData(data));

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});