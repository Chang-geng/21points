# 21点 · 星辰牌局

现代精致的二次元/轻休闲网页卡牌游戏，支持**人机对战**（本地单机）与**多人实时联机**两种模式。核心规则严格遵循 [`docs/21点.md`](docs/21点.md)。

## 功能特性

- **专属牌面**：四花色（星辰 / 月亮 / 太阳 / 花朵）SVG 图标 + 国王、皇后两张特殊王牌，54 张牌（52 普通 + 2 王牌）。
- **特殊机制**：抽到未作废的国王/皇后锁定 20 点；继续要牌会使其作废（0 点），后续再抽到另一张王牌可重新生效；双王共存按国王 20 结算。
- **结算优先级**：21点 > 国王20 > 皇后20 > 普通20 > 19~1 > 爆牌/作废(0)。
- **视觉动效**：CSS 3D 翻牌、发牌入场动画、金色护盾光效（锁定 20 点）、作废王牌灰暗 + "已作废 (0点)" 角标、结算面板。
- **人机模式**：1~3 名 AI 对手，基础策略（持王牌必停、≤15 要牌、≥16 停牌）。
- **联机模式**：创建/加入房间（5 位短码）、AI 补位、准备、回合倒计时、**服务端权威 + 暗牌数据隔离**（防抓包作弊）。

## 目录结构

```
21/
├── docs/21点.md            # 规则文档（唯一权威）
├── shared/                   # 纯 TypeScript 核心引擎（单机/联机共用）
│   └── src/
│       ├── types.ts          # 牌、玩家、状态、点数类型
│       ├── cards.ts          # 54 张牌堆 + 洗牌
│       ├── scoring.ts        # 算分 / 优先级 / 爆牌判定
│       ├── ai.ts             # AI 策略
│       ├── GameEngine.ts     # 状态机 + 暗牌隔离视图
│       ├── protocol.ts       # 联机协议类型
│       └── __tests__/GameEngine.test.ts
├── client/                   # 前端 React + Vite + Tailwind
│   └── src/
│       ├── components/       # 牌面、座位、牌桌、结算面板
│       ├── screens/          # 首页 / 人机 / 联机
│       ├── game/             # useLocalGame / useOnline / socket
│       └── suits.tsx         # SVG 花色与王牌图标
└── server/                   # Socket.IO 联机服务端
    └── src/
        ├── index.ts          # HTTP + Socket.IO 引导与事件路由
        └── room.ts           # 服务端权威房间（大厅/对局/倒计时/AI）
```

## 技术栈

- **前端**：React 18 + TypeScript + Vite 6 + Tailwind CSS 3 + Socket.IO Client
- **服务端**：Node + Express + Socket.IO（`tsx` 直接运行 TypeScript）
- **核心引擎**：`shared/` 内的纯 TypeScript 模块，无任何 I/O，单机与联机共用同一套规则，配 Vitest 单元测试
- **包管理**：npm workspaces（`shared` / `client` / `server`）

## 快速开始

```bash
# 1. 安装依赖（根目录）
npm install

# 2. 运行引擎单元测试
npm test

# 3. 启动前端（开发，默认 http://localhost:5173）
npm run dev:client

# 4. 启动联机服务端（默认 http://localhost:3001，开发时 vite 已代理 /socket.io）
npm run dev:server
```

打开前端页面即可：
- **人机对战**：无需后端，直接选择 AI 数量开局。
- **联机对战**：先启动服务端，再创建/加入房间。

## 构建与部署

### 构建静态产物

```bash
npm run build          # 输出到 client/dist/
```

产物为纯静态站点，仅打开 `client/dist` 时**人机模式可直接运行**。

### 联机服务端

服务端是独立 Node 进程（Socket.IO 服务端权威，需长连接，无法作为静态站点托管）：

```bash
npm run start:server   # 或 cd server && npx tsx src/index.ts
```

环境变量：

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `PORT` | 服务端监听端口 | `3001` |

服务端若检测到 `client/dist` 存在，会同时托管前端静态产物（单域名部署）。

### 联机服务器地址配置

前端通过构建时环境变量 `VITE_SERVER_URL` 指定联机服务端地址（Vite 会在构建时内联该值）：

```bash
# 在 client/ 下创建 .env（可参考 client/.env.example）
# client/.env：
VITE_SERVER_URL=https://your-server.example.com

npm run build
```

- **不设置**：回退到同源（适合静态页与服务端同域部署，或本地开发走 vite 代理）。
- **设置了**：前端直连该地址的 Socket.IO 服务。

### 发布到 Qoder Sites

1. 构建静态产物：`npm run build`，得到 `client/dist/`。
2. 在 Qoder Sites 中发布该静态目录（`client/dist`）。纯静态托管下，**人机模式开箱即用**。
3. 联机服务端需另行部署到支持长连接的 Node 环境（如 VPS / Railway / Render / Fly.io）。
4. 若要在 Qoder Sites 的静态站点上启用联机，构建时把 `VITE_SERVER_URL` 指向第 3 步的服务端公网地址（注意 Socket.IO 需要 CORS 允许；服务端已默认 `cors: origin '*'`）。

> 说明：Qoder Sites 的静态托管适合前端页面；Socket.IO 房间服务为有状态长连接服务，需独立部署，两者通过 `VITE_SERVER_URL` 打通。

## 核心引擎用法（示例）

```ts
import { GameEngine, decideAIAction, computeHandScore } from '@card21/shared';

const engine = new GameEngine([
  { id: 'you', name: '你', isAI: false },
  { id: 'ai-1', name: 'AI · 1', isAI: true },
]);

engine.chooseAction('you', 'hit');          // 要牌
engine.chooseAction('ai-1', 'stand');        // 停牌

const view = engine.getView('you');          // 面向某玩家的视图（暗牌隔离）
const full = engine.getState();              // 权威完整状态（含所有暗牌）
```

引擎由显式方法调用驱动（无定时器），单机由 `useLocalGame` 驱动 AI，联机由服务端 `Room` 驱动，二者复用同一 `GameEngine`，保证零误差规则。
