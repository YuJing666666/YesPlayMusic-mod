# fnOS 线上部署定制层（`:8365`）

本目录收编了飞牛 NAS（`100.109.89.37:/vol1/1000/docker/yesplaymusic/`）线上正在运行的定制配置与产物，与仓库根目录上游 `YesPlayMusic` 源码（`src/`、`public/`、`vue.config.js`）隔离存放，避免后续同步上游时产生冲突。

## 架构概览（四容器前后端分离）

```text
浏览器（YesPlayMusic ./dist + aura-inject.js + custom-upgrade.css）
   │
   ▼  yesplaymusic-web（nginx:alpine，端口 8365）
   ├─ /api/search、/api/lyric、/api/song/url、/api/song/sources、
   │  /api/track/、/api/custom-sources、/api/user-config、/api/stream、/multi-api/
   │     └─► aura-music-backend（node:20-alpine，Fastify 5，TLS 正常开启）
   │           ├─ 内置适配器：netease / kuwo / kugou / bilibili
   │           ├─ AudioGateway：时长与物理体积下限校验、自动切换完整版
   │           └─ LX 落雪自定义源：sources/*.js（当前启用 qdy.js）
   │
   └─ 其余 /api/*
         └─► yesplaymusic-ncm-api（node:20-alpine，@neteasecloudmusicapienhanced/api@4.35.0）
               └─► unblockneteasemusic（pan93412/unblock-netease-music-enhanced）
```

> 说明：`unblockneteasemusic` 使用 `UnblockNeteaseMusic Root CA` 签发的自签叶证书（`*.music.163.com`，到期时间 **`2027-03-14`**）且镜像内未附带 Root CA，因此仅 `ncm-api` 容器内保留 `NODE_TLS_REJECT_UNAUTHORIZED=0`；`yesplaymusic-web` 与 `aura-music-backend` 均正常校验 TLS。

## 目录说明

- `docker-compose.yml`：四容器分离编排文件
- `nginx.conf`：UTF-8 干净配置；仅对入口与无哈希定制文件禁缓存，带哈希资源与字体图片启用 7 天缓存
- `ncm-api/package.json`：独立网易云 API 依赖（`4.35.0`，兼容 Node 20 LTS；升级 Node 22 后可升至 `4.42+`）
- `inject/`：挂载到线上 `dist/` 的前端定制层（`live-index.html`、`aura-inject.js`、`index.v2.js`、`custom-upgrade.css`）
- `backend/`：`aura-music-backend` 的 `package.json`、`package-lock.json` 与编译产物 `dist/index.js`（白名单已纳入 `ncm-api`）
- `sources/`：落雪自定义音源脚本及启停状态 `states.json`
- `scripts/smoke-test.sh`：一键冒烟验证脚本（校验 Web、ncm-api、三首代表曲目及 `/api/song/sources` 耗时）
- `scripts/custom-source.example.js`：自定义音源模板

## 实测记录（2026-12-28）

### LX 音源脚本探测
- `qdy.js`（当前启用）：`wy: OK` | `tx: OK` | `kg: OK` | `kw: timeout`（已由 `/api/song/sources` 单源 6s 超时隔离）
- `huibq.js`：`lxmusicapi.onrender.com` 6s 超时
- 其余 3 个（`flower.js`、`grass.js`、`lx.js`）目前保持停用

### 线上冒烟验证（`scripts/smoke-test.sh`）
- `/`、`song/detail`、`album/new`：均 `HTTP 200`
- `晴天 (186016)`：`1.33s`，网易云官方完整 `4.32MB`
- `青花瓷 (185811)`：`3.95s`，拦截酷我 6s 错配片段后自动切 B 站完整版（240s）
- `锤子 (2096458223)`：`1.73s`，拦截酷我 6s 错配片段后自动切 B 站完整版（153s）
- `/api/song/sources`：`6.47s` 稳定返回（原为 >15s 超时）
- 缓存头：`/` 与 `aura-inject.js` 为 `no-cache, must-revalidate`；带哈希 CSS 为 `public, max-age=604800`

### 线上回滚备份
- 切片/超时修复前：`fnos:/vol1/1000/docker/yesplaymusic/backups/fix-20261228/`
- 容器拆分前：`fnos:/vol1/1000/docker/yesplaymusic/backups/split-20261228/`
