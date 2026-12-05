# 站点源码

`src/` 是 Next.js 应用代码。跨目录导入可用 `@/`，由根目录的 [`jsconfig.json`](../jsconfig.json) 映射到 `src/`。

| 目录 | 职责 |
| --- | --- |
| [`app/`](app/) | App Router 路由、公共布局、404 页面和全局样式 |
| [`components/`](components/) | 顶栏、博客目录、外观设置、Markdown 正文和带行号的代码块 |
| [`lib/`](lib/) | 内容图、文件头注册表、文章正文分析和通用 Markdown 管线 |
| [`themes/`](themes/) | 主题注册、配色、元数据解析和访客偏好 |

`lib/` 按职责分成四个目录：

- [`content/`](lib/content/)：文件发现、读取、slug 规则、排序和页面图，入口是 [`index.js`](lib/content/index.js)。
- [`metadata/`](lib/metadata/)：`home.md`、专栏 `index.md` 和文章共用的文件头 schema 与四步运行时管道（存在性 → 格式 → 解析 → 后处理）。
- [`post/`](lib/post/)：文章正文分析（标题锚点、附件引用、代码高亮）和文章模型，入口是 [`index.js`](lib/post/index.js)。
- [`markdown/`](lib/markdown/)：与页面类型无关的 remark 管线，入口是 [`syntax.js`](lib/markdown/syntax.js)。

## 内容与路由

- [`lib/content/index.js`](lib/content/index.js) 从仓库根目录读取 `markdown-blog/`，解析 YAML 文件头。字段定义、页面适用范围和默认值集中在 [`lib/metadata/fields.js`](lib/metadata/fields.js)；`scan.js`、`source.js`、`sort.js` 分别负责目录扫描、读取与排序。`home.md` 对应 `/`，`<专栏>/index.md` 对应 `/<专栏>/`，专栏 `posts/` 下的 `<文章>.md` 或 `<文章>/index.md` 都对应 `/<专栏>/<文章>/`。
- `app/[[...segments]]/page.jsx` 在构建时生成这些路径。只要 `home.md` 有效，即使没有专栏或文章也能导出。各页面的展示组件在同目录的 `_components/` 下。
- 文章正文中的 `./assets/` 或 `assets/` 引用在渲染时校验，附件随后由[构建脚本](../scripts/README.md)复制到文章页旁边。

## 阅读布局与 Markdown

- 阅读布局参考 [Starlight](https://starlight.astro.build/)，按钮和开关参考 [Vercel Geist](https://vercel.com/geist/introduction)，主题下拉参考 [shadcn/ui Native Select](https://ui.shadcn.com/docs/components/native-select)。不引入组件库，保留原生下拉、开关和折叠面板的键盘交互。
- 顶栏右侧的「外观」面板集中放置主题选项。桌面在左侧常驻博客目录、右侧常驻本页目录；平板把博客目录收进顶栏左侧按钮，保留右侧本页目录；手机通过顶栏按钮和右上角悬浮按钮分别打开两个目录。控件圆角、面板和焦点样式在 [`app/globals.css`](app/globals.css) 统一维护。
- [`lib/post/body/headings.js`](lib/post/body/headings.js) 从文章正文的顶层二至六级标题生成嵌套目录和唯一锚点。目录和 Markdown 渲染使用同一套规则；通用的 GFM 管线在 [`lib/markdown/syntax.js`](lib/markdown/syntax.js)。
- [`components/MarkdownBody.jsx`](components/MarkdownBody.jsx) 处理 GFM 和正文渲染，原始 HTML 按文本显示。全站字体在 [`app/globals.css`](app/globals.css) 统一设置；正文使用带中文回退的系统无衬线字体，代码和行号使用等宽字体，不下载网络字体。

## 文章代码高亮

在文章的 Markdown 代码围栏后标注语言，例如 `rust`、`js`、`bash`。`.proto` 内容可以使用 `proto` 或 `protobuf`：

````markdown
```proto
syntax = "proto3";

message Greeting {
  string text = 1;
}
```
````

[`lib/post/body/code.js`](lib/post/body/code.js) 在构建时用 Shiki 生成 GitHub Light / Dark 两套颜色。[`NumberedCodeBlock.jsx`](components/NumberedCodeBlock.jsx) 保留行号、缩进和空行；未标注或不支持的语言以纯文本显示，行号仍保留。两套配色支持相同的 [Shiki 语言和别名](https://shiki.style/languages)。

右上角调色盘里的「代码块主题」可独立选择 GitHub Light 或 GitHub Dark。默认跟随站点主题：VitePress Light 和 Rust Book 使用 GitHub Light，Starlight Dark 使用 GitHub Dark。切换配色只需要 CSS，高亮引擎不会发送到浏览器。

高亮仅用于文章代码块，不影响行内代码，也不会读取 `.proto` 等附件并将其嵌入正文。

## 主题与偏好

- [`themes/theme-registry.js`](themes/theme-registry.js) 定义站点主题 ID、显示名称和下拉分组。[`themes/palettes.css`](themes/palettes.css) 定义全站配色和 `color-scheme`。代码块默认继承站点的 `color-scheme`，显式选择代码块主题时只覆盖代码块本身。
- [`themes/theme-metadata.js`](themes/theme-metadata.js) 解析文章相对专栏的推荐主题继承。`theme` 字段本身的校验在元数据注册表，文件头字段和示例见[博客写作指南](https://github.com/Nephren-RuqInsania/Nephren-RuqInsania.github.io/blob/markdown-blog/markdown-blog/README.md)。
- [`themes/appearance.js`](themes/appearance.js) 提供默认偏好和首屏恢复脚本。初始开启跟随，备用主题为 VitePress Light；关闭跟随后，全站使用访客所选主题。访客的设置保存在浏览器中，页面推荐不会改写它。

## 测试

在仓库根目录运行 `npm test`，检查文章元数据、标题锚点、代码高亮（包括 `proto` / `protobuf`）、主题元数据和偏好恢复。单元测试不需要博客内容；检查布局与配色时，请在包含有效 `markdown-blog/home.md` 的分支上[构建并预览](../docs/maintenance.md#本地构建与预览)。
