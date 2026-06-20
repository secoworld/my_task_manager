const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, screen, Notification, globalShortcut, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

if (process.platform === 'win32') {
  app.setAppUserModelId('com.taskmanager.app');
}

let mainWindow;
let widgetWindow;
let tray;
let isQuitting = false;

const appDataPath = path.join(__dirname, 'data');
const dataFilePath = path.join(appDataPath, 'tasks.json');
const settingsPath = path.join(appDataPath, 'settings.json');
const iconPath = path.join(__dirname, 'icon.png');

let settings = {
  theme: 'light',
  autoStart: false,
  widgetOpacity: 0.85,
  widgetTopMost: true,
  widgetShowDone: false
};

function ensureDataDir() {
  if (!fs.existsSync(appDataPath)) {
    fs.mkdirSync(appDataPath, { recursive: true });
  }
}

function loadSettings() {
  try {
    ensureDataDir();
    if (fs.existsSync(settingsPath)) {
      settings = { ...settings, ...JSON.parse(fs.readFileSync(settingsPath, 'utf8')) };
    }
  } catch (e) {
    console.error('加载设置失败:', e);
  }
}

function saveSettings() {
  try {
    ensureDataDir();
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), { encoding: 'utf-8' });
  } catch (e) {
    console.error('保存设置失败:', e);
  }
}

function initDefaultData() {
  try {
    ensureDataDir();
    if (!fs.existsSync(dataFilePath)) {
      const defaultData = {
        tasks: [],
        categories: [
          { id: 'work', name: '工作', color: '#2196F3' },
          { id: 'personal', name: '个人', color: '#4CAF50' },
          { id: 'study', name: '学习', color: '#FF9800' },
          { id: 'other', name: '其他', color: '#9C27B0' }
        ],
        tags: []
      };
      fs.writeFileSync(dataFilePath, JSON.stringify(defaultData, null, 2), { encoding: 'utf-8' });
    }
  } catch (e) {
    console.error('初始化数据失败:', e);
  }
}

function loadData() {
  try {
    const data = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
    if (!data.categories || data.categories.length === 0) {
      data.categories = [
        { id: 'work', name: '工作', color: '#2196F3' },
        { id: 'personal', name: '个人', color: '#4CAF50' },
        { id: 'study', name: '学习', color: '#FF9800' },
        { id: 'other', name: '其他', color: '#9C27B0' }
      ];
    }
    if (!data.tags) data.tags = [];
    return data;
  } catch (e) {
    return { tasks: [], categories: [
      { id: 'work', name: '工作', color: '#2196F3' },
      { id: 'personal', name: '个人', color: '#4CAF50' },
      { id: 'study', name: '学习', color: '#FF9800' },
      { id: 'other', name: '其他', color: '#9C27B0' }
    ], tags: [] };
  }
}

