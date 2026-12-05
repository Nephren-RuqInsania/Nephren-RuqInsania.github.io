# 元数据文件头校验表

字段与默认值由 [`src/lib/metadata/fields.js`](../src/lib/metadata/fields.js) 声明，静态注册检查在 [`schema.js`](../src/lib/metadata/schema.js)，逐篇文章的四步管道在 [`runtime/parser.js`](../src/lib/metadata/runtime/parser.js)。本表描述的是这些模块当前登记的行为，不再散落在读取器和各页面组件中。

- `<file>` 指 `markdown-blog/<专栏>/posts/<文章>.md` 等源文件路径。
- `<page>` 指 `home`、`column`、`post` 三种页面类型。

## 统计摘要

- 字段 8 个：`title` 必填，其余 7 个可选。
- 页面 3 种：首页只接受 `title`；专栏接受 `title`、`theme`；文章接受全部 8 个字段。
- 校验入口 1 个：`metadataParser.parse(page, data, file)`；内部按“存在性 → 格式 → 解析 → 后处理”四步执行。
- 错误消息模板：`<file>: <字段> <原因>`，YAML 解析错误同样带文件名。

## 1. 校验执行顺序

注册顺序即报错优先级：

| 页面 | 字段顺序 |
| --- | --- |
| 首页 | `title` |
| 专栏 | `title` → `theme` |
| 文章 | `title` → `date` → `summary` → `author` → `contact-us` → `sequence` → `visible` → `theme` |

先命中的错误先抛出。例如文章同时缺 `title` 和写了非法 `theme`，报的是 `title`；同时写错 `author` 和 `theme`，报的是 `author`。

## 2. 字段校验总表

| 字段 | 适用页面 | 必填 | 允许值 | 规范化/默认 | 拒绝条件 |
| --- | --- | --- | --- | --- | --- |
| `title` | 首页、专栏、文章 | 是 | 任意字符串 | `trim()`；无默认值 | 缺失、`null`、非字符串、`trim()` 后为空 |
| `date` | 文章 | 否 | YAML 日期对象，或 `YYYY-MM-DD` 纯日期字符串 | 日期对象转 UTC 后取前 10 位；默认 `''` | 其他类型、格式不符、带时间或时区 |
| `summary` | 文章 | 否 | 任意字符串 | `trim()`；默认 `''` | 非字符串 |
| `author` | 文章 | 否 | 字符串 | `trim()`；默认 `''` | 非字符串 |
| `contact-us` | 文章 | 否 | 字符串；仅解析内联 Markdown 链接 | `trim()` 后解析为文本/链接片段数组；默认 `[]` | 非字符串；不可用链接降级为文本 |
| `sequence` | 文章 | 否 | 大于等于 0 的安全整数 | 保留原样；默认 `null`，排序时视为 `+∞` | 非安全整数或小于 0 |
| `visible` | 文章 | 否 | `true` 或 `false` | 保留原样；默认 `true` | 非布尔值 |
| `theme` | 专栏、文章 | 否 | `vitepress-light`、`rust`、`starlight-dark`、`default` | `trim()`；`default` → `vitepress-light`；默认 `null` | 非字符串、空串、未注册值 |

### 缺省规则

- `undefined` 和 `null` 一律视为“未提供”：必填字段报 `is required`，可选字段取默认值。
- 字符串按字段规则 `trim()`；`title` 规范化后仍为空时报 `must not be empty`。
- 数组默认值用工厂函数生成，每次解析得到新数组，页面之间不共享引用。

### 可见性

`visible: false` 只影响发布，不影响校验：文章文件头仍按本表校验，但不会生成静态页面、不会出现在专栏列表和侧栏目录，附件也不会导出。省略或写 `true` 时保持可见。

## 3. 页面类型矩阵

| 字段 | `home.md` | `<专栏>/index.md` | 文章 |
| --- | --- | --- | --- |
| `title` | 必填、生效 | 必填、生效 | 必填、生效 |
| `date` | 不使用 | 不使用 | 可选、生效 |
| `summary` | 不使用 | 不使用 | 可选、生效 |
| `author` | 不使用 | 不使用 | 可选、生效 |
| `contact-us` | 不使用 | 不使用 | 可选、生效 |
| `sequence` | 不使用 | 不使用 | 可选、生效 |
| `visible` | 不使用 | 不使用 | 可选、生效；`false` 时不进入列表、侧栏、静态路由和附件导出 |
| `theme` | 不使用 | 可选、整专栏继承 | 可选、覆盖专栏 |

“不使用”的已注册字段出现在文件头时，默认打印构建告警（`misplaced: 'warn'`），不会中断构建；升级为 `misplaced: 'error'` 后可直接报错。

## 4. 严格度

| 情况 | 默认行为 |
| --- | --- |
| 未注册字段（如拼写错误的 `sumary`） | 构建失败：`<file>: sumary is not a registered metadata field` |
| 已注册但不适用于当前页面（如首页写 `theme`） | 打印告警，字段被忽略 |
| YAML 语法错误 | 构建失败：`<file>: front matter invalid YAML: ...` |

`parse()` 的 `unregistered` 和 `misplaced` 选项可取 `'error'`、`'warn'`、`'ignore'`，便于迁移期逐级收紧。

## 5. 错误消息

| 场景 | 消息 |
| --- | --- |
| 必填字段缺失或为 `null` | `<file>: <字段> is required` |
| `title` 为空 | `<file>: title must not be empty` |
| 文本字段类型错误 | `<file>: <字段> must be text` |
| `date` 格式错误 | `<file>: date must use YYYY-MM-DD` |
| `date` 带时间或时区 | `<file>: date must be a date without time or timezone; quote it as YYYY-MM-DD` |
| `sequence` 越界 | `<file>: sequence must be an integer >= 0` |
| `visible` 类型错误 | `<file>: visible must be a boolean` |
| `theme` 为空 | `<file>: theme must be a non-empty string` |
| `theme` 未注册 | `<file>: theme unknown value "<值>"; choose vitepress-light, rust, starlight-dark, default` |

## 6. 测试覆盖

| 测试文件 | 覆盖内容 |
| --- | --- |
| `src/lib/metadata/schema.test.js` | 静态注册不变量、字段查找、页面投影、`describe()` |
| `src/lib/metadata/runtime/parser.test.js` | 四步管道、默认值、`null` 语义、报错顺序、严格度选项 |
| `src/lib/metadata/types.test.js` | 各类型的格式、解析、后处理阶段 |
| `src/lib/metadata/fields.test.js` | 八个字段的格式用例、页面适用性、完整文章解析 |
| `src/lib/metadata/contact.test.js` | 联系方式纯文本、内联链接、自动链接/引用链接/非法链接的降级 |
| `src/lib/content/index.test.js` | `sequence` 与 `date` 排序、`visible: false` 的文章被排除 |

字段的接受/拒绝用例登记在 `fields.test.js`，并由该测试断言每个字段都有用例；静态 schema 不再携带测试数据。

## 7. 新增字段

1. 在 `src/lib/metadata/fields.js` 增加一条 `defineField`，声明 `key`、`pages`、`required`、`type`、`default`。
2. 类型需提供 `format`、`parse`、`finalize` 三个阶段和 `docs`。
3. 在消费端读取规范化后的 `output` 键，并在 `fields.test.js` 补一组格式用例。
4. 运行 `npm test`；schema 不变量、四步管道和校验表描述会自动覆盖新字段。

不需要再修改 `src/lib/content/index.js` 的读取逻辑，也不需要为首页、专栏、文章分别加分支。
