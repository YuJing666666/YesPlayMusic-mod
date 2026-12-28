# fnOS 线上部署定制层（`:8365`）

本目录收编了飞牛 NAS（`100.109.89.37:/vol1/1000/docker/yesplaymusic/`）线上正在运行的定制配置与产物，与仓库根目录上游 `YesPlayMusic` 源码（`src/`、`public/`、`vue.config.js`）隔离存放，避免后续同步上游时产生冲突。

## 架构概览

```text
浏览器（YesPlayMusic ./dist + aura-inject.js + custom-upgrade.css）
   │
   ▼  nginx.conf（端口 8365）
   ├─ /api/search、/api/lyric、/api/song/url、/api/song/sources、
   │  /api/track/、/api/custom-sources、/api/user-config、/api/stream、/multi-api/
   │     └─► aura-music-backend（node:20-alpine，Fastify 5）
   │           ├─ 内置适配器：netease / kuwo / kugou / bilibili
   │           ├─ AudioGateway：时长与物理体积下限校验、自动切换完整版
   │           └─ LX 落雪自定义源：sources/*.js（当前启用 qdy.js）
   │
   └─ 其余 /api/*
         └─► NeteaseCloudMusicApi（fogforest/yesplaymusic:latest 内置，待后续拆分升级）
               └─► unblockneteasemusic（pan93412/unblock-netease-music-enhanced）
```

## 目录说明

- `docker-compose.yml`：线上三容器编排文件
- `nginx.conf`：当前线上反代配置
- `inject/`：挂载到线上 `dist/` 的前端定制层（`live-index.html`、`aura-inject.js`、`index.v2.js`、`custom-upgrade.css`）
- `backend/`：`aura-music-backend` 的 `package.json`、`package-lock.json` 与编译产物 `dist/index.js`（注：原始 `backend/src/` 未在 NAS 保留，后续可按模块反向拆分）
- `sources/`：落雪自定义音源脚本及启停状态 `states.json`
- `scripts/custom-source.example.js`：自定义音源模板

## 2026-12-28 已合入修复

已在 `backend/dist/index.js` 中修复（线上原版备份于 `fnos:/vol1/1000/docker/yesplaymusic/backups/fix-20261228/`）：
1. 收紧 `verifyAudioFullness` 物理体积下限校验，拦截 6s 错配 / ~1.16MB 试听切片（如 `185811`《青花瓷》、`2096458223`《锤子》自动切换 B 站完整版）。
2. 酷我返回码率改为按实际文件体积与时长估算，不再写死 `320000`。
3. `/api/song/sources` 为每个音源增加 6s 独立超时，避免单源卡死拖垮整个探测列表。
4. `/api/song/url` 的 LX 自定义源回退范围从 `["kw", "wy"]` 扩充至 `["kw", "wy", "tx", "kg"]`。

## 后续演进建议

1. 拆掉 EOL Node 14 底座：前端改为独立 `nginx:alpine`（同时清理 `nginx.conf` 乱码注释与静态缓存头），网易云 API 改为独立 `NeteaseCloudMusicApiEnhanced`。
2. 实测并清理 `sources/` 下停用的 4 个脚本，补一个轻量的曲目/耗时冒烟检查脚本。
3. 如需长期加功能，将 `backend/dist/index.js` 拆分回 `backend/src/` 模块。
