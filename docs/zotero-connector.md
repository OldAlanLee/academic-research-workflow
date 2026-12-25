# Zotero 接入、验证与故障处理

**规范 1.0.0 · 2026-12-25**　[工作流](workflow.md) · [文献库规范](zotero-library-schema.md) · [智能体入口](../AGENTS.md)

**默认离线，不发请求。** 本规范的学习和格式检查不需要 Zotero 正在运行。首次使用只读文档和样本。真实写入必须另获批准。下列说明依据 Zotero 官方文档，具体行为由安装版本、目标库权限和设备设置决定。

## 1. 按任务选通道

| 要做的事 | 首选途径 | 边界 |
|---|---|---|
| 给 Historia 或只读检查器提供书目 | Zotero 界面导出 CSL JSON 数组 | 离线副本，可能缺引文键、附件、分类和其他原生字段。不是实时同步。 |
| 核对现有条目 | 目标库界面；已获准且已启用时可用 Local API | 本机服务只作用于实际运行客户端的设备。 |
| 录入少量已审材料 | 在客户端核对、复用或新建，或经批准做受支持的标准格式导入 | 先在隔离库测试；不能把导入同一文件当作更新或查重。 |
| 需要自动写入 | 优先评估客户端版本支持的 Local API 写入；云端 Web API 需另获外发授权 | 本规范未提供自动写库指令，API 支持不等于用户同意。 |
| 兼容旧 Connector 适配器 | 仅在额外授权的隔离环境单独评估 | 面向浏览器扩展的内部路由，可能随版本变化，不作为无人值守批量写入的默认入口。 |

## 2. Local API、Connector 和 Web API

- **Local API**：官方文档列出的基址为 `http://localhost:23119/api/`，协议为 v3。设置中的“允许本机其他应用程序与 Zotero 通信”选项影响可用性。已启用时，本地个人库可用 `users/0/items` 读取，群组库使用 `groups/<groupID>/items`。若返回 403，说明访问受限，停止并请用户决定；不能据此断定整类 API 永久不可用。
- **版本边界**：按当前官方说明，Zotero 10+ 的本地写入需用户明确授权、独立本地 API 密钥和服务器标识；旧版本或无写入条件时采用人工方案。使用官方客户端的授权流程，不把本地凭据与云端凭据混用，不把密钥放到示例、笔记、命令行参数、日志或仓库中。不得为方便跨机操作而开放本机服务端口。
- **Connector**：浏览器扩展与桌面客户端有自己的通信协议。历史脚本采用 `/connector/saveItems`，目的库与字段支持需逐版验证。扩展的会话号、Zotero 条目键、批次号和引用键用途不同。不得以某一固定 HTTP 状态、空响应或会话号当作持久化证明。历史写入示例保留原行为，绝不作为自测命令，详见下节。
- **Web API**：`https://api.zotero.org` 是远端服务。使用实际用户或群组 ID、所需最小权限以及用户批准的外发范围；`users/0` 是本机简写。云端与本地的版本标记不能互换。批量响应需逐项核对 `successful`、`unchanged` 和 `failed` 等结果，遇到版本冲突先重新读取并比对，不能强行覆盖。
- **Better BibTeX**：可选插件。引用键管理与客户端通信是两项功能，学习本规范无需安装插件。

在常开主机上运行的智能体若没有本机 Zotero，仅生成待审变更计划，请已授权的桌面设备执行。请勿扫描其他设备、读取配置中的密钥、尝试其他入口或自动开启任何服务。

## 3. 两种 JSON 与迁移须知

- [`examples/sample-items.json`](../examples/sample-items.json) 演示 `itemType`、`creators`、`date` 等 Zotero 风格字段。只供检查输入形状，不是可自动提交的有效研究材料。
- [`training/books.json`](../training/books.json) 使用 CSL JSON 的 `type`、`author`、`issued`。只供模拟库、只读校验和 Historia 试读。禁止把模拟记录导入真实 Zotero。
- **旧版写入脚本仍可实际发起写入。** 为避免破坏已有集成，公开仓库保留 [`examples/python/save_items.py`](https://github.com/OldAlanLee/academic-research-workflow/blob/main/examples/python/save_items.py) 原路径与行为。它沿用环境变量指定的地址，可能回显响应，且不会替你做书目核验、事务回滚或去重。学习、演练、盘点和无人值守任务禁止运行它。不得把示例直接写入正式库；不得把原始响应发给外部服务。
- **新版默认命令只有检查功能**：`node tools/check.cjs --self-test`。只读盘点时按 [工具说明](../tools/README.md) 显式指定离线副本。无须提供任何 Zotero 配置或密钥。

## 4. 回读、错误处理和恢复

1. 在批准范围内先核准目标库、分类及已存在的条目，比较版本，再按清单登记新建、复用和更新。自动化首次试写须经单独批准，限隔离环境的 1–3 条。
2. 以客户端界面或授权接口回读，核实题名、作者、类型、版本与出版信息、标识符、分类及重复情况。在另一设备验证同步后的可见性。**无需读取 SQLite 或搜查 WAL 文件。**
3. 一侧完成、另一侧未完成：记当前阶段与已存在的条目标识；重试从查重开始。超时或连接中断后无法确认落库情况时停在“结果待查”。避免重复提交整批。冲突保留两个版本供研究者裁决。
4. 遇到 403、缺权限、版本不适配、目标库不明：只记录脱敏状态与未完成项目，使用已批准的导出快照或人工回读；禁止自动改设置。云端有版本前提冲突时先重新取得目标对象，不以无条件请求覆盖。
5. Zotero 自身同步用于数据；附件同步另查。禁止把正在使用的 Zotero 数据目录放入通用云盘或 Git。同步不能代替独立备份。备份前退出客户端，按官方指南复制完整数据目录，另备链接附件，查明按需下载的文件是否齐全。正式恢复须事先获批，保留现状副本并确认同步配置，优先在隔离位置验证；数据库回滚属于单独任务。

## 5. 一手依据

核对日期 2026-12-25。将来升级客户端时先重查适用版本和限制。此次仅验证了本地示例、文件处理与软件兼容性，未执行真实 Zotero API 写入。

- [Zotero Local API：启用与写入授权](https://www.zotero.org/support/dev/web_api/v3/local_api)
- [Web API 基础与状态码](https://www.zotero.org/support/dev/web_api/v3/basics) · [写请求和版本检查](https://www.zotero.org/support/dev/web_api/v3/write_requests)
- [支持的导入格式](https://www.zotero.org/support/kb/importing_standardized_formats)
- [同步](https://www.zotero.org/support/sync) · [备份与恢复](https://www.zotero.org/support/zotero_data) · [云同步目录风险](https://www.zotero.org/support/kb/data_directory_in_cloud_storage_folder)
