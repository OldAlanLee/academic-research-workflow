# Academic Research Workflow｜学术研究双库规范

**规范 1.0.0 · 2026-12-25**　|　[智能体先读此页](AGENTS.md)　|　[版本变化](CHANGELOG.md)　|　[模拟演练](training/README.md)

面向中文学术研究的多智能体工作流。OpenClaw 负责初筛，Hermes 接手核验，研究者裁决。Obsidian 存放可追溯的研究笔记，Zotero 管理具体版本与引文信息。可配合 [Historia 个人历史研究工作台](https://github.com/OldAlanLee/Historia-Releases) 使用，也可完全独立运行。

**第一次交给智能体时，先让它用随包的两篇虚构文献和两个同名专题完成演练。不要把模板目录复制进真实知识库。**

## 四份规范

| 阅读顺序 | 要回答的问题 |
|---|---|
| 1 · [workflow.md](docs/workflow.md) | 谁负责哪一棒？何时可以写入？如何跨机交接、重试和回滚？ |
| 2 · [knowledge-base-schema.md](docs/knowledge-base-schema.md) | 怎样命名、填写 22 个文献字段、处理同名链接和分章脚注？ |
| 3 · [zotero-library-schema.md](docs/zotero-library-schema.md) | 如何区分作品与版本，映射作者角色、载体、标识和引文页？ |
| 4 · [zotero-connector.md](docs/zotero-connector.md) | 怎样选择文件、客户端、Local API 或 Connector？怎样核对结果？ |

```text
研究问题 → OpenClaw 初筛 → 过程稿 / 专题 / 批次 → Hermes 核验 → 人工批准
                 ↓ 暂缓项保留                       ↓ 按版本复用或写入
            证据缺口与不同解释             Zotero 回读 → 正式笔记 → 主索引 → 跨机复查
```

## 上手：约定相同，内容可以不同

1. 每台设备将同一版仓库放到工作库之外。个人库与群组库、不同项目的库分别登记。不要用同一个网盘同步活跃的 Zotero 数据目录。
2. 将 [AGENTS.md](AGENTS.md) 最后一段交给本机智能体。阅读四份规范后，在有 Node.js 18+ 的机器执行下面的命令。无需联网、密钥、第三方应用或额外安装。

```sh
node tools/check.cjs --self-test
```

3. 预期 `selfTest: PASS`，6 篇正式区笔记、2 篇文献、8 处链接、2 处脚注、2 个唯一书目候选。没有 Node.js 时按[训练说明](training/README.md)手工核对。再完成 10 道[判断题](training/cases/questions.md)。交回结果后停止，尚未授权真实数据操作。
4. 用户另行批准后，使用[设备表](templates/device.md)和[只读盘点回执](templates/audit.md)记录各机差异。先试一个专题，确认恢复手段、批准范围和唯一写入设备，最后才执行具体批次。核验不全则留在交接区。

## 模板与工具

- 阅读笔记：[完整模板](examples/vault/文献/文献精读笔记模板.md) · [字段清单](tools/fields.json) · [索引模板](examples/vault/索引/文献索引.md)。只复制所需模板，换掉说明文字和占位符，核对已有路径。
- 研究对象：[专题](templates/topic.md) · [概念、事件与人物](templates/card.md) · [证据台账](templates/evidence.md)。
- 批次交接：[交接单](templates/handoff.md) · [候选文献](templates/candidates.md) · [回读单](templates/receipt.md) · [迁移清单](templates/migration.md)。
- [只读工具说明](tools/README.md) · [环境变量占位符](.env.example) · [贡献须知](CONTRIBUTING.md)。复制填写的表单与本机配置应另存到仓库外。

**兼容性提醒**：完整仓库中的 `examples/python/save_items.py` 仍是带写入行为的旧示例（本地学习包不含该脚本），不是自测工具。首次学习和盘点时禁止运行。`examples/sample-items.json` 是旧式条目结构示例；给 Historia 或只读检查器用的是 [CSL JSON 演练文件](training/books.json)。

## 可选：配合 Historia 1.0.1

先用 Obsidian 笔记和 Zotero 导出的 CSL JSON，分别核查来源、阅读进度、同名链接和脚注。用“打开笔记库”的排除选项跳过 `过程稿`。软件内确认仅影响本次会话及手动导出的索引，不会改写源库。应用中没有自动检查的条款仍由研究者执行。

## 范围与许可

本工作流、模板与检查脚本沿用本仓库的 [MIT License](LICENSE)。目录 `tools/vendor/` 内附 [js-yaml 许可声明](tools/vendor/js-yaml.LICENSE.txt)。本仓库不含 Historia 程序或其源码，不授予该软件的使用、教学演示或再分发许可；其授权政策见[产品公开说明](https://github.com/OldAlanLee/Historia-Releases/blob/main/RIGHTS.md)。使用本规范不要求取得该软件。
