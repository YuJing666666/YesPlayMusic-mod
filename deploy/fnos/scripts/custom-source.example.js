/**
 * 洛雪音乐（LX Music）规范自定义音源脚本示例
 * Aura Music 原生支持在 Node 沙箱中执行此类脚本
 */

const { EVENT_NAMES, request, on, send } = lx;

on(EVENT_NAMES.update, ({ name, log }) => {
  log.info(`Update event received: ${name}`);
});

send('inited', {
  status: true,
  openDev: false,
  name: '默认社区音源示例',
  version: '1.0.0',
  author: 'AuraMusic Community',
  description: '支持通过设置页面或挂载文件热替换抓取规则',
  sources: {
    kw: {
      name: '酷我音乐',
      type: 'music',
      actions: ['musicUrl', 'lyric'],
      qualitys: ['128k', '320k', 'flac'],
    },
  },
});
