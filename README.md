<p align="center">
  <img src="./assets/icon.png" alt="Joplin DeepSeek Assistant" width="128" style="image-rendering: pixelated;" />
</p>

<h1 align="center">Joplin DeepSeek Assistant (Mobile Android &amp; Desktop)</h1>

<p align="center">
  一个专为 <strong>Joplin Mobile (Android 3.x)</strong> 与 <strong>Joplin Desktop</strong> 打造的轻量级 DeepSeek 鲸鱼娘对话插件。<br/>
  <strong>零第三方运行时依赖、纯明文源码、极易审计</strong>，直连官方 DeepSeek API（默认 <code>deepseek-flash</code>），支持 <strong>DeepSeek 官方联网搜索</strong> 与完整笔记 <strong>增删查改</strong>。
</p>

## v1.2.0 核心特性

- **开箱即用**：只需填写官方 DeepSeek API Key，默认使用 `deepseek-flash` 且**默认开启深度思考模式（Thinking）**；顶栏一键切换 `✦ Flash / V4 Pro`，左下角 `+` 悬浮托盘一键开关 `🌐 联网` 与 `✦ 深度思考`。
- **真实 `dsh-Go` 雾蓝玻璃（Mist Glass）UI**：
  - 浅色 **晨雾蓝**（`#EBF1FE → #F6F7FC`）与深色 **深海石板**（`#1D222C → #1B1C23`）双主题，自动跟随 Joplin 亮暗色或手动切换。
  - 无整条色带的悬浮毛玻璃顶栏、56px 同心圆角悬浮输入条、36px 8-bit 像素鲸鱼娘实时活动计时胶囊，以及无边框编辑部级消息排版与回合脚注。
- **DeepSeek 官方联网搜索**：原生接入官方 `deepseek_web_search` 与 `deepseek_read_url`，与本地 Joplin 笔记工具无缝协同。
- **富文本与学术渲染**：
  - 完整 **Markdown 表格** 渲染（支持对齐与移动端横向滚动）
  - **代码块一键复制**（兼容 Android WebView 剪贴板回退）
  - **离线 LaTeX 数学公式渲染**（支持 `$...$` 行内与 `$$...$$` 块级公式，System Prompt 强制模型全部使用美元符号包裹公式）
- **完整的笔记 CRUD 工具集**：
  - 浏览与搜索：查看笔记本目录树、按关键词查找笔记本、列出笔记本内容、FTS 全文搜索、读取当前笔记或指定笔记。
  - 创建与编辑：新建笔记本、新建 Markdown 笔记、修改标题/正文、**无损追加内容 (`append_body`)**、批量移动笔记、增删标签。
  - 安全删除保护：默认开启**删除前二次确认**，模型不会在未经你确认的情况下删除笔记或笔记本。
- **隐私与安全透明**：
  - 无任何混淆、无第三方分析、无外链 CDN；所有网络请求仅直连 `https://api.deepseek.com/chat/completions`（或你自定义的 Base URL）。
  - 所有笔记读写均通过 Joplin 官方 `joplin.data` API 完成，直接复用 Joplin 自带的同步机制（WebDAV / Joplin Cloud / OneDrive 等）。

## 安装方法

### 方法一：直接下载 `.jpl` 安装（推荐）

1. 从 [Releases](https://github.com/x66ccff/joplin-deepseek-assistant/releases) 或本仓库 `publish/com.x66ccff.joplin.deepseek-assistant.jpl` 获取插件包。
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

## 测试

```bash
# 前端表格 / 代码复制 / 离线 LaTeX 公式渲染单元测试
node test_render.js

# 真实 DeepSeek Flash API 多轮工具调用端到端测试
DEEPSEEK_API_KEY="sk-your-key" node test_e2e.js
```

## License

[MIT + NO CLAUDE (MITNC-1.0)](./LICENSE)
