<p align="center">
  <img src="assets/icon.png" width="112" height="112" alt="FloatView 深空金属 F 图标">
</p>

<h1 align="center">FloatView 浮窗浏览器</h1>

<p align="center"><a href="https://github.com/Hanabi0725/FloatView/releases/latest">下载 Windows x64 便携版</a></p>

一款面向 Windows x64 的单页置顶浏览器。看视频时，按 **0** 进入沉浸模式。鼠标移入小窗后，画面淡出，点击和滚轮穿透到下方应用。再按一次 **0** 恢复操作。

本项目使用 **GPT-6.3Astra** 辅助开发。

## 使用

双击运行便携版 EXE。拖动工具栏左侧的点阵移动窗口，拖动边缘调整大小。在地址栏输入网址或搜索词。右键单击托盘图标可以恢复普通浏览。

| 默认按键 | 功能 |
| --- | --- |
| 数字 1 左边的反引号键（无需 Shift） | 播放或暂停网页视频 |
| 主键盘 0 | 切换沉浸模式 |
| Alt + Shift + T | 切换置顶 |
| Alt + Shift + H | 显示或隐藏窗口 |

快捷键全局生效，会占用其他应用中的相同按键。经常输入数字时，建议在设置中改用组合键。设置中也可以调整移入时的不透明度。

沉浸模式会尝试按视频比例调整窗口并隐藏页面导航。不同网站的播放器结构、嵌入方式和字幕实现可能影响效果。便携版无需安装，浏览数据、登录状态和窗口设置仍会保存在 Windows 用户资料目录中。

## 本地开发

在 Windows x64 上使用 Node.js 24 和 npm。在项目根目录运行以下命令。

~~~powershell
npm ci
npm start
~~~

- 运行前退出其他 FloatView 实例，避免快捷键冲突。
- 使用 npm test 在桌面环境测试视频适配、导航栏隐藏及退出恢复。测试资料位于 tests/profile。
- 使用 npm run build 生成 dist/FloatView-版本号.exe。文件名自动读取 package.json 中的版本号。
- 发布时将便携版 EXE 作为 GitHub Release 附件单独上传。源码仓库忽略依赖、构建产物和本机浏览资料。

## 项目结构

- src/ 包含 Electron 主进程、预加载脚本和工具栏界面。
- assets/ 包含应用图标及原始 PNG。
- tests/ 包含视频、拖动、置顶与快捷键测试。部分 PowerShell 脚本会移动鼠标或发送按键，请在空闲的测试桌面运行。
