# 血源诅咒存档编辑器

> **中文汉化版**：本版本仅汉化用户可见界面文案与说明文档，代码逻辑、存档解析、游戏数据键与运行时接缝与原版完全一致。本次汉化改动由 **WorkBuddy AI** 完成。原项目：[Argagaes/bloodborne-save-editor-tool](https://github.com/Argagaes/bloodborne-save-editor-tool)。

打开已解密的《血源诅咒》角色存档（例如 `userdata0000`），即可在同一会话中编辑猎人属性、背包、仓库、血宝石、卡里尔符文、首领状态、角色设置与六座圣杯祭坛。**修改记录**、**撤销**、**重做**与**下载存档**覆盖所有分区。存档数据始终仅保存在本机，不会上传。

可使用 **下载原始备份** 在替换存档前保留副本；**使用示例存档** 可打开内置的公开测试样本。

## 下载与运行

从 [Releases](https://github.com/Argagaes/bloodborne-save-editor-tool/releases) 下载最新版本。

- **Windows：** 下载 `.exe` 后直接运行，无需安装；需要 WebView2 运行时。
- **Linux：** 下载 `.AppImage`，在文件属性中赋予可执行权限后运行；也可在终端执行 `chmod +x <文件名>.AppImage` 再执行 `./<文件名>.AppImage`。部分 Linux 系统需要 FUSE 才能运行 AppImage。

打开已解密的角色存档，完成编辑后下载修改后的文件。替换存档前请务必备份。

## 本地运行

在本目录使用 Node.js 22.12 或更高版本：

```powershell
npm ci
npm run dev
```

运行 `npm test` 可检查编辑器逻辑。若将 Noxde 的原仓库与本目录并列检出为 `bb-save-editor`，还会执行额外的兼容性测试。

## 桌面构建

安装 Tauri 依赖后运行 `npm run desktop -- build`。GitHub Actions 会从同一份源码发布便携版 Windows 可执行文件与 Linux AppImage。

## 致谢

独立编辑器、工具集成、灯台与捷径功能由 **Argagaes** 开发。

- [Noxde’s Bloodborne Save Editor](https://github.com/Noxde/Bloodborne-save-editor) 是存档编辑功能的基础，并提供示例存档。
- [Noxde’s Chalice Dungeon catalog](https://gist.github.com/Noxde/a29f699f4175bf315d9bd4baeebefb66) 提供“圣杯祭坛”使用的地牢记录。
- [The Tomb Prospectors Discord](https://discord.com/invite/Ax6YByr) 提供圣杯地牢、血宝石与数据挖掘研究成果。
- [Yharnam Together](https://github.com/Amanises-Yharnam-Together/BBSC-Yharnam-Together) 提供捷径地图使用的地图渲染器与地图数据。

中文界面文案、展示层翻译字典（`src/zh-dict.js`）及本 README 的汉化由 **WorkBuddy AI** 完成；存档解析、游戏数据键与运行时逻辑保持原样。

编辑器代码采用 [GPL-3.0](LICENSE) 许可。第三方素材归各自权利人所有并适用其原有条款。
