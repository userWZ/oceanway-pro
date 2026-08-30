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

## 数据语义

- OceanWay 积分与旧站原始计量分别汇总，禁止跨单位求和。
- 用户只能查询自己的用量；不存在和不属于当前用户都返回同一 404 语义。
- Key 名称只从当前用户的已迁移 Key 映射读取；内部 Channel、Group、上游账号和 Token
  不进入响应。
- 旧历史表位于当前 OceanWay 目标数据库，是一次性迁移后的本地事实，不代表旧服务运行
  时依赖；旧服务仍保持运行，当前切片未读取真实旧库。

## 迁移候选已补齐

- Apply 现在以稳定幂等键写入余额 opening entry；重复 Apply 不会重置或重复增加余额。旧余额
  原精度同时保留在历史快照；超过当前积分两位小数的源余额会拒绝 Apply，等待明确换算政策，
  冻结余额仍保持快照状态，不会被误当作可用积分。
- 旧 Group/订阅必须通过 `OCEANWAY_SUB2API_PLAN_MAP_JSON` 显式映射到 OceanWay 套餐，
  重叠订阅逐条保留，并将当前有效项投影为用户套餐；没有映射时 Apply 会失败而不会猜测。
- 旧订单写入只读历史表，并在用户订单记录中以“历史订单”展示；不会写入当前支付订单、重复
  履约、退款或改变新站账务责任。旧站非终态订单仍需按责任方完成终态增量处理。
- 隔离 PostgreSQL 合成用户已完成登录、原密码、原 Key、余额、套餐、用量、历史订单的首次
  Apply、重复 Apply 和五类 fingerprint Verify；当前站点 API 已能读取 Key、历史用量和历史
  订单。该结果不代表真实旧库已审计或导入。

## 尚未完成

- 公开 new-api 网关调用入口与 API 请求实时写入统一用量事实；
- 旧冻结余额到可用积分的产品换算/解冻政策，以及多于两位小数余额的正式处理；
- 旧站非终态订单的终态增量责任与对账映射；
- 代表性合成用户通过公开 new-api 网关使用原 Key 的完整调用闭环；
- 真实旧库只读审计、最终导入、部署、DNS、账本切换和旧服务关闭。

上述事项未完成前，不得把本地候选描述为迁移完成或生产可用。
