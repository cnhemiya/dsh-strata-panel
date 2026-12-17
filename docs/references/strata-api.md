# Strata Monitor 服务器 API 参考

> 对象：Strata Monitor 的 Python 服务器（`strata-src/terminal/serve/server.py`）。地址栏的
> `#monitor` 是它内置 Web UI（`terminal/serve/web/`）的监控标签页，页面每秒轮询 `GET /metrics`。
>
> 源码依据：`strata-src/terminal/serve/`（行号随源码版本 `v0.2.29-62-g3c18849d1` 标注）。
> 文中 curl 例子均实测通过；示例地址用默认监听 `http://127.0.0.1:8080`，按部署替换 host/port。
>
> 注意区分：Tauri 桌面 app（`app/host`）另有一套自己的 `/api/monitor` + SSE 推送，
> 与本文的 Strata Monitor 服务器 API 无关。

## 1. 速览

| 端点 | 方法 | 用途 |
|---|---|---|
| `/v1/chat/completions` | POST | OpenAI 兼容对话（主力推理入口） |
| `/v1/responses` | POST | OpenAI Responses API（无状态） |
| `/v1/messages` | POST | Anthropic 兼容（Claude Code 等） |
| `/v1/messages/count_tokens` | POST | Anthropic 的 token 计数（不跑模型） |
| `/v1/images/generations` | POST | 图像生成（需配置图像模型） |
| `/v1/models`、`/models` | GET | 模型列表（名称、上下文、加载状态） |
| `/v1/models/{id}` | GET | 单个模型详情（OpenAI retrieve 语义） |
| `/metrics` | GET | **监控主端点**：JSON 或 Prometheus 文本 |
| `/metrics/prometheus` | GET | llama.cpp 指标名的 Prometheus 文本 |
| `/status` | GET | 当前请求状态 + 实时 tok/s |
| `/v1/status` | GET | 服务器自述（模型、上下文、并发、最近计时） |
| `/v1/telemetry` | GET | 归一化观测快照（含 slot 分组/副本） |
| `/health`、`/api/health` | GET | 健康检查 |
| `/api/requests` | GET | 请求级监控记录（**默认关**，`--api-monitor`） |
| `/props`、`/slots` | GET | llama.cpp 兼容（采样默认值、槽位） |
| `/load`、`/unload`、`/v1/load`、`/v1/unload` | POST | 立即加载/卸载模型 |
| `/v1/vram` | POST | 调整显存预留 |
| `/settings`、`/config` | GET/POST | 共享采样默认值 / run config 只读视图与少量键 |
| `/mcp` | GET | MCP server 状态 |
| `/api/expert-heat` | GET | 专家热度（Web UI Experts 页） |

鉴权：设了 api_key 时用 `Authorization: Bearer <key>` 或 `x-api-key: <key>`（两者都认，
`server.py:7930`）。

## 2. 监控与观测 API（生成 token 相关）

### 2.1 `GET /metrics`（JSON）— `#monitor` 页的数据源

实现：`Service.metrics()`，`server.py:5772`。默认返回最近 12 条请求；`?requests=all`
返回全部保留的（deque 上限 500 条，`server.py:4672`）。

```bash
curl -s http://127.0.0.1:8080/metrics | python3 -m json.tool
```

顶层结构：

| 块 | 内容 |
|---|---|
| `engine` | `model`、`max_context`、`images`、`gen`（引擎进程代次）等引擎自述 |
| `live` | 正在跑的请求（见下表） |
| `requests` | 最近完成请求的历史（ newest 在前） |
| `totals` | 累计：`requests`、`prompt_tokens`、`reused`、`output_tokens`、`prompt_ms`、`decode_ms`、`drafts_offered`、`drafts_accepted` |
| `hardware` / `hardware_static` / `history` | GPU/CPU/RAM 现值、静态信息、1 分钟历史 |
| `conversation_cache` | 会话缓存（park/restore/evict）视图 |
| `requests_kept`、`time` | 保留条数、服务器时间戳 |

`live` 块的 token 相关字段（`server.py:5791`）：

| 字段 | 含义 |
|---|---|
| `state` | `unloaded` / `idle` / `reading`（读 prompt）/ `generating` |
| `prompt_tokens`、`generated`、`max_tokens` | 当前请求的 prompt token 数、已生成数、上限 |
| `prompt_read`、`prompt_total` | reading 阶段的进度（已读/总量） |
| **`tok_s`** | 实时解码速率：最近 `RATE_WINDOW_S = 2.0` 秒窗口（`server_parts/base.py:243`），并行请求求和 |
| `tok_s_mean` | 自首 token 起的均值（旧口径，便于对比） |
| `prefill_tok_s_mean` | prompt 读取速率（引擎报告，排除缓存前缀） |
| `reused` | 前缀缓存已持有的 prompt token 数（#4636） |
| `elapsed_s`、`queued`、`phase` | 已用时、排队数、阶段 |
| `parallel`、`running`、`slots`、`waiting`、`admitting` | 并行批处理信息（`--parallel` 开启时） |

