# Zotero 本地 Connector 接口说明

> 供 AI Agent 接入 Zotero 写入文献时参考。本文档说明 Zotero 桌面客户端的本地 HTTP 写入接口。

---

## 一、核心结论

Zotero 的「本地 connector 接口」是 **Zotero 桌面客户端自带的本地 HTTP 服务**，用于让浏览器 Connector 扩展与本地客户端通信。**这不是 Better BibTeX 的接口**——Better BibTeX 是 Zotero 内部的一个插件（负责 BibTeX 导出和 citekey 生成），与这个 HTTP 接口无关。

- **地址**：`http://127.0.0.1:23119`
- **凭据**：**无**（本地回环服务，不需要任何认证 token）
- **前提**：Zotero 桌面客户端必须正在运行（运行时才监听 23119 端口）

---

## 二、写入接口（唯一可用的写入口）

```
POST http://127.0.0.1:23119/connector/saveItems
```

### 请求头

```
Content-Type: application/json
X-Zotero-Connector-API-Version: 3
```

### 请求体

```json
{
  "items": [
    {
      "itemType": "book",
      "title": "书名",
      "creators": [
        {"firstName": "名", "lastName": "姓", "creatorType": "author"}
      ],
      "date": "年份",
      "publisher": "出版社",
      "place": "出版地",
      "ISBN": "可选",
      "tags": [{"tag": "标签"}]
    }
  ],
  "uri": "http://localhost/import",
  "sessionID": "任意唯一字符串"
}
```

### 要点

- `items` 是数组，可一次写入多条文献。
- `sessionID` 必须唯一，重复会返回 `SESSION_EXISTS` 错误。
- 成功返回 **HTTP 201**，响应体为空。

### Python 示例

```python
import json, urllib.request

items = [
    {
        "itemType": "book",
        "title": "The Chinese in London",
        "creators": [{"firstName": "Kwee Choo", "lastName": "Ng", "creatorType": "author"}],
        "date": "1968",
        "publisher": "Oxford University Press",
        "place": "London",
        "tags": [{"tag": "华人史"}],
    }
]

payload = {
    "items": items,
    "uri": "http://localhost/import",
    "sessionID": "hermes-import-12345",  # 每次调用换唯一值
}

req = urllib.request.Request(
    "http://127.0.0.1:23119/connector/saveItems",
    data=json.dumps(payload).encode("utf-8"),
    headers={
        "Content-Type": "application/json",
        "X-Zotero-Connector-API-Version": "3",
    },
    method="POST",
)
resp = urllib.request.urlopen(req, timeout=30)
print(resp.status)  # 201 即成功
```

---

## 三、读取接口（重要限制）

- `GET http://127.0.0.1:23119/api/users/0/items` 这类 `/api/` 只读接口，在 **Zotero 10 默认关闭**，返回 403 或 `"Local API is not enabled"`，**不可用**。
- 只有 `/connector/` 写接口开放。

因此：**只能写入，不能用 API 读取验证**。

---

## 四、验证写入成功的方法

写入的数据先进入 SQLite 的 **WAL 日志**（尚未 checkpoint 到主文件），验证用 `strings` 搜索：

```bash
strings /path/to/Zotero/zotero.sqlite-wal | grep "书名关键词"
```

**注意**：用 sqlite 只读查询主文件 `zotero.sqlite` 会显示旧数据（条目数不增加），因为新数据在 WAL 里没落盘——这是正常现象，不代表写入失败。Zotero 客户端打开能看到新条目。

---

## 五、常用 itemType

| itemType | 用途 |
|----------|------|
| `book` | 书籍 |
| `bookSection` | 书章节（需 `bookTitle` 字段 + editor 创作者） |
| `journalArticle` | 期刊论文（用 `publicationTitle` 字段） |
| `report` | 报告 |
| `statute` | 法案 |
| `thesis` | 学位论文 |

机构作者（如委员会）：`firstName` 留空，`lastName` 填机构名。

---

## 六、接入检查清单

- [ ] Zotero 客户端正在运行（`curl http://127.0.0.1:23119/connector/ping` 返回 "Zotero is running"）
- [ ] 请求带 `Content-Type: application/json` 和 `X-Zotero-Connector-API-Version: 3`
- [ ] `sessionID` 每次唯一
- [ ] 不依赖 `/api/` 读接口（已关闭），验证用 `strings` 查 WAL
