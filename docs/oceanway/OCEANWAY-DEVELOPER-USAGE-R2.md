# OceanWay 开发者用量运行时 R2

> 状态：`LOCAL_IMPLEMENTATION_CANDIDATE / NOT_MIGRATED / NOT_DEPLOYED`

## 结果

`/usage` 与 `/usage/:requestId` 已改为只调用同源 `/api/developer/usage`。接口以当前
`oceanway_session` 用户为唯一身份，不读取 Retail Portal Cookie、旧 Session 或外部
Portal。原 `/api/retail/portal/**`、Retail adapter、客户端和契约运行时代码已退役。

当前站点产生的用量从追加式积分消费/退款流水投影：消费显示 `settled`，存在对应退款时
显示 `released`，详情保持只读，不触发重试、退款或再次扣费。已经导入目标 PostgreSQL
的旧 sub2api 用量快照可按 `target_user_id` 查询，并显示输入、输出、缓存 Token；旧站
`actual_cost` 明确标记为 `LEGACY_CREDIT / 旧站原始计量`，不会冒充 OceanWay 积分。

迁移 API Key 的 Apply 现在同时写入不可变旧站快照表和正式
`developer_api_keys`：原 Key 仅在进程内短暂出现，正式表使用独立
`OCEANWAY_API_KEY_ENCRYPTION_KEY` 加密和 `OCEANWAY_API_KEY_HMAC_PEPPER` HMAC，稳定
`source + source_id` 保证重复 Apply 不新增 Key。鉴权不再要求 `ow_` 前缀，因此旧 Key
可以按原值认证；新建 Key 仍使用 `ow_live_` 前缀。

公开 `/v1/models`、`/v1/chat/completions`、`/v1/responses`、`/v1/messages`、图片、音频
和视频创建入口已接到现有系统模型代理。公开请求只接受用户 Key，服务端将逻辑模型映射为
后台上游模型，再使用独立 Worker 身份进入同一积分预扣、请求指纹、失败退款和安全出站链路；
用户 Key 与内部渠道地址都不会转发或返回。`Idempotency-Key` / `X-Client-Request-Id` 会按
Key 作用域生成稳定账务身份，同一身份不同正文会拒绝而不是重复调用。新消费流水会保存
`request_source=api` 和具体 `developer_api_key_id`，因此 `/usage` 可以按 Key 查询新 API 用量。
旧 Key 的 IP 白/黑名单、每分钟请求数和最大并发也会在 Apply 时写入正式 Key 表并由入口执行。
旧站 `quota/used` 原值同时保存在不可变迁移快照中；由于旧额度单位尚未与 OceanWay 积分冻结映射，
当前不会把它误当成新的可消费额度或静默重置 `used`，正式切换前必须完成逐 Key 的单位核对。
每分钟请求数使用现有 PostgreSQL 速率限制器，在数据库不可用时降级到进程内保护；流式请求
的并发租约持续到响应读取/取消结束。当前最大并发计数仍是单 Web 进程范围，多实例部署前必须
增加共享租约或把该字段明确限制为单实例契约。

## 数据语义

- OceanWay 积分与旧站原始计量分别汇总，禁止跨单位求和。
- 积分余额、消费、退款、每日钱包和商品权益在 PostgreSQL 中统一保留八位小数；余额类
  界面默认显示两位，单笔用量详情保留原始 Decimal 字符串，避免小于 `0.01` 的 API
  消费被显示或结算为零。
- 用户只能查询自己的用量；不存在和不属于当前用户都返回同一 404 语义。
- Key 名称只从当前用户的已迁移 Key 映射读取；内部 Channel、Group、上游账号和 Token
  不进入响应。
- 旧历史表位于当前 OceanWay 目标数据库，是一次性迁移后的本地事实，不代表旧服务运行
  时依赖；旧服务仍保持运行，当前切片未读取真实旧库。
- IP 规则只读取经过 `VOZEB_PRO_TRUSTED_PROXY_HOPS` 明确信任的转发链；未配置代理跳数时
  带 IP allowlist 的 Key 会失败关闭，不能直接信任客户端伪造的 `X-Real-IP`。

## 迁移候选已补齐

- Apply 现在以稳定幂等键写入余额 opening entry；重复 Apply 不会重置或重复增加余额。旧余额
  可在 `source-as-points` 模式下原值写入八位小数账本，并同时保留历史快照；超过八位小数
  会拒绝而不会静默截断。冻结余额仍保持快照状态，不会被误当作可用积分。
- 旧 Group/订阅必须通过 `OCEANWAY_SUB2API_PLAN_MAP_JSON` 显式映射到 OceanWay 套餐，
  重叠订阅逐条保留，并将当前有效项投影为用户套餐；没有映射时 Apply 会失败而不会猜测。
- 旧订单写入只读历史表，并在用户订单记录中以“历史订单”展示；不会写入当前支付订单、重复
  履约、退款或改变新站账务责任。旧站非终态订单仍需按责任方完成终态增量处理。
- 隔离 PostgreSQL 合成用户已完成登录、原密码、原 Key、余额、套餐、用量、历史订单的首次
  Apply、重复 Apply 和五类 fingerprint Verify；当前站点 API 已能读取 Key、历史用量和历史
  订单。该结果不代表真实旧库已审计或导入。
- dry-run 会输出密码兼容、账号、冻结/负余额、Key 状态/过期、API/网页用量、套餐映射和
  非终态订单分类；订阅 dry-run 不再遇到第一条未映射记录就停止，便于一次补全 plan map，
  而 Apply 仍拒绝任何未映射记录。

## 尚未完成

- 公开网关当前只开放模型查询与生成创建；异步视频/音频任务的公开轮询、取消仍需固定
  “任务 ID → 用户/Key/渠道/上游模型”查找契约，不能由客户端直接选择内部渠道；
- 旧冻结余额到可用积分的产品换算/解冻政策；
- 旧站非终态订单的终态增量责任与对账映射；
- 代表性合成用户通过生产等价 standalone、新 API 网关和配置后的 new-api 使用原 Key 的
  完整调用闭环（当前已使用本地 PostgreSQL和协议夹具验证原 Key、`0.00000001` 扣费、失败
  等额退款与幂等重放拒绝，尚无真实 new-api 调用）；
- 多实例公开 API 的共享最大并发租约与正式容量基准；
- 真实旧库只读审计、最终导入、部署、DNS、账本切换和旧服务关闭。

上述事项未完成前，不得把本地候选描述为迁移完成或生产可用。