`requests[]` 每条记录（`server.py:7084`）：

```text
id, time, duration_s, finish, gen,
prompt_tokens, reused, output_tokens, prompt_total, prompt_read,
prompt_ms, decode_ms, decode_tok_s,        # decode_tok_s = generated / decode_ms
first_engine_token_s,
hit_rate,            # 专家缓存命中率（hits/lookups）
pcie_share,          # PCIe 读取/他卡计算的份额（#588）
drafts_offered, drafts_accepted,           # MTP/投机解码
ram_blobs, file_blobs, file_mb             # RAM/SSD 专家流式读取
```

### 2.2 `GET /status` — 实时 tok/s 的轻量入口

```bash
curl -s http://127.0.0.1:8080/status
```

busy 时附加 `elapsed_s`、**`tokens_per_s`**（2 秒窗口）与 **`tokens_per_s_mean`**
（`server.py:8291`）。示例（空闲时）：

```json
{"busy": false, "queued": 0, "phase": "reading the prompt",
 "prompt_tokens": 90364, "generated": 0, "max_tokens": 131072,
 "reasoning_recoveries": 0, "thinking_budget": 98304}
```

注意：`/status` 会显示上一个回答的尾部信息，设了 api_key 时必须鉴权（#212）。

### 2.3 Prometheus 抓取（接 Grafana）

两种格式，按客户端需要选：

**a) vLLM 指标名** — `GET /metrics` 带 `Accept: text/plain` 或
`application/openmetrics-text`，或加 `?format=prometheus`（`serve/prometheus.py:16`）：

```bash
curl -s -H "Accept: text/plain" http://127.0.0.1:8080/metrics
```

指标：`vllm:num_requests_running`、`vllm:num_requests_waiting`、
`vllm:kv_cache_usage_perc`、`vllm:prompt_tokens_total`、
**`vllm:generation_tokens_total`**、`vllm:request_success_total`、
`vllm:prefix_cache_queries_total` / `vllm:prefix_cache_hits_total`、
`vllm:spec_decode_num_draft_tokens_total` / `..._accepted_tokens_total`、
三个直方图 **`vllm:time_to_first_token_seconds`**（TTFT）、
**`vllm:inter_token_latency_seconds`**（ITL）、`vllm:e2e_request_latency_seconds`；
外加 `strata:*` 补充（`strata:live_tok_s`、`strata:live_prefill_tok_s_mean`、
`strata:gpu_util`、`strata:gpu_temp_celsius`、`strata:last_decode_tok_s`、
`strata:last_hit_rate` 等，按 JSON 键命名）。

**b) llama.cpp 指标名** — `GET /metrics/prometheus`（`server.py:5839`）：

```bash
curl -s http://127.0.0.1:8080/metrics/prometheus
```

指标：`llamacpp:prompt_tokens_total`、`llamacpp:prompt_tokens_cached_total`、
`llamacpp:tokens_predicted_total`、`llamacpp:prompt_tokens_seconds` /
`llamacpp:predicted_tokens_seconds`（两次抓取差值算吞吐的 gauge）、
`llamacpp:requests_processing`、`llamacpp:requests_deferred`、
`strata:requests_total`、`strata:drafts_offered_total` / `strata:drafts_accepted_total`、
`strata:model_loaded`、`strata:conversation_cache_*`。
vLLM 的 dashboard 告警规则可原样读 a)；llama-server 的可原样读 b)。

### 2.4 `GET /v1/telemetry` — 归一化快照

`server.py:8047`。`/metrics` 与 `/v1/status` 的归一化合并（`normalize_legacy`），
附加 slot 分组/副本（replicas）信息。设了 key 时接受 api_key 或专门的 telemetry key
（`_authorized_telemetry`，`server.py:7938`）。

### 2.5 `GET /api/requests` — 请求级监控（默认关）

需启动加 `--api-monitor` 或 run config `"api_monitor": true`（`server.py:4669`、`10395`）。
内存保留最近 **100** 条（`server.py:4670`），不持久化。

```bash
curl -s http://127.0.0.1:8080/api/requests              # 列表（不含正文）
curl -s "http://127.0.0.1:8080/api/requests?id=<id>"    # 单条：含截断的 input/output/reasoning
```

列表每条含 `id`、`path`、`model`、`started_at`、`state`、`stream`、
`queue_s`、`load_s`、`first_token_s`、`wallclock_s` 等计时字段。
开启后请求正文会留在内存。另有 `/api-monitor` 路径直出独立
`monitor.html` 页面（同样需 api_monitor）。

