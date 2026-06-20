# 任务管理器 (Task Manager)

一款美观、功能完善的 Windows 桌面任务管理应用，基于 Electron 框架开发。支持任务管理、分类标签、周期性任务、定时提醒、桌面悬浮插件等功能，界面采用现代毛玻璃设计风格。

![Electron](https://img.shields.io/badge/Electron-47848F?style=flat-square&logo=electron&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![Platform](https://img.shields.io/badge/Platform-Windows-0078D6?style=flat-square&logo=windows&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## ✨ 功能特性

### 📋 核心任务管理
- ✅ 任务增删改查（CRUD）
- 🔄 任务状态流转：待办 → 进行中 → 已完成
- 🏷️ 任务分类管理（自定义分类与颜色）
- ⚡ 三级优先级标记（普通/重要/紧急）
- 📝 任务描述与备注

### 🔄 周期性任务
- 📅 支持多种重复模式：不重复 / 每天 / 每周 / 每月 / 工作日
- 🔁 任务完成后自动重置到下一个周期
- ⏰ 截止时间和提醒时间自动顺延

### ⏰ 定时提醒
- 🔔 系统通知提醒
- ⏱️ 自定义提醒时间
- 💡 提醒后自动标记已提醒，避免重复打扰

### 🖥️ 桌面悬浮插件
- 🪟 毛玻璃透明效果（backdrop-filter）
- 📌 自由置顶/取消置顶
- 👁️ 透明度滑块调节（30%-100%）
- 🌓 自动跟随主题切换（亮色/暗色）
- 📅 按时间智能分组（逾期/今天/明天/本周/以后/未安排/已完成）
- 📂 分组折叠/展开，状态自动保存
- ✅ 快捷操作：点击勾选完成、双击切换状态
- ➕ 快速添加任务按钮
- 🎨 分类和优先级标签可视化
- 🔴 逾期任务高亮提醒
- 🏠 快捷打开主窗口

### 🔍 搜索与筛选
- 🔎 实时搜索（支持标题和描述）
- 📊 多视图筛选：全部 / 今天 / 即将到期 / 已完成
- 🏷️ 按分类筛选
- 📈 智能排序：状态 → 优先级 → 截止时间 → 创建时间

### 🌓 主题切换
- ☀️ 亮色主题：清爽白色系
- 🌙 暗色主题：深蓝护眼系
- 🔄 一键切换，窗口实时同步
- 💾 主题偏好自动保存

### 💾 数据管理
- 📤 数据导出（JSON备份）
- 📥 数据导入（恢复备份）
- 💿 本地JSON持久化存储
- 📂 一键打开数据目录

### ⌨️ 快捷键
- `Ctrl+Shift+N`：快速添加新任务
- `Ctrl+Shift+W`：显示/隐藏桌面插件
- `Ctrl+N`：主窗口内快速添加任务
- `Esc`：关闭弹窗

### 📊 其他功能
- 📈 实时统计面板（总任务/今日待办/待完成/已完成/紧急逾期）
- 🖱️ 系统托盘支持（最小化到托盘）
- 🚀 开机自启动选项
- 🎯 自定义应用图标

## 🛠️ 技术栈

- **运行时**：[Electron](https://www.electronjs.org/) v38.0.0
- **前端**：原生 HTML5 + CSS3 + JavaScript（无需框架）
- **样式**：CSS 变量 + Backdrop Filter 毛玻璃效果
- **进程通信**：Electron IPC（同步/异步消息）
- **数据存储**：本地 JSON 文件
- **系统集成**：Tray 托盘、Global Shortcut 全局快捷键、Notification 通知

## 📦 安装与启动

### 环境要求
- **Node.js** >= 16.0.0
- **npm** >= 8.0.0
- **操作系统**：Windows 10/11（推荐）

### 开发环境启动

1. **克隆仓库**
```bash
git clone git@github.com:secoworld/my_task_manager.git
cd my_task_manager
```

2. **安装依赖**
```bash
npm install
```

> ⚠️ **注意**：如果 Electron 下载缓慢，可以设置国内镜像：
> ```bash
> npm config set electron_mirror https://npmmirror.com/mirrors/electron/
> npm install
> ```

3. **启动应用**
```bash
npm start
```

首次启动时，应用会自动：
- 创建数据目录 `./data/`
- 生成 `tasks.json`（任务数据）和 `settings.json`（设置数据）
- 渲染生成应用图标 `icon.png`
- 创建主窗口和桌面插件窗口

### 打包发布

使用 electron-builder 打包成可执行文件（可根据需要添加到 devDependencies）：

```bash
# 安装 electron-builder
npm install --save-dev electron-builder

# 打包 Windows 版本
npm run build:win
```

打包产物输出到 `dist/` 目录。

## 📁 项目结构

```
go_task_manager/
├── main.js           # Electron 主进程（窗口管理、IPC、托盘、数据读写）
├── index.html        # 主窗口界面
├── renderer.js       # 主窗口渲染进程逻辑
├── style.css         # 主窗口样式
├── widget.html       # 桌面悬浮插件窗口（单文件，含逻辑和样式）
├── icon.svg          # 应用图标（SVG源文件）
├── icon.png          # 自动生成的PNG图标
├── package.json      # 项目配置
├── .gitignore        # Git忽略文件
└── data/             # 用户数据目录（自动创建）
    ├── tasks.json    # 任务数据
    └── settings.json # 应用设置
```

## 🎮 使用说明

### 主窗口操作
1. **添加任务**：点击「+ 添加任务」按钮或按 `Ctrl+N`
2. **编辑任务**：双击任务卡片打开编辑
3. **切换状态**：点击复选框标记完成，或在编辑界面切换状态
4. **删除任务**：点击任务卡片上的删除按钮
5. **搜索任务**：顶部搜索框输入关键词实时搜索
6. **切换视图**：点击顶部视图标签（全部/今天/即将到期/已完成）
7. **分类管理**：点击⚙️菜单 → 分类管理，可添加/编辑/删除分类
8. **数据备份**：点击⚙️菜单 → 导出数据/导入数据
9. **主题切换**：点击右上角🌙按钮切换亮色/暗色主题

### 桌面插件操作
1. **显示/隐藏插件**：按 `Ctrl+Shift+W` 或托盘菜单操作
2. **置顶切换**：点击📌按钮切换是否始终置顶
3. **显示已完成**：点击✅按钮切换是否显示已完成任务
4. **折叠分组**：点击分组标题折叠/展开该时间段任务
5. **标记完成**：点击任务复选框直接标记完成
6. **切换状态**：双击任务卡片循环切换状态
7. **调节透明度**：底部滑块拖动调节窗口透明度
8. **快速添加**：点击「+ 添加任务」按钮打开主窗口添加

## ⚙️ 配置说明

设置文件 `data/settings.json` 结构：

```json
{
  "theme": "light",           // 主题："light" | "dark"
  "autoStart": false,         // 开机自启动
  "widgetOpacity": 0.88,      // 插件透明度 (0.3-1.0)
  "widgetTopMost": true,      // 插件是否置顶
  "widgetShowDone": false,    // 插件是否显示已完成任务
  "widgetCollapsedGroups": {} // 插件分组折叠状态
}
```

## 🔧 常见问题

### Q: 启动时提示 EPERM: operation not permitted？
A: 数据目录权限问题。确保程序对运行目录有读写权限，或以管理员身份运行。

### Q: Electron 下载失败/安装缓慢？
A: 使用国内镜像源安装：
```bash
npm config set electron_mirror https://npmmirror.com/mirrors/electron/
npm install
```

### Q: 任务栏图标没有更新？
A: Windows 有图标缓存，可以尝试：
1. 取消固定旧图标
2. 重启 Windows 资源管理器（任务管理器 → 找到"Windows 资源管理器" → 右键"重新启动"）

### Q: 桌面插件不见了？
A: 按 `Ctrl+Shift+W` 可以快速显示/隐藏插件，或右键托盘图标选择"显示/隐藏桌面插件"。

## 📄 License

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！