function saveData(data) {
  try {
    ensureDataDir();
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), { encoding: 'utf-8' });
  } catch (e) {
    console.error('保存数据失败:', e);
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    minWidth: 800,
    minHeight: 550,
    frame: true,
    title: '任务管理器',
    backgroundColor: settings.theme === 'dark' ? '#1a1a2e' : '#f5f7fa',
    icon: iconPath,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile('index.html');
  mainWindow.setMenuBarVisibility(false);

  mainWindow.once('ready-to-show', () => {
    if (fs.existsSync(iconPath)) {
      mainWindow.setIcon(iconPath);
    }
    mainWindow.show();
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

function createWidgetWindow() {
  if (widgetWindow) {
    widgetWindow.show();
    return;
  }
  
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  widgetWindow = new BrowserWindow({
    width: 280,
    height: 480,
    x: width - 300,
    y: height - 500,
    frame: false,
    transparent: true,
    alwaysOnTop: settings.widgetTopMost,
    resizable: true,
    skipTaskbar: true,
    hasShadow: false,
    icon: iconPath,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  widgetWindow.loadFile('widget.html');
  widgetWindow.setVisibleOnAllWorkspaces(true);
  widgetWindow.setOpacity(settings.widgetOpacity);
  widgetWindow.setAlwaysOnTop(settings.widgetTopMost, settings.widgetTopMost ? 'floating' : 'normal');
}

function createTray() {
  let trayIcon = nativeImage.createEmpty();
  try {
    if (fs.existsSync(iconPath)) {
      const img = nativeImage.createFromPath(iconPath);
      if (!img.isEmpty()) {
        trayIcon = img;
        if (process.platform === 'win32') {
          trayIcon = trayIcon.resize({ width: 16, height: 16 });
        }
      }
    }
  } catch (e) {
    console.error('加载托盘图标失败:', e);
  }
  
  try {
    tray = new Tray(trayIcon);
    
    const contextMenu = Menu.buildFromTemplate([
      {
        label: '显示主窗口',
        click: () => {
          mainWindow.show();
          mainWindow.focus();
        }
      },
      {
        label: '快速添加任务',
        accelerator: 'Ctrl+Shift+N',
        click: () => {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('show-add-task');
        }
      },
      {
        label: '显示/隐藏桌面插件',
        accelerator: 'Ctrl+Shift+W',
        click: () => {
          if (widgetWindow && widgetWindow.isVisible()) {
            widgetWindow.hide();
          } else {
            createWidgetWindow();
          }
        }
      },
      { type: 'separator' },
      {
        label: '开机自启动',
        type: 'checkbox',
        checked: settings.autoStart,
        click: (menuItem) => {
          settings.autoStart = menuItem.checked;
          app.setLoginItemSettings({
            openAtLogin: settings.autoStart,
            path: process.execPath
          });
          saveSettings();
        }
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]);

    tray.setToolTip('任务管理器');
    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
      if (mainWindow && mainWindow.isVisible()) {
        mainWindow.hide();
      } else if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (e) {
    console.error('创建托盘失败:', e);
  }
}

function registerGlobalShortcuts() {
  try {
    globalShortcut.unregisterAll();
    globalShortcut.register('CommandOrControl+Shift+N', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('show-add-task');
      }
    });
    
    globalShortcut.register('CommandOrControl+Shift+W', () => {
      if (widgetWindow && widgetWindow.isVisible()) {
        widgetWindow.hide();
      } else {
        createWidgetWindow();
      }
    });
  } catch (e) {
    console.error('注册快捷键失败:', e);
  }
}

function resetRepeatingTask(task, now) {
  task.status = 'todo';
  task.reminded = false;
  
  if (task.dueDate) {
    let due = new Date(task.dueDate);
    switch (task.repeat) {
      case 'daily':
        while (due <= now) due.setDate(due.getDate() + 1);
        break;
      case 'weekly':
        while (due <= now) due.setDate(due.getDate() + 7);
        break;
      case 'monthly':
        while (due <= now) due.setMonth(due.getMonth() + 1);
        break;
      case 'weekdays':
        do {
          due.setDate(due.getDate() + 1);
        } while (due.getDay() === 0 || due.getDay() === 6);
        break;
    }
    task.dueDate = due.toISOString();
  }
  
  if (task.remindTime) {
    let remind = new Date(task.remindTime);
    switch (task.repeat) {
      case 'daily':
        while (remind <= now) remind.setDate(remind.getDate() + 1);
        break;
      case 'weekly':
        while (remind <= now) remind.setDate(remind.getDate() + 7);
        break;
      case 'monthly':
        while (remind <= now) remind.setMonth(remind.getMonth() + 1);
        break;
      case 'weekdays':
        do {
          remind.setDate(remind.getDate() + 1);
        } while (remind.getDay() === 0 || remind.getDay() === 6);
        break;
    }
    task.remindTime = remind.toISOString();
  }
  
  task.updatedAt = now.toISOString();
}

function ensureIconExists() {
  return new Promise((resolve) => {
    if (fs.existsSync(iconPath)) {
      try {
        const img = nativeImage.createFromPath(iconPath);
        if (!img.isEmpty()) {
          resolve();
          return;
        }
      } catch (e) {}
    }
    
    try {
      const svgContent = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8');
      const iconWin = new BrowserWindow({
        width: 256,
        height: 256,
        show: false,
        webPreferences: { offscreen: true, sandbox: false }
      });
      
      let resolved = false;
      const timeout = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          try { iconWin.close(); } catch (e) {}
          resolve();
        }
      }, 3000);
      
      iconWin.webContents.on('did-finish-load', async () => {
        try {
          await new Promise(r => setTimeout(r, 300));
          const image = await iconWin.webContents.capturePage();
          fs.writeFileSync(iconPath, image.toPNG());
          clearTimeout(timeout);
          if (!resolved) {
            resolved = true;
            iconWin.close();
            resolve();
          }
        } catch (e) {
          console.error('生成图标失败:', e);
          clearTimeout(timeout);
          if (!resolved) {
            resolved = true;
            iconWin.close();
            resolve();
          }
        }
      });
      
      iconWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`
        <!DOCTYPE html>
        <html>
        <head><style>body{margin:0;padding:0;overflow:hidden;background:transparent;}</style></head>
        <body>
          <img src="data:image/svg+xml;base64,${Buffer.from(svgContent).toString('base64')}" style="width:256px;height:256px;display:block;"/>
        </body>
        </html>
      `)).catch(e => {
        console.error('加载图标页面失败:', e);
        clearTimeout(timeout);
        if (!resolved) {
          resolved = true;
          resolve();
        }
      });
    } catch (e) {
      console.error('创建图标窗口失败:', e);
      resolve();
    }
  });
}

