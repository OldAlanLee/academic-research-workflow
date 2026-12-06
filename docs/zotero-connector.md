# Zotero 本地接入指南

> 本文说明如何把 Agent 核验后的书目写入 Zotero。不同 Zotero 版本对本地 HTTP 服务的限制可能不同，使用前请先阅读本文的兼容性说明。

## 1. 先选接入方式

Zotero 可通过两类本地 HTTP 接口接入：

| 方式 | 典型用途 | 优点 | 注意事项 |
|---|---|---|---|
| Connector 服务 `/connector/` | 最小写入脚本、浏览器 Connector 协议兼容 | 请求简单 | 主要服务于浏览器扩展，外部工具不应把它当稳定公共 API |
| Local API `/api/` | 长期自动化、读取与写入 | 有正式文档，能力更完整 | 需要在设置中允许本地访问；新版写入可能需要授权 |

如果你只是在做一次性批量导入，可以参考本文的 Connector 示例。若要构建长期工具，建议优先采用当前版本的 Local API。

## 2. Connector 写入示例

### 2.1 前置条件

- Zotero 桌面客户端正在运行。
- `${ZOTERO_CONNECTOR_URL}` 指向本机 Zotero 服务。常见形式为回环地址，但不要把端口转发到外部网络。
- 每次批量请求使用唯一的 `sessionID`。

先检查 Connector 服务是否可访问：

```bash
curl "${ZOTERO_CONNECTOR_URL}/connector/ping"
```

可用时通常返回类似 `Zotero is running` 或 `Zotero Connector Server is Available` 的文本。

### 2.2 请求

```http
POST ${ZOTERO_CONNECTOR_URL}/connector/saveItems
Content-Type: application/json
X-Zotero-Connector-API-Version: 3
Zotero-Allowed-Request: 1
User-Agent: academic-research-workflow/1.0
```

请求体：

```json
{
  "items": [
    {
      "itemType": "book",
      "title": "The Chinese in London",
      "creators": [
        {
          "firstName": "Kwee Choo",
          "lastName": "Ng",
          "creatorType": "author"
        }
      ],
      "date": "1968",
      "publisher": "Oxford University Press",
      "place": "London",
      "ISBN": "",
      "tags": [
        {
          "tag": "示例标签"
        }
      ]
    }
  ],
  "uri": "https://example.invalid/import",
  "sessionID": "academic-research-workflow-UNIQUE-ID"
}
```

### 2.3 关键字段

- `items`：数组；可一次提交多条文献。
- `itemType`：决定其他字段的含义，例如 `book`、`journalArticle`、`bookSection`。
- `creators`：作者、编者等创建者；机构作者可将 `firstName` 留空，把机构名放入 `lastName`。
- `date`：使用来源可支持的最完整日期或年份。
- `sessionID`：每次请求生成唯一值，重复值可能导致 `SESSION_EXISTS`。
- `uri`：导入来源标识，不代表真实本机路径。

### 2.4 首次写入建议

先提交一条示例条目，在 Zotero 界面核对其类型和字段。不同条目类型使用不同字段：

| itemType | 关键字段 |
|---|---|
| `book` | `publisher`、`place`、`ISBN` |
| `bookSection` | `bookTitle`、`publisher`，并设置编者 |
| `journalArticle` | `publicationTitle`、`volume`、`issue`、`pages` |
| `report` | `institution`、`reportNumber` |
| `thesis` | `university`、`thesisType` |

字段支持情况还取决于 Zotero 版本与条目 schema。不要在未确认字段名时批量导入。

Python 最小示例见 [`examples/python/save_items.py`](../examples/python/save_items.py)。

## 3. Local API

较新的 Zotero 桌面客户端可以在 `/api/` 下提供 Local API。其基本形式为：

```text
${ZOTERO_CONNECTOR_URL}/api/
```

使用前需要在 Zotero 的设置中允许其他本机应用与 Zotero 通信。根据 Zotero 当前官方文档：

- Local API 读取可离线使用，通常无需网络。
- 未开启本地访问时，请求会返回 `403`。
- 新版 Zotero 的写入需要运行时授权，并可能需要 `Zotero-Server-ID` 与本地 API 密钥。
- Local API 不应通过端口转发暴露给外部网络。

因此，“Connector 端点只能写、不能读”不应被推广为所有 Zotero 版本的永久结论。是否需要读取、如何授权，应以实际版本和当前官方文档为准。

## 4. 响应与验证

### 4.1 首选验证：Zotero 界面

写入后在 Zotero 中检查：

- 条目数量是否增加。
- 条目类型是否正确。
- 作者、题名、日期、出版社和页码是否落入正确字段。
- 是否产生重复条目。

这是跨版本最可靠的验证方式。

### 4.2 检查服务状态

```bash
curl "${ZOTERO_CONNECTOR_URL}/connector/ping"
```

如果 Local API 已启用，也可以使用其只读接口检查连通性。具体端点和授权方式请参考当前官方文档。

### 4.3 不建议把 SQLite 当作主验证方式

Zotero 数据库可能使用 WAL 模式。直接查询主 `.sqlite` 文件可能得到旧快照，而直接搜索 `-wal` 文件既依赖实现细节，也可能暴露私人文献信息。

如确需本地排错：

- 先关闭 Zotero 或遵循其数据库安全操作说明。
- 同时处理主数据库与 `-wal`、`-shm` 文件。
- 不要把数据库、WAL 或搜索结果提交到 Git。

## 5. 常见错误

| 现象 | 可能原因 | 处理 |
|---|---|---|
| 无法连接 | Zotero 未运行或端口未监听 | 启动 Zotero，检查本地服务状态 |
| `403` | 本地 API 未启用或许可不足 | 在设置中允许本机应用访问 |
| `428` 或授权错误 | 新版 Local API 写入缺少服务标识或密钥 | 按当前官方 Local API 流程授权 |
| `SESSION_EXISTS` | `sessionID` 重复 | 每次请求生成新的唯一值 |
| 浏览器请求被丢弃 | 请求带有浏览器式 `User-Agent` 或 `Origin` | 使用明确的外部客户端标识，必要时发送允许请求头 |
| 字段缺失 | itemType 或字段名不匹配 | 先用一条数据验证 schema |

## 6. 安全约定

- 只连接本机回环服务，不把端口暴露到公网。
- 不在仓库中保存 API 密钥、数据库或完整文献库。
- 示例数据使用公开书目或虚构条目。
- 写入前备份 Zotero 库；批量导入后检查重复项。
- 对 AI 提取的字段进行抽样复核，尤其是作者顺序、年份和版本。

## 7. 官方参考

- [Zotero Connector HTTP Server](https://www.zotero.org/support/dev/client_coding/connector_http_server)
- [Zotero Local API](https://www.zotero.org/support/dev/web_api/v3/local_api)
- [Zotero 10 for Developers](https://www.zotero.org/support/dev/zotero_10_for_developers)
- [Zotero Connector troubleshooting](https://www.zotero.org/support/kb/connector_zotero_unavailable)
