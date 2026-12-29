# Academic Research Workflow｜学术研究双库规范

**统一入口**：[新旧笔记对照与分批迁移](docs/unified-writing.md) · [唯一文献模板](examples/vault/文献/文献精读笔记模板.md) · [字段表](tools/fields.json)。学习阶段只读，迁移另行授权。

**规范 1.1.0 · 2026-12-29**　|　[智能体先读此页](AGENTS.md)　|　[版本变化](CHANGELOG.md)　|　[模拟演练](training/README.md)

面向中文学术研究的多智能体工作流。OpenClaw 负责初筛，Hermes 接手核验，研究者裁决。Obsidian 存放可追溯的研究笔记，Zotero 管理具体版本与引文信息。

本工作流可独立使用，也可配合 [SeeZee（思绎）· 个人历史研究工作台](https://github.com/OldAlanLee/SeeZee-Releases)，从笔记、书稿和书目之间的联系出发，回到原文核对证据。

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

**兼容性提醒**：完整仓库中的 `examples/python/save_items.py` 仍是带写入行为的旧示例（本地学习包不含该脚本），不是自测工具。首次学习和盘点时禁止运行。`examples/sample-items.json` 是旧式条目结构示例；SeeZee 和只读检查器使用的是 [CSL JSON 演练文件](training/books.json)。

## 可选：用 SeeZee（思绎）追溯出处

[SeeZee 1.0.3 官方发布页](https://github.com/OldAlanLee/SeeZee-Releases/releases/tag/v1.0.3) · [使用许可](https://github.com/OldAlanLee/SeeZee-Releases/blob/main/RIGHTS.md) · [模拟演练](training/README.md)

1. 先阅读许可。符合使用条件后，在发布页的 **Assets** 中下载 `SeeZee-1.0.3-Offline.zip`，解压并用桌面浏览器打开 `SeeZee-1.0.3.html`。GitHub 自动生成的 **Source code** 压缩包不含运行程序。
2. 首次试用可在“打开笔记库”中排除 `过程稿`，选择本仓库的 `training/vault`，再通过“载入书目”打开 `training/books.json`。正式研究时，选择自己的 Obsidian 笔记库和从 Zotero 导出的 CSL JSON，勿混用模拟资料。
3. 从关系图谱查看共同引用的文献，在书稿中定位脚注，再对照所用版本核实。SeeZee 在本机只读处理原始资料。关闭或刷新前用「研究进度 → 导出进度」保存确认与忽略记录。重开同库与书目后从「导入进度」预览；图表用「成果导出」。软件中的关联提示不能代替研究者对原文的核查。

## 范围与许可

本工作流、模板与检查脚本沿用本仓库的 [MIT License](LICENSE)。目录 `tools/vendor/` 内附 [js-yaml 许可声明](tools/vendor/js-yaml.LICENSE.txt)。

**SeeZee 单独授权。** 本仓库不包含 SeeZee 程序或源码，本仓库的 MIT 许可不适用于 SeeZee。官方离线包可公开下载，符合条件的一般个人可直接免费用于学习、私人阅读、资料整理与独立非商业研究。高校教师的全部使用（含私人研究）、各教育阶段的教师演示、学术机构或组织化使用及商业使用，均须事先取得书面授权。具体条件及再分发限制见 [SeeZee 使用许可](https://github.com/OldAlanLee/SeeZee-Releases/blob/main/RIGHTS.md)。
