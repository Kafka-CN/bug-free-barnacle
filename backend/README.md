# 拾卷游戏 API

ASP.NET Core 10 + PostgreSQL。服务端通过 Node.js 调用项目自有的三国开包引擎。Node 可执行文件须在服务账号的 PATH 中，或将 NOOBCARDS_NODE 设为绝对路径。网页仍可独立以本地存档模式运行。

## 运行与发布

在一个新建的游戏数据库中用 psql 执行一次 `psql -v ON_ERROR_STOP=1 -f backend/schema.sql`。连接参数使用常规 PostgreSQL 环境变量。运行账号需要对游戏表进行读写。在服务环境配置 `ConnectionStrings__Game` 为 Npgsql 连接字符串，勿将口令写入仓库或静态站点。开发时用 `dotnet run --project backend` 启动。发布使用 `dotnet publish backend -c Release -o outputs/noobcards-api`。IIS 站点需安装对应 ASP.NET Core Hosting Bundle。发布目录包含 worker 和卡牌规则。外部访问使用 HTTPS，浏览器与接口宜使用同源入口。配置中保留 /api 路由前缀，避免 IIS 再添加一层 /api。

## 接口

除注册和登录外，所有请求都发送 `Authorization: Bearer <token>`。会话有效期 14 天，退出后当前令牌失效。注册或登录返回 player 和 token。金额均为游戏内金币。命令中的 requestId 是调用者生成的 UUID，同一操作超时重试时复用。一次成功操作只能使用一个编号，复用编号提交不同操作返回 409。

| 方法与路径 | 请求与结果 |
|---|---|
| POST /api/accounts、POST /api/sessions | JSON 含 name、password。分别创建账号、登录。 |
| DELETE /api/session | 注销当前会话。 |
| GET /api/me | 返回余额、以十分之一为单位的累计开包经验 xpTenths、游戏状态 game、唯一卡牌实例、个人存档及版本。 |
| PUT /api/save | 提交 version 和 data 对象，仅覆盖个人进度。旧版本返回 409，重新读取后再合并。此对象不能改变资产或榜单。 |
| POST /api/rewards/basic | 提交 requestId。每五分钟可领五包群雄卷。 |
| POST /api/packs/open | 提交 requestId、choice。choice 可以是库存卡包 ID、付费商品 ID，或等级奖励 free_hero。服务器结算，返回 booster.cards，每张带 instanceId。 |
| GET /api/listings | 最近 100 个可购买的挂单。 |
| POST /api/listings | 提交 requestId、cardId、price。返回 listingId。 |
| POST /api/listings/{id}/cancel 或 /buy | 提交 requestId。成交时锁定双方账户、核验归属与余额，并在同一事务转卡、结算和记录成交。 |
| GET /api/rankings | 返回前 100 名有开包记录的账号。按服务端累计开包经验排名，同分并列。 |

服务器首次注册时按现有游戏的初始库存和金币发放。它不会从浏览器导入资产。发包、金币、卡牌、交易以及排名只接受相应操作接口。正式开放自由注册的交易市场前，应决定如何处理用多个新账号转移初始福利的情况。当前游戏没有对战裁判，对战积分另需实现玩法规则。

## 集成验证

在专用于测试的本机数据库应用 schema.sql 并启动 API，将 TEST_API 指向本机的 /api，然后运行 `node backend/tests/integration.mjs`。测试创建临时账号并实际完成交易。