### 2.6 `GET /health` — 健康检查

```bash
curl -s http://127.0.0.1:8080/health
```

示例：

```json
{"status": "ok", "max_context": 1048576, "model": "qwen4-35b-a3b-ud-iq4_xs",
 "family": "qwen4", "images": true, "api_key": false,
 "image_generation": false, "loaded": true, "service": "strata"}
```

## 3. 模型与推理 API

### 3.1 `GET /v1/models`（别名 `/models`）

```bash
curl -s http://127.0.0.1:8080/v1/models | jq -r '.data[].id'
```

OpenAI list 格式（`server.py:8298`）。`data[].id` 即模型名；另有
`status.value`（loaded/unloaded）、`max_model_len` / `context_length` /
`limit.context` / `limit.output`（多处客户端找不同名字，服务器都给了，#6402）、
`architecture.input_modalities`。设了 alias 时每个 alias 也作为独立条目列出
（`alias_of` 指回真名）。模型未加载时 `data` 为空列表。
单个详情：`GET /v1/models/<id>`，不存在返回 404 `model_not_found`。

### 3.2 `POST /v1/chat/completions` — OpenAI 兼容

```bash
curl -s http://127.0.0.1:8080/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "qwen4-35b-a3b-ud-iq4_xs",
       "messages": [{"role": "user", "content": "你好"}],
       "max_tokens": 512,
       "stream": false}'
```

流式加 `"stream": true`（SSE，`data: {...}` 块，结束 `data: [DONE]`）。
支持 tools / tool_calls、`response_format`（结构化输出）、vision（图片
data: URL 或 http(s) URL；外部网页不能引用本机文件路径，`server.py:8748` 一带的
Origin 防护）。Qwen4 的思考内容在 `message.reasoning_content`。

**响应里的 token 统计**（`server.py:7489`）：

```json
"usage": {
  "prompt_tokens": 24,
  "completion_tokens": 16,
  "total_tokens": 40,
  "prompt_tokens_details": {"cached_tokens": 0},
  "completion_tokens_details": {"reasoning_tokens": 16}
},
"timings": {
  "cache_n": 0, "prompt_n": 24, "prompt_ms": 331.7,
  "prompt_per_second": 72.4,
  "predicted_n": 16, "predicted_ms": 161.7, "predicted_per_second": 98.9,
  "draft_n": 10, "draft_n_accepted": 8
}
```

- `cached_tokens`：前缀/会话缓存已持有的 prompt token（OpenAI 字段）
- `reasoning_tokens`：思考消耗的 token（OpenAI 字段）
- `timings`：llama.cpp 兼容字段，客户端可直接显示速度；
  `draft_n` / `draft_n_accepted` 是 MTP 投机解码的起草/接受数

### 3.3 `POST /v1/messages` — Anthropic 兼容

Claude Code 等直接用（base URL 不带 `/v1` 后缀，端点为 `/v1/messages`）。
`usage` 为 Anthropic 形状：`input_tokens`、`output_tokens`、
`cache_creation_input_tokens`、`cache_read_input_tokens`（`server.py:7629`）。

```bash
curl -s http://127.0.0.1:8080/v1/messages \
  -H "Content-Type: application/json" \
  -H "x-api-key: <key>" \
  -d '{"model": "qwen4-35b-a3b-ud-iq4_xs", "max_tokens": 256,
       "messages": [{"role": "user", "content": "你好"}]}'
```

### 3.4 `POST /v1/messages/count_tokens` — token 计数（不跑模型）

Claude Code 用来显示上下文占用（`server.py:9216`）：把同样的请求渲染并分词，
返回 `{"input_tokens": N}`。

### 3.5 `POST /v1/responses` — OpenAI Responses API

无状态：服务器不存 responses，`GET/DELETE /v1/responses/{id}` 一律 404
（`server.py:8438`）。`usage` 含 `input_tokens`、
`input_tokens_details.cached_tokens`（`responses.py:859`）。

### 3.6 `GET /v1/status` — 服务器自述

```bash
curl -s http://127.0.0.1:8080/v1/status | python3 -m json.tool
```

顶层键：`service`、`model`、`loaded`、`auto_load`、
`structured_output`、`engine`、`started`、`uptime_s`、`cache_max_tokens`、
`context`、`concurrency`、`dialects`、`vision`、`image_generation`、
`activity`、`last_timings`（上一请求的 llama.cpp 命名计时）、`vram`、`machine`。
给"宁问不猜"的客户端用；其余看 `/metrics`。

### 3.7 `GET /props`、`GET /slots` — llama.cpp 兼容

