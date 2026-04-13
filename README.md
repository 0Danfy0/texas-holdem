# Texas Hold'em — 德州扑克在线对战

## 本地开发

```bash
# 安装依赖
cd server && npm install
cd ../client && npm install

# 启动（方式一：一键启动）
bash start.sh

# 启动（方式二：分别启动）
# 终端1：
cd server && npm start
# 终端2：
cd client && npm run dev
```

打开 http://localhost:3000 创建房间，分享房间码给朋友即可开打。

## 部署到公网（Railway）

### 1. 部署后端
```bash
cd server
railway login
railway init
railway up
```
Railway 会自动分配一个公网 URL，例如 `https://xxx.up.railway.app`

### 2. 部署前端
修改 `client/.env`:
```
VITE_SERVER_URL=https://xxx.up.railway.app
```

```bash
cd client
npm run build
railway up
```

### 3. 多人访问
朋友打开前端 URL，输入房间码即可加入。

## 游戏规则速查

- 每人 2 张底牌 + 5 张公共牌
- 牌型大小：皇家同花顺 > 同花顺 > 四条 > 葫芦 > 同花 > 顺子 > 三条 > 两对 > 一对 > 高牌
- 每局 1000 筹码
- 行动计时：单次 10s + 累计 20s，超时自动托管弃牌

## 进阶功能（Phase 2）

- [ ] 盲注轮换
- [ ] 旁观者模式
- [ ] 游戏回放
- [ ] 表情/聊天
- [ ] 积分排行榜
- [ ] 自定义规则配置
