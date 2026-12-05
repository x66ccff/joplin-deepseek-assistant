# Joplin DeepSeek Assistant (Mobile Android & Desktop)

一个专为 **Joplin Mobile (Android 3.x)** 与 **Joplin Desktop** 打造的轻量级 DeepSeek 对话插件。  
**零第三方运行时依赖、纯明文源码、极易审计**，直接调用官方 DeepSeek API（默认 `deepseek-flash`），支持让模型在你的 Joplin 笔记库中进行**增、删、查、改**。

## 特性

- **开箱即用**：只需填写官方 DeepSeek API Key，默认使用 `deepseek-flash`（可在面板右上角 `⚙️` 切换 `deepseek-v4-pro` 或开启/关闭深度思考 Thinking 模式）。
- **原生移动端适配**：支持 Joplin Mobile 3.x（Android），内置移动端友好的聊天气泡与 `⚙️` 设置抽屉（不依赖系统密钥链）。
- **完整的笔记 CRUD 工具集**：
  - 浏览与搜索：查看笔记本目录树、按关键词查找笔记本、列出笔记本内容、FTS 全文搜索笔记、读取当前笔记或指定笔记。
  - 创建与编辑：新建笔记本、新建 Markdown 笔记（支持 KaTeX 数学公式与待办）、修改标题/正文、**无损追加内容 (`append_body`)**、批量移动笔记、增删标签。
  - 安全删除保护：默认开启**删除前二次确认**，模型不会在未经你明确确认的情况下删除笔记或笔记本。
- **隐私与安全透明**：
  - 整个插件仅包含 4 个源码文件（`manifest.json`、`index.js`、`webview.js`、`webview.css`），无任何混淆、无第三方分析、无外链 CDN。
  - 所有网络请求仅直连 `https://api.deepseek.com/chat/completions`（或你自定义的 Base URL）。
  - 所有笔记读写均通过 Joplin 官方 `joplin.data` API 完成，直接复用 Joplin 自带的同步机制（WebDAV / Joplin Cloud / OneDrive 等）。

## 安装方法

### 方法一：直接下载 `.jpl` 安装（推荐）

1. 从 [Releases](https://github.com/x66ccff/joplin-deepseek-assistant/releases) 或本仓库的 `publish/com.x66ccff.joplin.deepseek-assistant.jpl` 获取插件包。
2. **Android 端（Joplin Mobile 3.x）**：
   - 将 `.jpl` 文件发送到手机。
   - 打开 Joplin → **配置（Configuration）** → **插件（Plugins）** → **从文件安装（Install from file）** → 选中 `.jpl` 文件并重启应用。
   - 在笔记界面点击工具栏中的**插件面板按钮**，打开 **DeepSeek** 面板。
3. **Desktop 端**：
   - 工具 → 选项 → 插件 → 齿轮图标 → 从文件安装。
4. 首次打开面板会自动展开设置抽屉，粘贴你的 [DeepSeek 官方 API Key](https://platform.deepseek.com/) 点 **保存设置** 即可开始对话。

### 方法二：自行打包（仅需 Python 3）

```bash
python build_jpl.py
```

会在 `publish/` 目录下生成 `com.x66ccff.joplin.deepseek-assistant.jpl`。

## 端到端测试

使用 Node.js (v18+) 运行本地 Mock Joplin + 真实 DeepSeek API 的多轮工具调用测试：

```bash
DEEPSEEK_API_KEY="sk-your-key" node test_e2e.js
```

## License

[MIT](./LICENSE)