app.whenReady().then(async () => {
  loadSettings();
  initDefaultData();
  
  await ensureIconExists();
  
  createMainWindow();
  createWidgetWindow();
  createTray();
  registerGlobalShortcuts();

  try {
    app.setLoginItemSettings({
      openAtLogin: settings.autoStart,
      path: process.execPath
    });
  } catch (e) {}

  if (widgetWindow) {
    widgetWindow.hide();
  }

  setInterval(() => {
    try {
      const data = loadData();
      const now = new Date();
      let hasUpdate = false;
      
      data.tasks.forEach(task => {
        if (task.status !== 'done' && !task.reminded && task.remindTime) {
          const remindTime = new Date(task.remindTime);
          if (now >= remindTime) {
            task.reminded = true;
            hasUpdate = true;
            
            try {
              if (Notification.isSupported()) {
                new Notification({
                  title: '⏰ 任务提醒',
                  body: task.title,
                  silent: false
                }).show();
              }
            } catch (e) {}
            
            if (mainWindow && !mainWindow.isVisible()) {
              mainWindow.showInactive();
            }
            if (mainWindow) mainWindow.webContents.send('task-reminder', task);
            if (widgetWindow) widgetWindow.webContents.send('task-reminder', task);
          }
        }
        
        if (task.status === 'done' && task.repeat && task.repeat !== 'none') {
          let shouldReset = false;
          if (task.dueDate) {
            const due = new Date(task.dueDate);
            if (now > due) shouldReset = true;
          }
          if (shouldReset) {
            resetRepeatingTask(task, now);
            hasUpdate = true;
          }
        }
      });
      
      if (hasUpdate) {
        saveData(data);
        if (mainWindow) mainWindow.webContents.send('data-updated');
        if (widgetWindow) widgetWindow.webContents.send('data-updated');
      }
    } catch (e) {
      console.error('检查提醒失败:', e);
    }
  }, 15000);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});

ipcMain.on('get-data', (event) => {
  event.returnValue = loadData();
});

ipcMain.on('get-settings', (event) => {
  event.returnValue = settings;
});

ipcMain.on('save-data', (event, data) => {
  saveData(data);
  if (mainWindow) mainWindow.webContents.send('data-updated');
  if (widgetWindow) widgetWindow.webContents.send('data-updated');
  event.returnValue = true;
});

ipcMain.on('save-settings', (event, newSettings) => {
  settings = { ...settings, ...newSettings };
  saveSettings();
  event.returnValue = true;
});

ipcMain.on('toggle-widget', () => {
  if (widgetWindow && widgetWindow.isVisible()) {
    widgetWindow.hide();
  } else {
    createWidgetWindow();
  }
});

ipcMain.on('show-main', () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }
});

ipcMain.on('hide-widget', () => {
  if (widgetWindow) {
    widgetWindow.hide();
  }
});

ipcMain.on('widget-set-opacity', (event, opacity) => {
  settings.widgetOpacity = opacity;
  if (widgetWindow) {
    widgetWindow.setOpacity(opacity);
  }
  saveSettings();
});

ipcMain.on('widget-set-topmost', (event, topmost) => {
  settings.widgetTopMost = topmost;
  if (widgetWindow) {
    widgetWindow.setAlwaysOnTop(topmost, topmost ? 'floating' : 'normal');
  }
  saveSettings();
});

ipcMain.on('widget-add-task', () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
    setTimeout(() => {
      mainWindow.webContents.send('show-add-task');
    }, 200);
  }
});

ipcMain.on('export-data', (event) => {
  try {
    const result = dialog.showSaveDialogSync(mainWindow, {
      title: '导出数据',
      defaultPath: `task-manager-backup-${new Date().toISOString().split('T')[0]}.json`,
      filters: [{ name: 'JSON文件', extensions: ['json'] }]
    });
    if (result) {
      const data = loadData();
      fs.writeFileSync(result, JSON.stringify(data, null, 2));
      event.returnValue = true;
    } else {
      event.returnValue = false;
    }
  } catch (e) {
    event.returnValue = false;
  }
});

ipcMain.on('import-data', (event) => {
  try {
    const result = dialog.showOpenDialogSync(mainWindow, {
      title: '导入数据',
      filters: [{ name: 'JSON文件', extensions: ['json'] }],
      properties: ['openFile']
    });
    if (result && result[0]) {
      const imported = JSON.parse(fs.readFileSync(result[0], 'utf8'));
      if (imported.tasks && imported.categories) {
        event.returnValue = imported;
        return;
      }
    }
  } catch (e) {}
  event.returnValue = null;
});

ipcMain.on('open-data-folder', () => {
  shell.openPath(appDataPath);
});
