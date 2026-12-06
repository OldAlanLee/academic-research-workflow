# 学术研究工作流：多 Agent 搜索、Obsidian 与 Zotero

一个面向中文学术研究的可复用工作流：用多个 AI 角色完成主题搜索与初步综合，把结果沉淀为结构化 Obsidian 笔记，再将核实后的书目写入 Zotero。最终产出既可用于继续研究，也可直接进入写作与引用流程。

> 本仓库提供流程说明、知识库规范和 Zotero 接入示例。它不包含个人笔记库、文献文件、数据库或任何真实的本机路径。

## 设计背景与适用范围

本流程参照世界史研究的专业工作习惯开发，重点关注多角度史料梳理、一手与二手材料区分、规范性文本与描述性记录辨析、书目信息核验及引文可追溯性。

流程不限定于世界史。其他人文社会科学研究者也可以根据本学科的材料特点、引用规范和证据标准进行调整。

## 工作流一览

```mermaid
flowchart LR
    A["主题与研究问题"] --> B["多角色搜索与初步综合"]
    B --> C["Obsidian 专题笔记"]
    C --> D["整理笔记与标注待核实项"]
    D --> E["提取文献并联网核验"]
    E --> F["写入 Zotero"]
    F --> G["更新索引与知识网络"]
    G --> H["可写作、可引用的研究资产"]
```

核心原则是先保留研究线索，再逐层核验。搜索阶段允许保留不确定性；进入知识库和文献库之前，作者、年份、出版社、页码等信息必须有可靠来源。

## 适用场景

- 围绕一个陌生主题快速建立多学科研究地图。
- 把一次性的 AI 搜索结果沉淀为长期可维护的专题笔记。
- 从综述或笔记中提取文献，补全书目信息并导入 Zotero。
- 让多个 AI 助手按照同一套目录、命名和引用规范协作。

## 仓库结构

| 路径 | 内容 |
|---|---|
| [`docs/workflow.md`](docs/workflow.md) | 总体架构、角色分工与三步深化流程 |
| [`docs/knowledge-base-schema.md`](docs/knowledge-base-schema.md) | Obsidian 目录、命名、frontmatter、模板与写作纪律 |
| [`docs/zotero-connector.md`](docs/zotero-connector.md) | Zotero Connector 写入方式、Local API 差异与验证方法 |
| [`examples/vault/`](examples/vault/) | 可直接复制的 Obsidian 索引与笔记模板 |
| [`examples/python/save_items.py`](examples/python/save_items.py) | 批量写入 Zotero 的最小 Python 示例 |
| [`examples/sample-items.json`](examples/sample-items.json) | `save_items.py` 的输入示例 |
| [`.env.example`](.env.example) | 路径和本地服务地址的通用占位符 |

## 快速开始

### 1. 准备目录和变量

复制 `.env.example` 为 `.env`，按自己的环境填写。`.env` 已被 `.gitignore` 排除，不会进入版本库。

```text
OBSIDIAN_VAULT=<PATH_TO_OBSIDIAN_VAULT>
ZOTERO_CONNECTOR_URL=<ZOTERO_LOCAL_SERVICE_URL>
ZOTERO_DATA_DIR=<PATH_TO_ZOTERO_DATA_DIRECTORY>
```

PowerShell 示例：

```powershell
$env:OBSIDIAN_VAULT = '<PATH_TO_OBSIDIAN_VAULT>'
$env:ZOTERO_CONNECTOR_URL = '<ZOTERO_LOCAL_SERVICE_URL>'
$env:ZOTERO_DATA_DIR = '<PATH_TO_ZOTERO_DATA_DIRECTORY>'
```

Bash、zsh 示例：

```bash
export OBSIDIAN_VAULT='<PATH_TO_OBSIDIAN_VAULT>'
export ZOTERO_CONNECTOR_URL='<ZOTERO_LOCAL_SERVICE_URL>'
export ZOTERO_DATA_DIR='<PATH_TO_ZOTERO_DATA_DIRECTORY>'
```

这里的 `<...>` 是占位符，不是要提交到 GitHub 的真实地址。Zotero 本地服务的常见形式是对照本机回环地址；请以你当前 Zotero 版本和设置中显示的信息为准。

### 2. 初始化 Obsidian 库

在 `${OBSIDIAN_VAULT}` 中建立以下目录，然后把 `examples/vault/` 的内容复制进去：

```text
${OBSIDIAN_VAULT}/
├── 书稿/
├── 论文/
├── 学者/
├── 文献/
├── 索引/
├── 学术方法论.md
├── 学术翻译.md
├── 文件搬运指引.md
├── 用户档案.md
└── 笔记规范.md
```

如果使用其他 AI 助手操作知识库，先让它阅读 [`docs/knowledge-base-schema.md`](docs/knowledge-base-schema.md)。

### 3. 执行研究流程

1. 明确主题、时间范围、地域范围和希望回答的核心问题。
2. 用历史、社会、统计、地理、叙事等不同角色并行搜索，形成多角度综述。
3. 将结果整理为专题笔记，保留“待核实”标记，并为关键判断建立来源线索。
4. 从笔记中提取文献，逐条核验作者、题名、版本、出版者和年份。
5. 将核验后的书目写入 Zotero，再更新文献、学者和概念索引。

### 4. 测试 Zotero 写入

先确认桌面客户端正在运行，然后查看 [`docs/zotero-connector.md`](docs/zotero-connector.md)。使用示例脚本前，可先运行：

```bash
python examples/python/save_items.py examples/sample-items.json
```

示例只包含虚构或公共书目字段，不包含个人路径、API 密钥或笔记内容。

## 三步深化

| 步骤 | 输入 | 操作 | 输出 |
|---|---|---|---|
| 整理专题 | 搜索报告 | 补 frontmatter、标注不确定性、建立双链 | 规范专题笔记 |
| 核实文献 | 报告中提到的文献 | 增加书目信息并核对来源 | 可引用书目 |
| 建立连接 | 专题笔记与书目 | 写入 Zotero、更新索引 | 知识库与文献库互联 |

## 隐私与匿名化约定

- 所有真实本机路径使用 `<PATH_TO_...>` 或 `${VARIABLE_NAME}` 表示。
- 不提交 `.env`、个人 Obsidian 库、PDF、Zotero 数据库及数据库附属文件。
- `source_file` 等 frontmatter 字段只保存占位符或相对于库根目录的路径。
- 示例文献和主题均为中性示例，不包含个人研究计划或身份信息。
- 提交前可用 `rg -n -i "[A-Z]:\\\\|/Users/|/home/|source_file:.*/"` 检查可能残留的本机路径。

## Zotero 兼容性提示

不同 Zotero 版本对本地 HTTP 服务的限制不同。Connector 的 `/connector/saveItems` 适合最小写入示例，但它原本服务于浏览器扩展，不能视为长期稳定的公共 API。自动化需求较高时，优先使用 Zotero Local API，并按其当前文档启用访问和写入授权。

## 贡献

欢迎补充模板、修复文档或增加经过验证的适配方式。提交前请阅读 [`CONTRIBUTING.md`](CONTRIBUTING.md)，不要提交个人研究数据。

## 许可证

本仓库采用 [MIT License](LICENSE)。
