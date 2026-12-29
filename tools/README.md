# 双库离线只读检查器

需要 Node.js 18+；使用随包附带的 js-yaml 4.1.1（[MIT 声明](vendor/js-yaml.LICENSE.txt)）。不调用模型、网络、Zotero 服务或自动安装器；不读取 `.env`；无写回选项。**如果没有 Node.js，按[手工验收](../training/README.md)执行，不要自行安装。** 本检查器独立运行，无需下载 SeeZee（思绎），也不包含该软件的程序或源码。

## 操作

在解压后的项目根目录执行：

```sh
node tools/check.cjs --self-test
```

获准后才可将 `--vault` 和 `--csl` 指向本机**离线副本**。下面仍使用模拟数据；路径有空格时保留双引号。

```sh
node tools/check.cjs --vault "training/vault" --csl "training/books.json"
node tools/check.cjs --vault "training/vault" --csl "training/books.json" --details
```

不传 `--csl` 只做笔记检查，`books` 为 `null`，不要把 0 个候选理解成无文献。请勿传入 Zotero 数据目录、SQLite、备份、书稿附件或整个用户目录。脚本只能在经确认的本机使用，注意联网智能体可能转发工具输出。默认只输出统计。`--details` 含相对文件名、行号、字段或书目序号；只允许在本地查看，不要发到公开仓库。`line: 0` 表示文件级检查，无特定行号。

| 退出码 | 意义 |
|---:|---|
| 0 | 本次规则未发现需核对项，或请求了帮助。学习验收还须看到 `selfTest: PASS`。 |
| 1 | 已完成盘点，有待核对项，原件未变。 |
| 2 | 参数、格式、权限、演练基线等异常；检查未完成，不能标为通过。 |

## 检查范围

检查普通 Markdown 的 UTF-8、开头扁平 YAML、文献字段与类型、完整路径、双链、编号脚注，以及指定 CSL 数组的基本结构、标识与题名/所用版年份/类型冲突。只读当前选取范围。计数 `uniqueCandidates` 表示至少一个强标识命中且指向唯一的导出条目；仍要看冲突提示，不能代替学术核验或客户端回读。

默认跳过点开头的路径、`过程稿`、`模板`、`templates`、`node_modules`、文件名以“_模板 -”开头或以“模板”结尾的 Markdown 和符号链接；`skipped.folders`、`skipped.links` 为跳过的目录与文件系统链接数。每篇 2 MiB、全目录 10,000 篇、CSL 24 MiB 为本检查器上限，过大笔记报告 `READ_OR_SIZE`。未解析文件既不修改也不能算已核实。若某目录自定义为过程区，请先在获准的副本中排除，或保留为人工复核。

| 提示码 | 建议动作 |
|---|---|
| `EMPTY_SCOPE` / `READ_OR_SIZE` / `HEADER_REVIEW` / `FENCE_REVIEW` | 检查范围、字节、编码、属性格式或代码围栏。旧模板保留。 |
| `FIELD_ABSENT` / `CORE_EMPTY` / `YEAR_TYPE` / `TEXT_TYPE` / `DATE_FORMAT` / `STATE_REVIEW` / `TAGS_REVIEW` | 比较 [fields.json](fields.json) 与实际上下文。旧键先建立映射，未知信息不编造。 |
| `SOURCE_PATH` / `NAME_PORTABILITY` / `PATH_COLLISION` / `MULTIPLE_INDEX` | 核查绝对路径、文件名、跨平台大小写及索引入口。禁止自动重命名或合并。 |
| `TARGET_UNSEEN` / `AMBIGUOUS` / `SHORT_CROSS_LINK` / `ASSOCIATION_SECTION` | 检查是否只导入部分库、目标同名、链接不完整或缺少关联段。 |
| `QUOTE_LOCATOR` / `FOOTNOTE_REVIEW` / `DUPLICATE_FOOTNOTE` / `UNUSED_DEFINITION` | 检查常用竖线表格中原文摘录的定位；回到同章正文、脚注定义及其他版本比对。 |
| `DOI_FORMAT` / `ISBN_REVIEW` / `KEY_PREFIX` / `SHARED_MAIN_ID` | 核查标识和版本，留意 ISBN 共享与引用键的 `@` 前缀。 |
| `CSL_*` / `ID_NOT_IN_EXPORT` / `MAIN_CONFLICT` / `TITLE_ONLY` / `NO_CANDIDATE` | 检查导出范围、角色或键冲突；切勿创建重复书目。 |
| `TITLE_DIFF` / `EDITION_YEAR_DIFF` / `TYPE_DIFF` | 按所用版本逐字段核对。 |

边界：这是一轮静态筛查。它不解析全部插件语法、相对 Markdown 链接、别名和锚点有效性，不比较全部作者角色，不检查引文原句真假、证明材料、正文全部引用与线上数据库；被标为文献的依据包括目录、类型和标签，可能有误报。普通双链统计排除常见围栏和行内代码、常见附件、页内锚点；不可直接和其他软件统计等同。不要以“消除全部告警”为由批量改稿。

可选回归：`node tools/test.cjs` 在系统临时目录创建虚构副本，验证十二组正反例。需要临时写入权限，不属于只读首次学习任务。

## 1.1.0 迁移提示

`FIELD_ORDER` 为基础键相对顺序不同，`LEGACY_TYPE` 为旧类型，`TAG_ORDER_OR_REPEAT` 为文献标签位置或重复问题，`SECTION_LAYOUT` 检查四个最小二级标题及顺序，`QUOTE_SCOPE` 表示摘要或仅元数据记录中出现了原文表头。以上只列候选；混合阅读范围、旧标题锚点与空白表格都要人工判断。脚本不检查全部正文、非文献模板和跨文件锚点，不写回笔记。
