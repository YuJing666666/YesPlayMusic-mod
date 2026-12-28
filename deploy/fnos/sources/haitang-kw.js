/**
 * 海棠酷我 320K 精简音源（替代已失效的 flower/grass/huibq/lx/qdy）
 * - 自动校验/解析 Kuwo MUSICRID
 * - 通过 musicapi.haitangw.net/music/kw.php 获取真实 320K (M800) 直链
 */
const { EVENT_NAMES, request, on, send } = lx;

function httpGet(url, opts = {}) {
  return new Promise((resolve, reject) => {
    request(url, { method: 'GET', timeout: 4500, follow_max: 0, ...opts }, (err, resp, body) => {
      if (err) return reject(err);
      resolve({ resp, body });
    });
  });
}

async function resolveKuwoRid(musicInfo) {
  const rawId = String(musicInfo.kuwoRid || musicInfo.songmid || musicInfo.id || '').trim();
  if (musicInfo.kuwoRid && /^\d+$/.test(String(musicInfo.kuwoRid))) {
    return String(musicInfo.kuwoRid);
  }
  const name = String(musicInfo.name || musicInfo.title || '').trim();
  const singer = String(musicInfo.singer || musicInfo.artist || '').trim();
  if (!name) return /^\d+$/.test(rawId) ? rawId : '';
  const searchUrl = `http://search.kuwo.cn/r.s?client=kt&all=${encodeURIComponent(name + ' ' + singer)}&pn=0&rn=5&ft=music&rformat=json&encoding=utf8`;
  const { body } = await httpGet(searchUrl);
  let data = body;
  if (typeof data === 'string') {
    try { data = JSON.parse(data.replace(/'/g, '"')); } catch { return ''; }
  }
  const first = data?.abslist?.[0];
  return first?.MUSICRID ? String(first.MUSICRID).replace('MUSIC_', '') : '';
}

on(EVENT_NAMES.request, async ({ source, action, info }) => {
  if (action !== 'musicUrl' || source !== 'kw') {
    throw new Error('Unsupported action/source');
  }
  const rid = await resolveKuwoRid(info?.musicInfo || {});
  if (!rid) throw new Error('No Kuwo RID');
  const level = info?.type === 'flac' ? 'flac' : info?.type === '128k' ? '128k' : '320k';
  const apiUrl = `https://musicapi.haitangw.net/music/kw.php?type=mp3&id=${encodeURIComponent(rid)}&level=${level}`;
  const { resp, body } = await httpGet(apiUrl);
  const loc = resp?.headers?.location || resp?.headers?.Location || '';
  if (typeof loc === 'string' && loc.startsWith('http')) return loc;
  if (typeof body === 'string' && body.trim().startsWith('http')) return body.trim();
  if (body && typeof body === 'object' && typeof body.url === 'string' && body.url.startsWith('http')) {
    return body.url;
  }
  return apiUrl;
});

send(EVENT_NAMES.inited, {
  status: true,
  openDev: false,
  name: '海棠酷我 320K',
  version: '1.0.0',
  author: 'YesPlayMusic-mod',
  description: '精简酷我 320K 直链解析音源（实测可用，零冗余死链）',
  sources: {
    kw: {
      name: '酷我音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '320k', 'flac'],
    },
  },
});
