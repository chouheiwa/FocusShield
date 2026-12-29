# FocusShield

阻止网页对焦点和全屏状态的入侵检测，提供更加平静的浏览体验。

## 功能特性

- 🛡️ **焦点检测拦截器**：阻止网页检测窗口失焦、页面隐藏、鼠标离开等状态
- 🖥️ **全屏检测拦截器**：屏蔽网页对全屏模式状态的检测，不影响全屏功能本身
- ⚙️ **可配置管理**：使用 React 构建的配置中心，精确控制拦截器的启用网站
- 🚀 **快速切换**：弹出框界面一键为当前网站启用/禁用功能
- ⏱️ **提前注入**：通过 `document_start` 在主世界注入，先于网页脚本执行

## 安装说明

### 1. 克隆项目

```bash
git clone <repository-url>
cd FocusShield
```

### 2. 安装依赖

```bash
npm install
```

### 3. 构建项目

```bash
npm run build
```

构建完成后，会在 `dist` 目录生成编译后的文件。

### 4. 加载到 Chrome

1. 打开 Chrome 浏览器，访问 `chrome://extensions/`
2. 开启右上角的"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 `FocusShield` 项目根目录

也可以从 GitHub Releases 下载打包好的 `focus-shield.zip`，解压后加载。

## 使用方法

### 方法一：使用弹出框快速添加

1. 访问需要启用拦截器的网站
2. 点击浏览器工具栏中的 FocusShield 图标
3. 在弹出框中开启所需的拦截器
4. 页面将自动刷新以应用更改

### 方法二：在配置中心管理

1. 右键点击 FocusShield 图标，选择"选项"
2. 或者在弹出框中点击"打开配置中心"
3. 选择要配置的拦截器标签页
4. 输入网址并添加到列表中

### 网址格式说明

- **简单格式**：`example.com` (自动转换为 `*://*.example.com/*`)
- **精确格式**：`https://example.com/*`
- **通配符格式**：`*://example.com/*`

## 开发说明

### 项目结构

```
FocusShield/
├── background.js                        # 后台服务工作者，注册/更新拦截脚本
├── manifest.json                        # 扩展配置文件
├── common/                              # 拦截器脚本
│   ├── focus-detection-blocker.js       # 焦点检测拦截器
│   └── fullscreen-detection-blocker.js  # 全屏检测拦截器
├── src/                                 # React + TypeScript 源代码
│   ├── options.tsx                      # 配置中心页面
│   ├── options.css                      # 配置中心样式
│   ├── popup.tsx                        # 弹出框页面
│   ├── popup.css                        # 弹出框样式
│   ├── config.ts                        # 配置管理工具
│   └── types.ts                         # TypeScript 类型定义
├── options.html                         # 配置中心 HTML（源文件）
├── popup.html                           # 弹出框 HTML（源文件）
├── dist/                                # 构建输出目录
├── .github/workflows/                   # CI 与 Release 工作流
├── package.json                         # NPM 配置
├── tsconfig.json                        # TypeScript 配置
└── vite.config.ts                       # Vite 配置
```

### 开发模式

```bash
npm run dev        # 监听文件修改并自动构建
npm run type-check # 仅类型检查
npm run zip        # 打包 extension.zip
```

### 技术栈

- React 19
- TypeScript 7
- Vite 8
- Chrome Extension Manifest V3
- Chrome Storage API
- Chrome Scripting API

## 工作原理

### 提前注册脚本注入

1. 用户在配置中心或弹出框中添加网站
2. 配置保存到 Chrome Storage
3. 后台服务用 `chrome.scripting.registerContentScripts` 注册拦截脚本，匹配配置的网站
4. 脚本在 `document_start` 以 `MAIN` 世界注入，先于网页自己的脚本运行
5. 配置变化时，后台自动更新或注销已注册脚本

### 拦截机制

#### 焦点检测拦截器

- 拦截 `window.onblur`、`window.onfocus` 等属性赋值
- 阻止 `window` 上的 `blur`、`focus` 事件监听器
- 阻止 `document` 上的 `visibilitychange`、`webkitvisibilitychange` 事件监听器
- 阻止 `window`、`document`、`body` 上的 `mouseleave`、`mouseout` 事件监听器
- 强制 `document.hidden`、`document.webkitHidden` 返回 `false`
- 强制 `document.visibilityState`、`document.webkitVisibilityState` 返回 `'visible'`
- 强制 `document.hasFocus()` 返回 `true`

#### 全屏检测拦截器

- 拦截 `fullscreenElement`、`fullscreen`、`fullscreenEnabled` 及浏览器前缀属性
- 阻止 `fullscreenchange`、`fullscreenerror` 及浏览器前缀事件的监听器
- 拦截对应的 `onfullscreenchange` 等属性赋值
- 不影响全屏功能的正常使用

## 注意事项

1. 启用或禁用拦截器后需要刷新页面
2. 某些网站可能使用多种检测方式，如遇问题请反馈
3. 在特殊页面（如 chrome:// 协议）无法注入脚本

## 持续集成与发布

- CI 在推送到 `main` 和 Pull Request 时执行类型检查、构建和打包，并上传扩展压缩包。
- Release 工作流在推送到 `main` 后，用 `manifest.json` 的版本号创建或更新 GitHub Release，并附带 `focus-shield.zip`。
- Dependabot 每周检查 npm 依赖和 GitHub Actions 更新。

## License

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！