- `/props`：采样默认值（`default_generation_settings.params`：temperature、
  top_p、top_k、n_predict 等）、`total_slots`、`model_alias`、chat template、
  modalities（`server.py:8619`）。
- `/slots`：槽位数组（`id`、`n_ctx`、`is_processing`、`n_prompt_tokens`）。
  槽位数量随 `--parallel` 配置。
- `POST /completion`：Hy4 Flash 家族的兼容补全入口（`_hy4_flash_completion`），
  Qwen4 不用它。

### 3.8 `POST /v1/images/generations` — 图像生成

仅当配置了图像模型。
生成的图用 `GET /v1/images/files/<name>` 取（32 位随机 hex 名即访问凭证，
服务器只保留最新几张，`server.py:8269`）。

## 4. 运维 API

> ⚠️ Origin 防护：`/load`、`/unload`、`/settings`、`/config`、`/slots/*`、
> `/v1/load`、`/v1/unload`、`/v1/vram` 这些**控制类端点只接受"Strata 自己的页面
> 发来的 JSON"或非浏览器客户端**（无 Origin 头即可，`server.py:8385` 一带）。
> 从其他网站的浏览器页面里 fetch 会被 403；curl / 脚本 / 后端服务不受影响。
> 只读端点（`/metrics`、`/status`、`/v1/*` 推理）没有此限制；
> 跨域浏览器调用可配 `cors_origins`（对 `/v1/` 路由生效）。

### 4.1 加载 / 卸载

```bash
curl -s -X POST http://127.0.0.1:8080/load      # 立即加载（预热）
curl -s -X POST http://127.0.0.1:8080/unload    # 立即归还 GPU（请求间隙）
curl -s -X POST "http://127.0.0.1:8080/unload?wait=30"   # 等在途请求结束
curl -s -X POST http://127.0.0.1:8080/v1/load   # JSON 版（返回状态 + v1_status）
curl -s -X POST http://127.0.0.1:8080/v1/unload
```

模型忙（有请求在跑/排队）时 `/unload` 返回 409 `{"status": "busy"}`；
`/load` 遇 GPU 忙返回 503 带 `Retry-After`。

### 4.2 `POST /v1/vram` — 调整显存预留（#533）

```bash
curl -s -X POST http://127.0.0.1:8080/v1/vram \
  -H "Content-Type: application/json" \
  -d '{"reserve_mib": 2048}'          # 给其他程序留 2 GiB；null = 回到启动值
  # 可选 "device": 0 只动指定卡
```

### 4.3 `/settings` 与 `/config`

- `GET /settings`：共享采样默认值（`{"shared": bool, "defaults": {...}}`）。
  `POST /settings`（body `{"defaults": {...}}`）改所有客户端的默认值——
  仅 Strata 自己的页面可改。
- `GET /config`：run config 的只读视图（#564）。`POST /config`
  （body `{"set": {...}}`）只能改少数文档化键，改前自动备份，下次启动生效；
  同样仅 Strata 自己的页面可改。

### 4.4 其他

- `GET /mcp`：MCP server 列表、状态与工具数（`server.py:8247`）。
- `GET /api/expert-heat`：专家热度数据，Web UI 的 Experts 页用（#5723，
  `serve/expert_heat.py`）。
- `GET /`：内置 Web UI（chat/images/monitor/experts/about 五个标签页）。

## 5. 错误码约定

| HTTP | type / code | 场景 |
|---|---|---|
| 400 | `invalid_request_error` | body 不是 JSON 对象、采样字段类型错、stop_strings 非法等 |
| 401 | `authentication_error` | 缺/错 api_key（消息会提示 key 的来源） |
| 403 | — | 外部Origin 调控制类端点、Origin 不在 `cors_origins`/`trusted_origins` |
| 404 | `model_not_found` / `not_found` | 模型名不存在；responses 无状态端点 |
| 409 | `model_busy` | `/unload` 时有请求在跑 |
| 429 | `rate_limit_error`（`admission_full` / `queue_wait_timeout`） | 推理准入满 / 排队超时，带 `Retry-After` |
| 502 | `structured_output_failed` | 结构化输出约束校验失败 |
| 503 | `server_error`（`server_draining` 等） | 实例排空、GPU 忙、引擎启动中/死亡/卡住，多带 `Retry-After` |

`/v1/responses` 的错误包一层 Responses 形状（`responses_error_body`）。

## 6. CLI 对应物

- `strata monitor`：交互七视图（Overview/Serving/Requests/Engine/Hardware/Logs/Connect），
  Overview 数据同样来自 `/metrics`（`strata_cli/monitor.py:318`）。
- `strata status` / `strata logs` / `strata launch --status`：只读观测。
- `strata connect <app> --check`：按目标客户端（Claude Code、Codex 等）的方式
  发一个 prompt + 一个 tool call 验证连通。
