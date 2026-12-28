"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/index.ts
var import_fastify = __toESM(require("fastify"));
var import_cors = __toESM(require("@fastify/cors"));
var import_sensible = __toESM(require("@fastify/sensible"));

// src/routes/api.ts
var import_axios6 = __toESM(require("axios"));

// src/adapters/netease.ts
var import_axios = __toESM(require("axios"));
var NETEASE_API = "https://music.163.com/api";
var NeteaseAdapter = class {
  static client = import_axios.default.create({
    baseURL: NETEASE_API,
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      "Referer": "https://music.163.com/",
      "Cookie": "os=pc; osver=Microsoft-Windows-10-Professional-build-19042-64bit; appver=2.9.7.199837;"
    },
    timeout: 8e3
  });
  static async search(keyword, page = 1, limit = 20) {
    try {
      const offset = (page - 1) * limit;
      const res = await this.client.get("/search/get/web", {
        params: {
          s: keyword,
          type: 1,
          offset,
          limit
        }
      });
      const songs = res.data?.result?.songs || [];
      return songs.map((s) => {
        const artists = (s.artists || []).map((a) => a.name).join(", ") || "\u672A\u77E5\u6B4C\u624B";
        const albumName = s.album?.name || "\u672A\u77E5\u4E13\u8F91";
        const cover = s.album?.picUrl || s.artists?.[0]?.picUrl || "https://p2.music.126.net/6y-UleORITEDbvrOLj0QGg==/564049579527267.jpg";
        return {
          id: `netease_${s.id}`,
          originId: String(s.id),
          source: "netease",
          title: s.name,
          artist: artists,
          album: albumName,
          duration: Math.round((s.duration || 0) / 1e3),
          cover: cover.replace(/^http:/, "https:"),
          hasLossless: Boolean(s.hMusic || s.mMusic),
          qualities: ["128k", "320k", "flac"],
          rawMeta: s
        };
      });
    } catch (err) {
      console.error("[NeteaseAdapter.search error]", err.message);
      return [];
    }
  }
  static async getPlayUrl(originId, quality = "320k") {
    try {
      const directUrl = `https://music.163.com/song/media/outer/url?id=${originId}.mp3`;
      return {
        url: directUrl,
        quality,
        format: "mp3",
        headers: {
          Referer: "https://music.163.com/"
        }
      };
    } catch (err) {
      console.error("[NeteaseAdapter.getPlayUrl error]", err.message);
      return null;
    }
  }
  static async getLyric(originId) {
    try {
      const res = await this.client.get("/song/lyric", {
        params: {
          id: originId,
          lv: 1,
          kv: 1,
          tv: 1
        }
      });
      return {
        lrc: res.data?.lrc?.lyric || "",
        tlyric: res.data?.tlyric?.lyric || ""
      };
    } catch (err) {
      console.error("[NeteaseAdapter.getLyric error]", err.message);
      return { lrc: "" };
    }
  }
};

// src/adapters/kuwo.ts
var import_axios2 = __toESM(require("axios"));
var KuwoAdapter = class {
  static client = import_axios2.default.create({
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      "Referer": "https://www.kuwo.cn/"
    },
    timeout: 8e3
  });
  static async search(keyword, page = 1, limit = 20) {
    try {
      const url = `http://search.kuwo.cn/r.s?client=kt&all=${encodeURIComponent(keyword)}&pn=${page - 1}&rn=${limit}&uid=794762529&ver=kwplayer_ar_9.2.2.1&vipver=1&show_copyright_off=1&newsearch=1&ft=music&cluster=0&strategy=2012&encoding=utf8&rformat=json&vermerge=1&mobi=1`;
      const res = await import_axios2.default.get(url, { timeout: 8e3 });
      const data = typeof res.data === "string" ? JSON.parse(res.data.replace(/'/g, '"')) : res.data;
      const list = data.abslist || [];
      return list.map((item) => {
        const rid = String(item.MUSICRID || "").replace("MUSIC_", "");
        const artist = decodeURIComponent((item.ARTIST || "").replace(/\+/g, " "));
        const songName = decodeURIComponent((item.SONGNAME || "").replace(/\+/g, " "));
        const album = decodeURIComponent((item.ALBUM || "").replace(/\+/g, " "));
        return {
          id: `kuwo_${rid}`,
          originId: rid,
          source: "kuwo",
          title: songName,
          artist,
          album: album || "\u7CBE\u9009\u539F\u58F0",
          duration: Number(item.DURATION) || 0,
          cover: "https://p1.music.126.net/UeTuwE7pvjBpypWLudqukA==/3132508627578625.jpg",
          hasLossless: Boolean(item.hasLossless || item.N_MINFO?.includes("flac") || true),
          qualities: ["128k", "320k", "flac"],
          rawMeta: item
        };
      });
    } catch (err) {
      console.error("[KuwoAdapter.search error]", err.message);
      return [];
    }
  }
  static async getPlayUrl(originId, quality = "320k") {
    try {
      const format = quality === "flac" ? "flac" : "mp3";
      const url = `http://antiserver.kuwo.cn/anti.s?type=convert_url&rid=${originId}&format=${format}&response=url`;
      const res = await import_axios2.default.get(url, { timeout: 8e3 });
      const playUrl = String(res.data).trim();
      if (playUrl && playUrl.startsWith("http")) {
        return {
          url: playUrl,
          quality,
          format,
          headers: {
            Referer: "https://www.kuwo.cn/"
          }
        };
      }
      return null;
    } catch (err) {
      console.error("[KuwoAdapter.getPlayUrl error]", err.message);
      return null;
    }
  }
  static async getLyric(originId) {
    try {
      const url = `http://m.kuwo.cn/newh5/singles/songinfoandlrc?musicId=${originId}`;
      const res = await import_axios2.default.get(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)",
          "Referer": "https://m.kuwo.cn/"
        },
        timeout: 6e3
      });
      let data = res.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data.trim());
        } catch (e) {
        }
      }
      const lrclist = data?.data?.lrclist || [];
      if (Array.isArray(lrclist) && lrclist.length > 0) {
        const lrc = lrclist.map((item) => {
          const time = Number(item.time) || 0;
          const m = Math.floor(time / 60).toString().padStart(2, "0");
          const s = Math.floor(time % 60).toString().padStart(2, "0");
          const ms = Math.floor(time % 1 * 100).toString().padStart(2, "0");
          return `[${m}:${s}.${ms}]${item.lineLyric}`;
        }).join("\n");
        return { lrc };
      }
      return { lrc: "" };
    } catch (err) {
      return { lrc: "" };
    }
  }
};

// src/adapters/kugou.ts
var import_axios3 = __toESM(require("axios"));
var KugouAdapter = class {
  static client = import_axios3.default.create({
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      "Referer": "https://www.kugou.com/"
    },
    timeout: 8e3
  });
  static async search(keyword, page = 1, limit = 20) {
    try {
      const url = `https://songsearch.kugou.com/song_search_v2?keyword=${encodeURIComponent(keyword)}&page=${page}&pagesize=${limit}&userid=-1&clientver=&platform=WebFilter&tag=em&filter=2&iscorrection=1&privilege_filter=0`;
      const res = await this.client.get(url);
      const lists = res.data?.data?.lists || [];
      return lists.map((item) => {
        const hash = item.FileHash || item.HQFileHash || item.SQFileHash || item.Audioid;
        const songName = (item.SongName || "").replace(/<[\/]?em>/g, "");
        const artist = (item.SingerName || "").replace(/<[\/]?em>/g, "");
        const album = item.AlbumName || "\u7CBE\u9009\u5355\u66F2";
        return {
          id: `kugou_${hash}`,
          originId: hash,
          source: "kugou",
          title: songName,
          artist,
          album,
          duration: item.Duration || 0,
          cover: "https://static.kugou.com/common/images/default_cover.png",
          hasLossless: Boolean(item.SQFileHash),
          qualities: item.SQFileHash ? ["128k", "320k", "flac"] : ["128k", "320k"],
          rawMeta: item
        };
      });
    } catch (err) {
      console.error("[KugouAdapter.search error]", err.message);
      return [];
    }
  }
  static async getPlayUrl(originId, quality = "320k") {
    try {
      const url = `https://www.kugou.com/yy/index.php?r=play/getdata&hash=${originId}`;
      const res = await this.client.get(url, {
        headers: {
          Cookie: "kg_mid=2333;"
        }
      });
      const playUrl = res.data?.data?.play_url || res.data?.data?.play_backup_url;
      if (playUrl && playUrl.startsWith("http")) {
        return {
          url: playUrl,
          quality,
          format: "mp3",
          headers: {
            Referer: "https://www.kugou.com/"
          }
        };
      }
      return null;
    } catch (err) {
      console.error("[KugouAdapter.getPlayUrl error]", err.message);
      return null;
    }
  }
  static async getLyric(originId) {
    try {
      const url = `https://www.kugou.com/yy/index.php?r=play/getdata&hash=${originId}`;
      const res = await this.client.get(url, {
        headers: {
          Cookie: "kg_mid=2333;"
        }
      });
      return {
        lrc: res.data?.data?.lyrics || ""
      };
    } catch (err) {
      console.error("[KugouAdapter.getLyric error]", err.message);
      return { lrc: "" };
    }
  }
};

// src/adapters/bilibili.ts
var import_axios4 = __toESM(require("axios"));
var BilibiliAdapter = class {
  static _cookieHeader = "";
  static _cookieTime = 0;
  static client = import_axios4.default.create({
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Referer": "https://www.bilibili.com/"
    },
    timeout: 8e3
  });
  static async ensureCookies() {
    if (this._cookieHeader && Date.now() - this._cookieTime < 30 * 60 * 1e3) {
      return this._cookieHeader;
    }
    const jar = /* @__PURE__ */ new Map();
    const parseSetCookies = (sc) => {
      if (!Array.isArray(sc)) return;
      for (const line of sc) {
        const kv = String(line || "").split(";")[0];
        const eq = kv.indexOf("=");
        if (eq > 0) jar.set(kv.slice(0, eq).trim(), kv.slice(eq + 1).trim());
      }
    };
    try {
      const homeRes = await this.client.get("https://www.bilibili.com/", { validateStatus: () => true, timeout: 6e3 });
      parseSetCookies(homeRes.headers["set-cookie"]);
    } catch (e) {
    }
    try {
      const spiRes = await this.client.get("https://api.bilibili.com/x/frontend/finger/spi", { validateStatus: () => true, timeout: 5e3 });
      if (spiRes.data?.data?.b_3) jar.set("buvid3", spiRes.data.data.b_3);
      if (spiRes.data?.data?.b_4) jar.set("buvid4", spiRes.data.data.b_4);
    } catch (e) {
    }
    if (jar.size > 0) {
      this._cookieHeader = Array.from(jar.entries()).map(([k, v]) => `${k}=${v}`).join("; ");
      this._cookieTime = Date.now();
    }
    return this._cookieHeader;
  }
  static async search(keyword, page = 1, limit = 20) {
    try {
      const cookie = await this.ensureCookies();
      const url = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(keyword)}&page=${page}&page_size=${limit}`;
      const res = await this.client.get(url, {
        headers: cookie ? { Cookie: cookie } : {}
      });
      const result = res.data?.data?.result || [];
      return result.map((item) => {
        const bvid = item.bvid;
        const title = (item.title || "").replace(/<[\/]?em[^>]*>/g, "");
        const artist = item.author || "Bilibili Creator";
        let cover = item.pic || "";
        if (cover.startsWith("//")) cover = "https:" + cover;
        let duration = 0;
        if (item.duration) {
          const parts = String(item.duration).split(":").map(Number);
          if (parts.length === 2) duration = parts[0] * 60 + parts[1];
          if (parts.length === 3) duration = parts[0] * 3600 + parts[1] * 60 + parts[2];
        }
        return {
          id: `bilibili_${bvid}`,
          originId: bvid,
          source: "bilibili",
          title,
          artist,
          album: "Bilibili \u539F\u58F0/Live",
          duration,
          cover,
          hasLossless: false,
          qualities: ["128k", "320k"],
          rawMeta: item
        };
      });
    } catch (err) {
      console.error("[BilibiliAdapter.search error]", err.message);
      return [];
    }
  }
  static async getPlayUrl(originId, quality = "320k") {
    try {
      const cookie = await this.ensureCookies();
      const reqHeaders = cookie ? { Cookie: cookie } : {};
      const viewRes = await this.client.get(`https://api.bilibili.com/x/web-interface/view?bvid=${originId}`, { headers: reqHeaders });
      const cid = viewRes.data?.data?.cid;
      const realDuration = Number(viewRes.data?.data?.duration) || 0;
      if (!cid) return null;
      const playRes = await this.client.get(`https://api.bilibili.com/x/player/playurl?bvid=${originId}&cid=${cid}&fnval=16`, { headers: reqHeaders });
      const audioList = playRes.data?.data?.dash?.audio || [];
      if (audioList.length > 0) {
        audioList.sort((a, b) => (b.bandwidth || 0) - (a.bandwidth || 0));
        const targetAudio = audioList[0];
        const audioUrl = targetAudio.baseUrl || targetAudio.backupUrl?.[0];
        if (audioUrl) {
          return {
            url: audioUrl,
            backupUrl: targetAudio.backupUrl?.[0] || "",
            duration: realDuration,
            quality: "260k",
            format: "m4a",
            headers: {
              Referer: `https://www.bilibili.com/video/${originId}`,
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            }
          };
        }
      }
      const progRes = await this.client.get(`https://api.bilibili.com/x/player/playurl?bvid=${originId}&cid=${cid}&qn=64&fnval=1&platform=html5`, { headers: reqHeaders });
      const durl = progRes.data?.data?.durl?.[0];
      if (durl?.url) {
        return {
          url: durl.url,
          duration: realDuration,
          quality: "192k",
          format: "m4a",
          headers: {
            Referer: `https://www.bilibili.com/`,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
          }
        };
      }
      return null;
    } catch (err) {
      console.error("[BilibiliAdapter.getPlayUrl error]", err.message);
      return null;
    }
  }
  static async getLyric(originId) {
    return { lrc: "[00:00.00]Bilibili \u89C6\u9891\u539F\u58F0\uFF0C\u6682\u65E0\u5B98\u65B9\u6EDA\u5C4F\u6B4C\u8BCD\n[00:05.00]\u4EAB\u53D7\u97F3\u4E50\u4E0E\u753B\u9762\u5427\uFF5E" };
  }
};

// src/adapters/aggregator.ts
var MusicAggregator = class {
  static async search(options) {
    const { keyword, source = "aggregate", page = 1, limit = 20 } = options;
    if (source === "netease") {
      const tracks = await NeteaseAdapter.search(keyword, page, limit);
      return { tracks, total: tracks.length, page, source };
    }
    if (source === "kuwo") {
      const tracks = await KuwoAdapter.search(keyword, page, limit);
      return { tracks, total: tracks.length, page, source };
    }
    if (source === "kugou") {
      const tracks = await KugouAdapter.search(keyword, page, limit);
      return { tracks, total: tracks.length, page, source };
    }
    if (source === "bilibili") {
      const tracks = await BilibiliAdapter.search(keyword, page, limit);
      return { tracks, total: tracks.length, page, source };
    }
    const perSourceLimit = Math.max(12, Math.floor(limit / 2));
    const results = await Promise.allSettled([
      KuwoAdapter.search(keyword, page, perSourceLimit),
      NeteaseAdapter.search(keyword, page, perSourceLimit),
      BilibiliAdapter.search(keyword, page, 6)
    ]);
    let combined = [];
    for (const r of results) {
      if (r.status === "fulfilled" && Array.isArray(r.value)) {
        combined.push(...r.value);
      }
    }
    const seen = /* @__PURE__ */ new Set();
    const deduplicated = [];
    for (const track of combined) {
      const cleanTitle = track.title.toLowerCase().trim().replace(/[\s\(\)\[\]\-]/g, "");
      const cleanArtist = track.artist.toLowerCase().trim().slice(0, 6);
      const normalizedKey = `${cleanTitle}_${cleanArtist}_${track.source}`;
      if (!seen.has(normalizedKey)) {
        seen.add(normalizedKey);
        deduplicated.push(track);
      }
    }
    deduplicated.sort((a, b) => {
      let scoreA = (a.hasLossless ? 2 : 0) + (a.cover.includes("default") ? 0 : 2);
      let scoreB = (b.hasLossless ? 2 : 0) + (b.cover.includes("default") ? 0 : 2);
      return scoreB - scoreA;
    });
    return {
      tracks: deduplicated.slice(0, limit),
      total: deduplicated.length,
      page,
      source: "aggregate"
    };
  }
  static async getPlayUrl(trackId, quality = "320k") {
    const [source, ...rest] = trackId.split("_");
    const originId = rest.join("_");
    let result = null;
    switch (source) {
      case "netease":
        result = await NeteaseAdapter.getPlayUrl(originId, quality);
        break;
      case "kuwo":
        result = await KuwoAdapter.getPlayUrl(originId, quality);
        break;
      case "kugou":
        result = await KugouAdapter.getPlayUrl(originId, quality);
        break;
      case "bilibili":
        result = await BilibiliAdapter.getPlayUrl(originId, quality);
        break;
      default:
        break;
    }
    if (!result) {
      console.warn(`[Aggregator] Failed to get url for ${trackId}`);
      return null;
    }
    if (result.url.startsWith("http://") || source === "kuwo" || source === "bilibili" || source === "kugou" || source === "tencent") {
      const proxyUrl = `/multi-api/stream?url=${encodeURIComponent(result.url)}&source=${source}`;
      return {
        ...result,
        url: proxyUrl
      };
    }
    return result;
  }
  static async getLyric(trackId, meta) {
    const [source, ...rest] = trackId.split("_");
    const originId = rest.join("_");
    let lyricRes = { lrc: "" };
    switch (source) {
      case "netease":
        lyricRes = await NeteaseAdapter.getLyric(originId);
        break;
      case "kuwo":
        lyricRes = await KuwoAdapter.getLyric(originId);
        break;
      case "kugou":
        lyricRes = await KugouAdapter.getLyric(originId);
        break;
      case "bilibili":
        lyricRes = await BilibiliAdapter.getLyric(originId);
        break;
      default:
        break;
    }
    if (!lyricRes.lrc && meta?.title) {
      try {
        const fallbackSearch = await NeteaseAdapter.search(`${meta.title} ${meta.artist || ""}`, 1, 1);
        if (fallbackSearch.length > 0) {
          const fallbackLyric = await NeteaseAdapter.getLyric(fallbackSearch[0].originId);
          if (fallbackLyric.lrc) {
            return fallbackLyric;
          }
        }
      } catch (err) {
      }
    }
    return lyricRes;
  }
};

// src/core/streamProxy.ts
var import_undici = require("undici");
function isForbiddenHost(hostname) {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "0.0.0.0") {
    return true;
  }
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (host === "yesplaymusic" || host === "ncm-api" || host === "aura-backend" || host === "unblockneteasemusic") return true;
  return false;
}
async function handleStreamProxy(req, reply) {
  const query = req.query;
  if (!query.url) {
    return reply.status(400).send({ error: "Missing url parameter" });
  }
  const targetUrl = decodeURIComponent(query.url);
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return reply.status(400).send({ error: "Invalid URL protocol" });
    }
    if (isForbiddenHost(parsed.hostname)) {
      req.log.warn(`[StreamProxy] Blocked SSRF attempt to internal host: ${parsed.hostname}`);
      return reply.status(403).send({ error: "Access to internal resources is forbidden" });
    }
  } catch (err) {
    return reply.status(400).send({ error: "Invalid URL format" });
  }
  const source = query.source || "default";
  const forwardHeaders = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
  };
  if (source === "tencent") {
    forwardHeaders["Referer"] = "https://y.qq.com/";
    forwardHeaders["Origin"] = "https://y.qq.com";
  } else if (source === "netease") {
    forwardHeaders["Referer"] = "https://music.163.com/";
  } else if (source === "kugou") {
    forwardHeaders["Referer"] = "https://www.kugou.com/";
  } else if (source === "kuwo") {
    forwardHeaders["Referer"] = "https://www.kuwo.cn/";
  } else if (source === "bilibili") {
    forwardHeaders["Referer"] = "https://www.bilibili.com/";
  } else if (source === "migu") {
    forwardHeaders["Referer"] = "https://music.migu.cn/";
  }
  const clientRange = req.headers.range;
  if (clientRange) {
    forwardHeaders["Range"] = clientRange;
  }
  try {
    const upstreamRes = await (0, import_undici.request)(targetUrl, {
      method: "GET",
      headers: forwardHeaders,
      maxRedirections: 5
    });
    const status = upstreamRes.statusCode;
    if (status >= 400) {
      req.log.warn(`[StreamProxy] Upstream returned error status ${status} for ${targetUrl}`);
      return reply.status(502).send({ error: `Upstream error ${status}` });
    }
    const rawContentType = String(upstreamRes.headers["content-type"] || "").toLowerCase();
    const contentLength = Number(upstreamRes.headers["content-length"]) || 0;
    const rawContentRange = String(upstreamRes.headers["content-range"] || "");
    const crMatch = rawContentRange.match(/\/(\d+)\s*$/);
    const totalLength = crMatch ? Number(crMatch[1]) : contentLength;
    if (rawContentType.includes("text/html") || (rawContentType.includes("application/json") && (totalLength === 0 || totalLength < 15e4))) {
      req.log.warn(`[StreamProxy] Upstream returned non-audio content-type: ${rawContentType} (len=${totalLength})`);
      return reply.status(502).send({ error: "Upstream returned invalid non-audio stream" });
    }
    if (totalLength > 0 && totalLength < 15e4 && !targetUrl.includes("m4s")) {
      req.log.warn(`[StreamProxy] Rejected suspiciously small audio stream (${totalLength} bytes, likely client prompt ad)`);
      return reply.status(502).send({ error: "Audio stream too small or restricted" });
    }
    reply.status(status);
    const headersToPass = [
      "content-length",
      "content-range",
      "accept-ranges",
      "cache-control"
    ];
    for (const h of headersToPass) {
      const val = upstreamRes.headers[h];
      if (val !== void 0) {
        reply.header(h, val);
      }
    }
    if (source === "bilibili" || targetUrl.includes(".m4s") || targetUrl.includes(".m4a")) {
      reply.header("content-type", "audio/mp4");
    } else if (targetUrl.includes(".flac") || rawContentType.includes("flac")) {
      reply.header("content-type", "audio/flac");
    } else if (targetUrl.includes(".ogg") || rawContentType.includes("ogg")) {
      reply.header("content-type", "audio/ogg");
    } else {
      reply.header("content-type", "audio/mpeg");
    }
    if (!upstreamRes.headers["accept-ranges"]) {
      reply.header("accept-ranges", "bytes");
    }
    reply.header("access-control-allow-origin", "*");
    return reply.send(upstreamRes.body);
  } catch (err) {
    req.log.error(err, "Failed to proxy audio stream");
    return reply.status(502).send({ error: "Stream proxy failed", message: err.message });
  }
}

// src/core/lxSourceManager.ts
var import_node_fs = __toESM(require("fs"));
var import_node_path = __toESM(require("path"));
var import_node_vm = __toESM(require("vm"));
var import_axios5 = __toESM(require("axios"));
var import_node_crypto = __toESM(require("crypto"));
var LxCustomSourceManager = class _LxCustomSourceManager {
  static instance;
  sourcesDir = import_node_path.default.resolve(process.cwd(), "sources");
  configFile = import_node_path.default.resolve(process.cwd(), "config.json");
  loadedSources = /* @__PURE__ */ new Map();
  userConfig = { proxyEnabled: false, proxyAddress: "" };
  constructor() {
    this.loadUserConfig();
    this.initSources();
  }
  static getInstance() {
    if (!this.instance) {
      this.instance = new _LxCustomSourceManager();
    }
    return this.instance;
  }
  getUserConfig() {
    return { ...this.userConfig };
  }
  setUserConfig(cfg) {
    this.userConfig = { ...this.userConfig, ...cfg };
    try {
      import_node_fs.default.writeFileSync(this.configFile, JSON.stringify(this.userConfig, null, 2), "utf8");
      console.log("[LxCustomSourceManager] User config saved:", this.userConfig);
    } catch (e) {
      console.error("[LxCustomSourceManager] Failed to save user config:", e.message);
    }
    return this.getUserConfig();
  }
  loadUserConfig() {
    try {
      if (import_node_fs.default.existsSync(this.configFile)) {
        const raw = import_node_fs.default.readFileSync(this.configFile, "utf8");
        this.userConfig = { ...this.userConfig, ...JSON.parse(raw) };
      }
    } catch (e) {
      console.warn("[LxCustomSourceManager] Failed to read config.json:", e.message);
    }
  }
  getSourcesList() {
    return Array.from(this.loadedSources.values()).map((item) => ({ ...item.info }));
  }
  toggleSource(id, enabled) {
    const item = this.loadedSources.get(id);
    if (!item) return false;
    item.info.enabled = enabled;
    this.saveSourcesState();
    return true;
  }
  removeSource(id) {
    const item = this.loadedSources.get(id);
    if (!item) return false;
    try {
      if (import_node_fs.default.existsSync(item.info.filePath)) {
        import_node_fs.default.unlinkSync(item.info.filePath);
      }
    } catch (e) {
    }
    this.loadedSources.delete(id);
    this.saveSourcesState();
    return true;
  }
  addOrUpdateSource(code, filename) {
    if (!import_node_fs.default.existsSync(this.sourcesDir)) {
      import_node_fs.default.mkdirSync(this.sourcesDir, { recursive: true });
    }
    const metaMatch = code.match(/@name\s+([^\r\n]+)/);
    const name = metaMatch ? metaMatch[1].trim() : filename || "\u81EA\u5B9A\u4E49\u97F3\u6E90";
    const rawName = filename ? import_node_path.default.basename(filename) : `${name.replace(/[^a-zA-Z0-9_\u4e00-\u9fa5]/g, "_")}_${Date.now()}.js`;
    const safeName = rawName.endsWith(".js") ? rawName : `${rawName}.js`;
    const filePath = import_node_path.default.join(this.sourcesDir, safeName);
    try {
      import_node_fs.default.writeFileSync(filePath, code, "utf8");
      const loaded = this.loadSingleScript(filePath);
      if (loaded) {
        this.saveSourcesState();
        return { success: true, info: loaded.info };
      }
      return { success: false, error: "\u811A\u672C\u672A\u80FD\u6B63\u5E38\u521D\u59CB\u5316\uFF0C\u8BF7\u68C0\u67E5\u811A\u672C\u5185\u5BB9" };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
  initSources() {
    if (!import_node_fs.default.existsSync(this.sourcesDir)) {
      import_node_fs.default.mkdirSync(this.sourcesDir, { recursive: true });
    }
    const files = import_node_fs.default.readdirSync(this.sourcesDir).filter((f) => f.endsWith(".js"));
    console.log(`[LxCustomSourceManager] Found ${files.length} custom source scripts in ${this.sourcesDir}`);
    for (const f of files) {
      const p = import_node_path.default.join(this.sourcesDir, f);
      this.loadSingleScript(p);
    }
  }
  saveSourcesState() {
    const states = {};
    for (const [id, item] of this.loadedSources.entries()) {
      states[id] = item.info.enabled;
    }
    const stateFile = import_node_path.default.join(this.sourcesDir, "states.json");
    try {
      import_node_fs.default.writeFileSync(stateFile, JSON.stringify(states, null, 2), "utf8");
    } catch (e) {
    }
  }
  getStates() {
    const stateFile = import_node_path.default.join(this.sourcesDir, "states.json");
    try {
      if (import_node_fs.default.existsSync(stateFile)) {
        return JSON.parse(import_node_fs.default.readFileSync(stateFile, "utf8"));
      }
    } catch (e) {
    }
    return {};
  }
  loadSingleScript(filePath) {
    const code = import_node_fs.default.readFileSync(filePath, "utf8");
    const filename = import_node_path.default.basename(filePath);
    const id = filename;
    const versionMatch = code.match(/@version\s+([^\r\n]+)/);
    const authorMatch = code.match(/@author\s+([^\r\n]+)/);
    const descMatch = code.match(/@description\s+([^\r\n]+)/);
    const scriptVersion = versionMatch ? versionMatch[1].trim() : "1.0.0";
    const scriptAuthor = authorMatch ? authorMatch[1].trim() : "Community";
    const scriptDesc = descMatch ? descMatch[1].trim() : "";
    let meta = {
      id,
      name: filename,
      version: scriptVersion,
      author: scriptAuthor,
      description: scriptDesc,
      enabled: true,
      filePath,
      sources: {}
    };
    const states = this.getStates();
    if (states[id] !== void 0) {
      meta.enabled = states[id];
    }
    let requestHandler = null;
    const lxObject = {
      version: "2.0.0",
      env: "desktop",
      currentScriptInfo: {
        name: filename,
        version: scriptVersion,
        author: scriptAuthor,
        description: scriptDesc,
        rawScript: code.trim()
      },
      EVENT_NAMES: {
        update: "update",
        request: "request",
        inited: "inited"
      },
      on: (event, handler) => {
        if (event === "request") {
          requestHandler = handler;
        }
      },
      send: (event, data) => {
        if (event === "inited" && data) {
          meta.name = data.name || meta.name;
          meta.version = data.version || meta.version;
          meta.author = data.author || meta.author;
          meta.description = data.description || meta.description;
          meta.sources = data.sources || {};
          console.log(`[LxCustomSourceManager] \u2713 Loaded source: ${meta.name} (v${meta.version}) from ${filename}`);
        }
      },
      request: async (url, options, callback) => {
        try {
          const axiosConfig = {
            url,
            method: options.method || "GET",
            headers: options.headers || {},
            data: options.body || options.form || options.data,
            params: options.params,
            timeout: 12e3,
            validateStatus: () => true
          };
          if (this.userConfig.proxyEnabled && this.userConfig.proxyAddress) {
            const parsed = new URL(this.userConfig.proxyAddress);
            axiosConfig.proxy = {
              protocol: parsed.protocol.replace(":", ""),
              host: parsed.hostname,
              port: parseInt(parsed.port, 10) || 7890
            };
          } else {
            axiosConfig.proxy = false;
          }
          const res = await (0, import_axios5.default)(axiosConfig);
          if (typeof callback === "function") {
            callback(null, { statusCode: res.status, headers: res.headers }, res.data);
          }
        } catch (err) {
          if (typeof callback === "function") {
            callback(err, null, null);
          }
        }
      },
      utils: {
        buffer: {
          from: (data, encoding) => Buffer.from(data || "", encoding),
          bufToString: (buf, format) => Buffer.from(buf || "").toString(format)
        },
        crypto: {
          md5: (str) => import_node_crypto.default.createHash("md5").update(String(str || "")).digest("hex")
        }
      }
    };
    const sandbox = {
      console,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      Buffer,
      URL,
      URLSearchParams,
      TextEncoder,
      TextDecoder,
      crypto: import_node_crypto.default,
      process: { env: { NODE_ENV: "production" } },
      lx: lxObject,
      global: null,
      window: null,
      globalThis: null
    };
    sandbox.global = sandbox;
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    try {
      const context = import_node_vm.default.createContext(sandbox);
      import_node_vm.default.runInContext(code, context, { filename, timeout: 8e3 });
      const item = {
        info: meta,
        context,
        requestHandler
      };
      this.loadedSources.set(id, item);
      return item;
    } catch (err) {
      console.error(`[LxCustomSourceManager] \u2717 Failed to load ${filename}:`, err.message);
      return null;
    }
  }
  // 调度获取音乐链接：按顺序向已启用的音源请求（带单次 4.5s 超时与连续失败熔断）
  async resolveMusicUrl(source, songInfo, quality = "128k") {
    this._sourceHealth = this._sourceHealth || new Map();
    const enabledSources = Array.from(this.loadedSources.values()).filter((item) => item.info.enabled && item.requestHandler);
    for (const item of enabledSources) {
      if (item.info.sources && Object.keys(item.info.sources).length > 0 && !item.info.sources[source]) {
        continue;
      }
      const healthKey = `${item.info.name}:${source}`;
      const health = this._sourceHealth.get(healthKey);
      if (health && health.until > Date.now()) {
        console.log(`[LxCustomSourceManager] Skipping ${healthKey} (cooldown ${Math.ceil((health.until - Date.now()) / 1e3)}s left)`);
        continue;
      }
      try {
        console.log(`[LxCustomSourceManager] Trying source: ${item.info.name} for [${source}] ${songInfo.name || songInfo.songmid}...`);
        const handler = item.requestHandler;
        if (!handler) continue;
        const inputData = {
          action: "musicUrl",
          source,
          info: {
            type: quality,
            musicInfo: {
              songmid: songInfo.songmid || songInfo.id,
              name: songInfo.name || songInfo.title,
              singer: songInfo.singer || songInfo.artist,
              albumName: songInfo.albumName || songInfo.album,
              interval: songInfo.interval,
              _types: {},
              types: [],
              ...songInfo
            }
          }
        };
        const resultUrl = await Promise.race([
          handler(inputData),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout(4.5s)")), 4500))
        ]);
        if (resultUrl && typeof resultUrl === "string" && resultUrl.startsWith("http")) {
          this._sourceHealth.delete(healthKey);
          console.log(`[LxCustomSourceManager] \u2713 ${item.info.name} successfully resolved URL: ${resultUrl.slice(0, 60)}...`);
          return {
            url: resultUrl,
            quality,
            sourceName: item.info.name
          };
        }
        throw new Error("empty_url");
      } catch (err) {
        const fails = (health?.fails || 0) + 1;
        const until = fails >= 2 ? Date.now() + 10 * 60 * 1e3 : 0;
        this._sourceHealth.set(healthKey, { fails, until });
        console.warn(`[LxCustomSourceManager] ${item.info.name} [${source}] failed (${fails}x${until ? ", cooldown 10m" : ""}) for ${songInfo.name}:`, err.message);
      }
    }
    return null;
  }
};

// src/routes/api.ts
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
var NETEASE_UPSTREAM_URL = process.env.NETEASE_API_URL || "http://yesplaymusic:3000";
var lxManager = LxCustomSourceManager.getInstance();
var searchCache = /* @__PURE__ */ new Map();
var SEARCH_CACHE_TTL = 10 * 60 * 1e3;
var songSourcesCache = /* @__PURE__ */ new Map();
var SOURCES_CACHE_TTL = 90 * 1e3;
function getCachedSearch(key) {
  const item = searchCache.get(key);
  if (!item) return null;
  if (Date.now() - item.time > SEARCH_CACHE_TTL) {
    searchCache.delete(key);
    return null;
  }
  return item.data;
}
function setCachedSearch(key, data) {
  if (searchCache.size > 500) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { time: Date.now(), data });
}
async function forwardToNetease(req, reply) {
  const upstreamPath = req.url.replace(/^\/api/, "");
  const targetUrl = `${NETEASE_UPSTREAM_URL}${upstreamPath}`;
  try {
    const res = await (0, import_axios6.default)({
      url: targetUrl,
      method: req.method,
      params: req.query,
      data: req.body,
      headers: {
        Cookie: req.headers.cookie || "",
        "User-Agent": req.headers["user-agent"] || "",
        "X-Real-IP": req.headers["x-real-ip"] || req.ip
      },
      validateStatus: () => true,
      timeout: 15e3
    });
    reply.status(res.status);
    for (const [k, v] of Object.entries(res.headers)) {
      if (k.toLowerCase() === "transfer-encoding") continue;
      reply.header(k, v);
    }
    return reply.send(res.data);
  } catch (err) {
    req.log.error(err, "Failed to forward to Netease API");
    return reply.status(502).send({ error: "Netease upstream failed", message: err.message });
  }
}
var apiRoutes = async (server) => {
  const cleanMatchStr = (s) => String(s || "").replace(/&#x27;|&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/&amp;/gi, "&").replace(/&nbsp;/gi, " ").toLowerCase().replace(/\s+|[^\w\u4e00-\u9fa5]/g, "");
  const getCoreArtist = (s) => {
    const first = String(s || "").split(/[,，/&|]|(?<=[\u4e00-\u9fa5])\s+(?=[A-Za-z])/)[0].trim();
    return cleanMatchStr(first) || cleanMatchStr(s);
  };
  const getCoreTitle = (s) => {
    const stripped = String(s || "").replace(/[\(\[（【][^()\[\]（）【】]*(feat|ft\.|with|prod|remaster)[^()\[\]（）【】]*[\)\]）】]/gi, "").trim();
    return cleanMatchStr(stripped) || cleanMatchStr(s);
  };
  const inferReferer = (u) => {
    const lu = String(u || "").toLowerCase();
    if (lu.includes("kuwo.cn")) return "https://www.kuwo.cn/";
    if (lu.includes("kugou.com")) return "https://www.kugou.com/";
    if (lu.includes("bilibili") || lu.includes("bilivideo")) return "https://www.bilibili.com/";
    if (lu.includes("163.com") || lu.includes("126.net")) return "https://music.163.com/";
    return "https://www.kuwo.cn/";
  };
  const readRangeChunk = async (u, start, end, referer) => {
    const res = await import_axios6.default.get(u, {
      timeout: 4500,
      maxRedirects: 5,
      responseType: "stream",
      validateStatus: (s) => s >= 200 && s < 400,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Referer: referer || inferReferer(u),
        Range: `bytes=${start}-${end}`
      }
    });
    const ct = String(res.headers["content-type"] || "").toLowerCase();
    const cl = Number(res.headers["content-length"]) || 0;
    const cr = String(res.headers["content-range"] || "");
    const crMatch = cr.match(/\/(\d+)\s*$/);
    const totalBytes = crMatch ? Number(crMatch[1]) : (res.status === 200 ? cl : 0);
    if (ct.includes("text/html") || ct.includes("text/plain") || (ct.includes("application/json") && (totalBytes === 0 || totalBytes < 15e4))) {
      try { res.data.destroy(); } catch (e) {}
      return { ok: false, reason: "bad_ct", ct, totalBytes };
    }
    const maxBytes = end - start + 1;
    const buf = await new Promise((resolve) => {
      const chunks = [];
      let total = 0;
      let done = false;
      const finish = (b) => {
        if (done) return;
        done = true;
        try { res.data.destroy(); } catch (e) {}
        resolve(b);
      };
      res.data.on("data", (c) => {
        chunks.push(c);
        total += c.length;
        if (total >= maxBytes) finish(Buffer.concat(chunks).subarray(0, maxBytes));
      });
      res.data.once("end", () => finish(Buffer.concat(chunks)));
      res.data.once("error", () => finish(Buffer.alloc(0)));
      setTimeout(() => finish(Buffer.concat(chunks)), 4500);
    });
    return { ok: buf.length > 0, buf, ct, totalBytes };
  };
  const verifyAudioFullness = async (u, opts = {}) => {
    try {
      const ref = opts.referer || inferReferer(u);
      const officialDurationSec = Number(opts.officialDurationSec) || 0;
      const first = await readRangeChunk(u, 0, 16383, ref);
      if (!first.ok || !first.buf || first.buf.length < 16) {
        return { ok: false, reason: first.reason || "empty" };
      }
      const b = first.buf;
      const totalBytes = first.totalBytes || 0;
      const isID3 = b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33;
      const isFlac = b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43;
      const isOgg = b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53;
      const isMpeg = b[0] === 0xff && (b[1] & 0xe0) === 0xe0;
      const isMp4 = b.length >= 8 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70;
      const isMkv = b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
      const isRiff = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46;
      if (!(isID3 || isFlac || isOgg || isMpeg || isMp4 || isMkv || isRiff)) {
        return { ok: false, reason: "bad_magic" };
      }
      let realDur = 0;
      if (isFlac && b.length >= 26 && (b[4] & 0x7f) === 0) {
        const sr = (b[18] << 12) | (b[19] << 4) | (b[20] >> 4);
        const samples = (b[21] & 0x0f) * 4294967296 + ((b[22] << 24) >>> 0) + (b[23] << 16) + (b[24] << 8) + b[25];
        if (sr > 0 && samples > 0) realDur = samples / sr;
      } else if (isID3 || isMpeg) {
        const id3Len = isID3 && b.length >= 10 ? 10 + (((b[6] & 0x7f) << 21) | ((b[7] & 0x7f) << 14) | ((b[8] & 0x7f) << 7) | (b[9] & 0x7f)) : 0;
        let scanBuf = b;
        let scanStart = id3Len;
        if (id3Len >= b.length - 64 && (totalBytes === 0 || totalBytes > id3Len + 256)) {
          const tail = await readRangeChunk(u, id3Len, id3Len + 4095, ref);
          if (tail.ok && tail.buf && tail.buf.length > 64) {
            scanBuf = tail.buf;
            scanStart = 0;
          }
        }
        const brV1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
        const brV2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
        const srV1 = [44100, 48000, 32000, 0];
        for (let i = Math.max(0, scanStart); i + 4 < scanBuf.length; i++) {
          if (scanBuf[i] === 0xff && (scanBuf[i + 1] & 0xe0) === 0xe0) {
            const ver = (scanBuf[i + 1] >> 3) & 3;
            const layer = (scanBuf[i + 1] >> 1) & 3;
            const bri = (scanBuf[i + 2] >> 4) & 15;
            const sri = (scanBuf[i + 2] >> 2) & 3;
            const pad = (scanBuf[i + 2] >> 1) & 1;
            const mode = (scanBuf[i + 3] >> 6) & 3;
            if ((ver === 3 || ver === 2 || ver === 0) && layer === 1 && bri > 0 && bri < 15 && sri < 3) {
              const br = (ver === 3 ? brV1[bri] : brV2[bri]) * 1e3;
              const sr = Math.floor(srV1[sri] / (ver === 3 ? 1 : ver === 2 ? 2 : 4));
              const flen = Math.floor((ver === 3 ? 144 : 72) * br / sr) + pad;
              const nextOk = flen >= 24 && i + flen + 2 <= scanBuf.length && scanBuf[i + flen] === 0xff && (scanBuf[i + flen + 1] & 0xe0) === 0xe0;
              if (nextOk) {
                const sideLen = ver === 3 ? (mode === 3 ? 17 : 32) : (mode === 3 ? 9 : 17);
                const xOff = i + 4 + sideLen;
                if (xOff + 12 <= scanBuf.length) {
                  const tag = scanBuf.toString("ascii", xOff, xOff + 4);
                  if ((tag === "Xing" || tag === "Info") && (scanBuf[xOff + 7] & 1)) {
                    const frames = scanBuf.readUInt32BE(xOff + 8);
                    if (frames > 0) realDur = frames * (ver === 3 ? 1152 : 576) / sr;
                  }
                }
                if (!realDur && totalBytes > id3Len && br > 0) {
                  realDur = (totalBytes - id3Len) * 8 / br;
                }
                break;
              }
            }
          }
        }
      }
      if (officialDurationSec > 45) {
        const minFullBytes = Math.max(65e4, Math.floor(officialDurationSec * 12e3));
        if (totalBytes > 0 && officialDurationSec > 60 && totalBytes < Math.floor(officialDurationSec * 10e3)) {
          return { ok: false, reason: "too_small", realDur: Math.round(realDur), totalBytes, officialDurationSec };
        }
        if (realDur > 0) {
          const ratio = realDur / officialDurationSec;
          const diff = Math.abs(realDur - officialDurationSec);
          if (ratio < 0.78 || (ratio > 1.28 && diff > 30)) {
            return { ok: false, reason: "duration_mismatch", realDur: Math.round(realDur), officialDurationSec, totalBytes };
          }
        } else if (totalBytes > 0 && officialDurationSec > 60 && totalBytes < minFullBytes) {
          return { ok: false, reason: "too_small", totalBytes, officialDurationSec };
        }
      }
      return { ok: true, realDur: Math.round(realDur), totalBytes };
    } catch (e) {
      return { ok: false, reason: e.message || "err" };
    }
  };
  const probeAudioUrl = async (u, opts = {}) => {
    const res = await verifyAudioFullness(u, opts);
    return Boolean(res.ok);
  };
  const findKuwoMatch = async (songName, artistName, officialDurationSec = 0) => {
    if (!songName) return null;
    try {
      const targetT = cleanMatchStr(songName);
      const coreT = getCoreTitle(songName);
      const targetA = cleanMatchStr(artistName);
      const wantDj = /dj|remix/i.test(songName);
      const wantLive = /live|现场|concert/i.test(songName);
      const wantInst = /伴奏|inst|instrumental/i.test(songName);
      const wantCover = /翻唱|cover/i.test(songName);
      const kwSearchUrl = `http://search.kuwo.cn/r.s?client=kt&all=${encodeURIComponent(songName + " " + artistName)}&pn=0&rn=20&ft=music&rformat=json&encoding=utf8`;
      const kwSearchRes = await import_axios6.default.get(kwSearchUrl, { timeout: 4e3 });
      let kwData = kwSearchRes.data;
      if (typeof kwData === "string") {
        try {
          kwData = JSON.parse(kwData.replace(/'/g, '"'));
        } catch (e) {
        }
      }
      if (!kwData || !Array.isArray(kwData.abslist) || kwData.abslist.length === 0) return null;
      const scored = kwData.abslist.map((x) => {
        const sName = cleanMatchStr(x.SONGNAME);
        const sCore = getCoreTitle(x.SONGNAME);
        const aName = cleanMatchStr(x.ARTIST);
        const rawTitle = String(x.SONGNAME || "").toLowerCase();
        const rawArtist = String(x.ARTIST || "").toLowerCase();
        const dur = Number(x.DURATION) || 0;
        let penalty = 0;
        if (!wantInst && (rawTitle.includes("\u4F34\u594F") || rawTitle.includes("inst") || rawTitle.includes("instrumental") || rawTitle.includes("\u548C\u58F0"))) penalty += 5e3;
        if (!wantCover && (rawTitle.includes("cover") || rawTitle.includes("\u7FFB\u5531"))) penalty += 5e3;
        if (!wantDj && (rawTitle.includes("dj") || rawTitle.includes("remix") || rawTitle.includes("\u4E32\u70E7") || rawTitle.includes("\u963F\u6811") || rawTitle.includes("\u963F\u82E5") || rawArtist.includes("dj") || rawArtist.includes("remix"))) penalty += 5e3;
        if (!wantLive && (rawTitle.includes("live") || rawTitle.includes("\u73B0\u573A") || rawTitle.includes("concert"))) penalty += 1500;
        if (rawTitle.includes("\u7247\u6BB5") || rawTitle.includes("\u8BD5\u542C") || rawTitle.includes("preview") || rawTitle.includes("\u94C3\u58F0") || dur < 45) penalty += 5e3;
        if (rawArtist.includes("\u7F51\u53CB") || rawArtist.includes("\u7238\u6BD4")) penalty += 3e3;
        let matchScore = 0;
        if (targetA) {
          if (aName.includes(targetA) || targetA.includes(aName)) {
            matchScore += 200;
          } else {
            penalty += 6e3;
          }
        }
        if (sName === targetT) matchScore += 160;
        else if (sCore === coreT) matchScore += 130;
        else if (sName.startsWith(coreT) || sCore.startsWith(coreT)) matchScore += 80;
        else if (sName.includes(coreT)) matchScore += 40;
        else penalty += 6e3;
        if (officialDurationSec > 45 && dur > 0) {
          const diff = Math.abs(dur - officialDurationSec);
          const ratio = dur / officialDurationSec;
          if (ratio < 0.78 || (ratio > 1.28 && diff > 30)) {
            penalty += 5e3;
          } else if (diff <= 3) matchScore += 80;
          else if (diff <= 10) matchScore += 40;
          else matchScore += 10;
        }
        return { x, dur, finalScore: matchScore - penalty };
      });
      scored.sort((a, b) => b.finalScore - a.finalScore);
      for (const item of scored.slice(0, 2)) {
        if (item.finalScore < 100) break;
        const best = item.x;
        const bestRid = String(best.MUSICRID || "").replace("MUSIC_", "");
        if (!bestRid) continue;
        try {
          const candidates = [];
          // 优先尝试海棠 320K 直链（302 跳转到酷我 M800 高码率 CDN）
          try {
            const htRes = await import_axios6.default.get(`https://musicapi.haitangw.net/music/kw.php?type=mp3&id=${encodeURIComponent(bestRid)}&level=320k`, {
              timeout: 3500,
              maxRedirects: 0,
              validateStatus: (s) => s >= 200 && s < 400
            });
            const loc = String(htRes.headers?.location || "").trim();
            if (loc.startsWith("http")) candidates.push(loc);
          } catch (e) {
          }
          // 回退酷我官方 anti.s（多为 128K）
          try {
            const antiUrl = `http://antiserver.kuwo.cn/anti.s?type=convert_url&rid=${bestRid}&format=mp3&response=url`;
            const antiRes = await import_axios6.default.get(antiUrl, { timeout: 3e3 });
            const directAudioUrl = String(antiRes.data || "").trim();
            if (directAudioUrl && directAudioUrl.startsWith("http")) candidates.push(directAudioUrl);
          } catch (e) {
          }
          for (const directAudioUrl of candidates) {
            const check = await verifyAudioFullness(directAudioUrl, { officialDurationSec, referer: "https://www.kuwo.cn/" });
            if (check.ok) {
              return { url: directAudioUrl, name: best.SONGNAME, duration: item.dur, totalBytes: check.totalBytes };
            }
          }
        } catch (e) {
        }
      }
    } catch (e) {
    }
    return null;
  };
  const findBilibiliMatch = async (songName, artistName, officialDurationSec = 0) => {
    if (!songName) return null;
    try {
      const targetT = cleanMatchStr(songName);
      const coreT = getCoreTitle(songName);
      const targetA = cleanMatchStr(artistName);
      const coreA = getCoreArtist(artistName);
      const wantDj = /dj|remix/i.test(songName);
      const wantInst = /伴奏|inst|instrumental/i.test(songName);
      const wantCover = /翻唱|cover/i.test(songName);
      const wantComp = /精选|合集|串烧|盘点|反应|reaction|medley|playlist|混剪|bgm|电台|\d+\s*首/i.test(songName);
      const keyword = `${songName.replace(/[\(\[（【][^()\[\]（）【】]*[\)\]）】]/g, "").trim() || songName} ${artistName}`.trim();
      const results = await BilibiliAdapter.search(keyword, 1, 10);
      if (!results || results.length === 0) return null;
      const scored = results.map((item) => {
        const sTitle = cleanMatchStr(item.title);
        const sAuthor = cleanMatchStr(item.artist);
        const rawTitle = String(item.title || "").toLowerCase();
        const dur = Number(item.duration) || 0;
        let penalty = 0;
        if (!sTitle.includes(coreT) && !sTitle.includes(targetT)) penalty += 6e3;
        if (!wantComp && /精选|合集|串烧|盘点|反应|reaction|medley|playlist|混剪|bgm|电台|\d+\s*首/i.test(rawTitle)) penalty += 4e3;
        if (!wantInst && (rawTitle.includes("\u4F34\u594F") || rawTitle.includes("inst") || rawTitle.includes("\u6D88\u97F3") || rawTitle.includes("\u548C\u58F0\u7248"))) penalty += 5e3;
        if (!wantCover && (rawTitle.includes("\u7FFB\u5531") || rawTitle.includes("cover") || rawTitle.includes("\u6559\u5B66") || rawTitle.includes("\u6252\u8C31") || rawTitle.includes("\u94A2\u7434\u7248") || rawTitle.includes("\u5409\u4ED6\u7248") || rawTitle.includes("\u550F\u5450"))) penalty += 5e3;
        if (!wantDj && (rawTitle.includes("dj") || rawTitle.includes("remix") || rawTitle.includes("\u9B3C\u755C"))) penalty += 5e3;
        if (rawTitle.includes("\u9F13\u8C31")) penalty += 60;
        let matchScore = 0;
        if (targetA && (sTitle.includes(targetA) || sAuthor.includes(targetA) || (coreA && (sTitle.includes(coreA) || sAuthor.includes(coreA))))) matchScore += 150;
        if (rawTitle.includes("\u65E0\u635F") || rawTitle.includes("hi-res") || rawTitle.includes("hires") || rawTitle.includes("\u7EAF\u4EAB") || rawTitle.includes("\u539F\u5531") || rawTitle.includes("\u5B8C\u6574\u7248") || rawTitle.includes("mv") || rawTitle.includes("\u5B98\u65B9") || rawTitle.includes("flac")) {
          matchScore += 60;
        }
        if (officialDurationSec > 45) {
          const diff = Math.abs(dur - officialDurationSec);
          const ratio = dur / officialDurationSec;
          if (dur < 45 || ratio < 0.78 || (ratio > 1.25 && diff > 25)) {
            penalty += 6e3;
          } else if (diff <= 3) matchScore += 120;
          else if (diff <= 10) matchScore += 80;
          else matchScore += 30;
        } else if (dur > 600) {
          penalty += 4e3;
        } else if (dur >= 30) {
          matchScore += 60;
        }
        return { item, dur, finalScore: matchScore - penalty };
      });
      scored.sort((a, b) => b.finalScore - a.finalScore);
      for (const cand of scored.slice(0, 2)) {
        if (cand.finalScore < 100) break;
        const play = await BilibiliAdapter.getPlayUrl(cand.item.originId, "320k");
        if (!play || !play.url) continue;
        const tryUrls = [play.url, play.backupUrl].filter(Boolean);
        for (const u of tryUrls) {
          const check = await verifyAudioFullness(u, { officialDurationSec, referer: "https://www.bilibili.com/" });
          if (check.ok) {
            return { url: u, title: cand.item.title, duration: play.duration || cand.dur, quality: play.quality || "260k", totalBytes: check.totalBytes || 0, realDur: check.realDur || 0 };
          }
        }
      }
    } catch (e) {
    }
    return null;
  };
  server.get("/search", async (req, reply) => {
    const query = req.query;
    const kw = (query.keywords || query.keyword || "").trim();
    if (!kw) {
      return forwardToNetease(req, reply);
    }
    const cacheKey = `${kw}_${query.source || "netease"}_${query.type || "1"}_${query.page || "1"}_${query.offset || "0"}_${query.limit || "16"}`;
    const cached = getCachedSearch(cacheKey);
    if (cached) {
      return cached;
    }
    if (query.source && query.source !== "netease") {
      const page = parseInt(query.page || "1", 10) || 1;
      const limit2 = parseInt(query.limit || "20", 10) || 20;
      const result = await MusicAggregator.search({
        keyword: kw,
        source: query.source,
        page,
        limit: limit2
      });
      setCachedSearch(cacheKey, result);
      return result;
    }
    const searchType = query.type || "1";
    const limit = parseInt(query.limit || "16", 10) || 16;
    const offset = parseInt(query.offset || "0", 10) || 0;
    try {
      const localRes = await import_axios6.default.get(`${NETEASE_UPSTREAM_URL}/search`, {
        params: req.query,
        timeout: 4e3,
        validateStatus: () => true
      });
      if (localRes.status === 200 && localRes.data?.code === 200) {
        setCachedSearch(cacheKey, localRes.data);
        return localRes.data;
      }
    } catch (e) {
    }
    try {
      const webRes = await import_axios6.default.get("https://music.163.com/api/search/get/web", {
        params: { s: kw, type: searchType, offset, limit },
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Referer": "https://music.163.com/",
          Cookie: "os=pc;"
        },
        timeout: 5e3
      });
      if (webRes.data) {
        const ret = { code: 200, result: webRes.data.result || {} };
        setCachedSearch(cacheKey, ret);
        return ret;
      }
    } catch (err) {
      req.log.warn(err, "Web fallback search failed");
    }
    return { code: 200, result: { songs: [], songCount: 0 } };
  });
  const songMetaCache = /* @__PURE__ */ new Map();
  const getSongMeta = async (id, fallbackName = "", fallbackArtist = "", fallbackAlbum = "") => {
    const cached = id ? songMetaCache.get(String(id)) : null;
    if (cached && Date.now() - cached.t < 10 * 60 * 1e3) {
      return {
        songName: fallbackName || cached.songName,
        artistName: fallbackArtist || cached.artistName,
        albumName: fallbackAlbum || cached.albumName,
        officialDurationSec: cached.officialDurationSec
      };
    }
    let songName = fallbackName || "";
    let artistName = fallbackArtist || "";
    let albumName = fallbackAlbum || "";
    let officialDurationSec = 0;
    if (id && /^\d+$/.test(String(id))) {
      try {
        const detailRes = await import_axios6.default.get(`${NETEASE_UPSTREAM_URL}/song/detail?ids=${id}`, {
          timeout: 4e3,
          validateStatus: () => true
        });
        const songObj = detailRes.data?.songs?.[0];
        if (songObj) {
          songName = songName || songObj.name || "";
          artistName = artistName || songObj.ar?.[0]?.name || songObj.artists?.[0]?.name || "";
          albumName = albumName || songObj.al?.name || songObj.album?.name || "";
          const ms = songObj.dt || songObj.duration || 0;
          if (ms > 0) officialDurationSec = Math.round(ms / 1e3);
          if (songMetaCache.size > 500) {
            const fk = songMetaCache.keys().next().value;
            if (fk) songMetaCache.delete(fk);
          }
          songMetaCache.set(String(id), {
            t: Date.now(),
            songName: songObj.name || "",
            artistName: songObj.ar?.[0]?.name || songObj.artists?.[0]?.name || "",
            albumName: songObj.al?.name || songObj.album?.name || "",
            officialDurationSec
          });
        }
      } catch (e) {
      }
    }
    return { songName, artistName, albumName, officialDurationSec };
  };
  server.get("/song/url", async (req, reply) => {
    const query = req.query;
    const id = String(query.id || "");
    const { songName, artistName, albumName, officialDurationSec } = await getSongMeta(
      id,
      query.name || "",
      query.singer || query.artist || "",
      query.album || ""
    );
    try {
      const upstreamRes = await import_axios6.default.get(`${NETEASE_UPSTREAM_URL}/song/url`, {
        params: { id, br: query.br || "320000" },
        headers: {
          Cookie: req.headers.cookie || "",
          "User-Agent": req.headers["user-agent"] || ""
        },
        timeout: 6e3,
        validateStatus: () => true
      });
      const songData = upstreamRes.data?.data?.[0];
      if (songData && songData.url && songData.url.startsWith("http") && !songData.freeTrialInfo) {
        const check = await verifyAudioFullness(songData.url, { officialDurationSec, referer: "https://music.163.com/" });
        if (check.ok) {
          const wrappedUrl = `/multi-api/stream?url=${encodeURIComponent(songData.url)}&source=netease`;
          return {
            ...upstreamRes.data,
            data: [{ ...songData, url: wrappedUrl, sourceName: "\u7F51\u6613\u4E91\u5B98\u65B9" }]
          };
        }
        req.log.warn(`[AudioGateway] Rejected upstream track id=${id} (${songName}): reason=${check.reason} realDur=${check.realDur}s official=${officialDurationSec}s url=${songData.url.slice(0, 70)}`);
      }
    } catch (e) {
    }
    if (songName) {
      const kwMatch = await findKuwoMatch(songName, artistName, officialDurationSec);
      if (kwMatch) {
        const streamUrl = `/multi-api/stream?url=${encodeURIComponent(kwMatch.url)}&source=kuwo`;
        req.log.info(`[AudioGateway] Auto-switched to full Kuwo track [${kwMatch.name}] (${kwMatch.duration}s vs official ${officialDurationSec}s) for [${songName} - ${artistName}]`);
        return {
          code: 200,
          data: [{
            id: Number(id) || id,
            url: streamUrl,
            br: kwMatch.duration > 0 && kwMatch.totalBytes > 0 ? Math.min(999e3, Math.round(kwMatch.totalBytes * 8 / kwMatch.duration / 1e3) * 1e3) : 128e3,
            size: kwMatch.totalBytes || 0,
            md5: "",
            code: 200,
            type: "mp3",
            fee: 0,
            sourceName: "\u9177\u6211\u6B63\u7248\u539F\u58F0",
            sourceKey: "kw"
          }]
        };
      }
      const biliMatch = await findBilibiliMatch(songName, artistName, officialDurationSec);
      if (biliMatch) {
        const streamUrl = `/multi-api/stream?url=${encodeURIComponent(biliMatch.url)}&source=bilibili`;
        req.log.info(`[AudioGateway] Auto-switched to full Bilibili track [${biliMatch.title}] (${biliMatch.duration}s vs official ${officialDurationSec}s) for [${songName} - ${artistName}]`);
        return {
          code: 200,
          data: [{
            id: Number(id) || id,
            url: streamUrl,
            br: 26e4,
            size: 0,
            md5: "",
            code: 200,
            type: "m4a",
            fee: 0,
            sourceName: "B\u7AD9\u539F\u58F0\u65E0\u635F",
            sourceKey: "bilibili"
          }]
        };
      }
    }
    try {
      const platformsToTry = ["kw", "wy", "tx", "kg"];
      for (const plat of platformsToTry) {
        const customRes = await lxManager.resolveMusicUrl(plat, {
          songmid: id,
          id,
          name: songName,
          title: songName,
          singer: artistName,
          artist: artistName,
          albumName
        }, "320k");
        if (customRes && customRes.url && customRes.url.startsWith("http")) {
          const check = await verifyAudioFullness(customRes.url, { officialDurationSec });
          if (!check.ok) {
            req.log.warn(`[AudioGateway] Skipped invalid/partial stream from [${plat}] (${check.reason}): ${customRes.url.slice(0, 80)}`);
            continue;
          }
          const streamUrl = `/multi-api/stream?url=${encodeURIComponent(customRes.url)}&source=${plat === "wy" ? "netease" : plat}`;
          req.log.info(`[AudioGateway] Successfully rescued VIP/grey track [${songName} - ${artistName}] via [${customRes.sourceName}]`);
          return {
            code: 200,
            data: [{
              id: Number(id) || id,
              url: streamUrl,
              br: 32e4,
              size: check.totalBytes || 0,
              md5: "",
              code: 200,
              type: "mp3",
              fee: 0,
              sourceName: customRes.sourceName,
              sourceKey: plat
            }]
          };
        }
      }
    } catch (e) {
      req.log.warn(e, "Failed to resolve via lxManager");
    }
    try {
      const fallbackRes = await import_axios6.default.get(`${NETEASE_UPSTREAM_URL}/song/url`, {
        params: { id, br: query.br || "320000" },
        headers: {
          Cookie: req.headers.cookie || "",
          "User-Agent": req.headers["user-agent"] || ""
        },
        timeout: 6e3,
        validateStatus: () => true
      });
      const fbData = fallbackRes.data?.data?.[0];
      if (fbData && fbData.url && fbData.url.startsWith("http")) {
        return {
          ...fallbackRes.data,
          data: [{ ...fbData, url: `/multi-api/stream?url=${encodeURIComponent(fbData.url)}&source=netease` }]
        };
      }
    } catch (e) {
    }
    return forwardToNetease(req, reply);
  });
  server.get("/song/sources", async (req, reply) => {
    const query = req.query;
    const id = String(query.id || "");
    const qName = query.name || "";
    const qArtist = query.singer || query.artist || "";
    const sourcesCacheKey = `${id}_${qName}_${qArtist}`;
    const cachedSources = songSourcesCache.get(sourcesCacheKey);
    if (cachedSources && Date.now() - cachedSources.time < SOURCES_CACHE_TTL) {
      return cachedSources.data;
    }
    const { songName, artistName, albumName, officialDurationSec } = await getSongMeta(
      id,
      qName,
      qArtist,
      query.album || ""
    );
    const trackMeta = {
      songmid: id,
      id,
      name: songName,
      title: songName,
      singer: artistName,
      artist: artistName,
      albumName
    };
    const sourceDefs = [
      { key: "wy", name: "\u7F51\u6613\u4E91\u5B98\u65B9/\u89E3\u7070", quality: "320K" },
      { key: "kw", name: "\u9177\u6211\u97F3\u4E50", quality: "FLAC \u65E0\u635F" },
      { key: "bilibili", name: "B\u7AD9\u539F\u58F0\u65E0\u635F", quality: "260K AAC" },
      { key: "kg", name: "\u9177\u72D7\u97F3\u4E50", quality: "320K \u6781\u9AD8" }
    ];
    const fmtRealQuality = (bytes, durSec, url, fallback) => {
      const size = Number(bytes) || 0;
      const dur = Number(durSec) || Number(officialDurationSec) || 0;
      const isFlac = /\.flac(\?|$)/i.test(String(url || ""));
      const mb = size > 0 ? ` ${(size / 1048576).toFixed(1)}MB` : "";
      if (isFlac) return `FLAC${mb}`;
      if (size > 0 && dur > 10) {
        const kbps = Math.round(size * 8 / dur / 1e3);
        if (kbps >= 32 && kbps <= 2e3) return `${kbps}K${mb}`;
      }
      return `${fallback}${mb}`;
    };
    const checkPromises = sourceDefs.map(async (def) => {
      if (def.key === "wy") {
        try {
          const upstreamRes = await import_axios6.default.get(`${NETEASE_UPSTREAM_URL}/song/url`, {
            params: { id, br: "320000" },
            headers: { Cookie: req.headers.cookie || "", "User-Agent": req.headers["user-agent"] || "" },
            timeout: 4e3,
            validateStatus: () => true
          });
          const songData = upstreamRes.data?.data?.[0];
          if (songData && songData.url && songData.url.startsWith("http") && !songData.freeTrialInfo) {
            const check = await verifyAudioFullness(songData.url, { officialDurationSec, referer: "https://music.163.com/" });
            if (check.ok) {
              const size = check.totalBytes || songData.size || 0;
              return {
                key: "wy",
                name: "\u7F51\u6613\u4E91\u5B98\u65B9",
                available: true,
                quality: fmtRealQuality(size, check.realDur || officialDurationSec, songData.url, "MP3"),
                size,
                url: `/multi-api/stream?url=${encodeURIComponent(songData.url)}&source=netease`,
                note: "\u5B98\u65B9\u76F4\u8FDE"
              };
            }
          }
        } catch (e) {
        }
      }
      if (def.key === "kw" && songName) {
        const kwMatch = await findKuwoMatch(songName, artistName, officialDurationSec);
        if (kwMatch) {
          return {
            key: "kw",
            name: "\u9177\u6211\u97F3\u4E50",
            available: true,
            quality: fmtRealQuality(kwMatch.totalBytes, kwMatch.duration || officialDurationSec, kwMatch.url, "MP3"),
            size: kwMatch.totalBytes || 0,
            url: `/multi-api/stream?url=${encodeURIComponent(kwMatch.url)}&source=kuwo`,
            note: "\u5168\u7F51\u539F\u58F0\u63D0\u53D6"
          };
        }
      }
      if (def.key === "bilibili" && songName) {
        const biliMatch = await findBilibiliMatch(songName, artistName, officialDurationSec);
        if (biliMatch) {
          return {
            key: "bilibili",
            name: "B\u7AD9\u539F\u58F0\u65E0\u635F",
            available: true,
            quality: fmtRealQuality(biliMatch.totalBytes, biliMatch.realDur || biliMatch.duration || officialDurationSec, biliMatch.url, "AAC"),
            size: biliMatch.totalBytes || 0,
            url: `/multi-api/stream?url=${encodeURIComponent(biliMatch.url)}&source=bilibili`,
            note: biliMatch.title.slice(0, 24)
          };
        }
      }
      if (def.key === "kg" && songName) {
        try {
          const targetT = cleanMatchStr(songName);
          const coreT = getCoreTitle(songName);
          const targetA = cleanMatchStr(artistName);
          const kgResults = await KugouAdapter.search(songName + " " + artistName, 1, 10);
          const scored = kgResults.map((x) => {
            const sName = cleanMatchStr(x.title);
            const sCore = getCoreTitle(x.title);
            const aName = cleanMatchStr(x.artist);
            const rawTitle = String(x.title || "").toLowerCase();
            const rawArtist = String(x.artist || "").toLowerCase();
            const dur = Number(x.duration) || 0;
            let penalty = 0;
            if (rawTitle.includes("\u4F34\u594F") || rawTitle.includes("inst") || rawTitle.includes("instrumental")) penalty += 5e3;
            if (rawTitle.includes("\u548C\u58F0")) penalty += 3e3;
            if (rawTitle.includes("cover") || rawTitle.includes("\u7FFB\u5531")) penalty += 2e3;
            if (rawTitle.includes("\u7247\u6BB5") || rawTitle.includes("\u8BD5\u542C") || rawTitle.includes("preview") || dur < 45) penalty += 5e3;
            if (rawArtist.includes("\u7F51\u53CB") || rawArtist.includes("\u7238\u6BD4") || rawArtist.includes("remix") || rawTitle.includes("dj")) penalty += 3e3;
            let matchScore = 0;
            if (targetA) {
              if (aName.includes(targetA) || targetA.includes(aName)) matchScore += 200;
              else penalty += 6e3;
            }
            if (sName === targetT) matchScore += 160;
            else if (sCore === coreT) matchScore += 130;
            else if (sName.startsWith(coreT)) matchScore += 80;
            else if (sName.includes(coreT)) matchScore += 40;
            else penalty += 6e3;
            if (officialDurationSec > 45 && dur > 0) {
              const diff = Math.abs(dur - officialDurationSec);
              const ratio = dur / officialDurationSec;
              if (ratio < 0.78 || (ratio > 1.28 && diff > 30)) penalty += 5e3;
            }
            return { x, dur, finalScore: matchScore - penalty };
          });
          scored.sort((a, b) => b.finalScore - a.finalScore);
          const best = scored[0]?.finalScore >= 100 ? scored[0].x : null;
          if (best && best.originId) {
            const kgPlay = await KugouAdapter.getPlayUrl(best.originId, "320k");
            if (kgPlay && kgPlay.url && kgPlay.url.startsWith("http") && (await probeAudioUrl(kgPlay.url, { officialDurationSec, referer: "https://www.kugou.com/" }))) {
              return {
                key: "kg",
                name: "\u9177\u72D7\u97F3\u4E50",
                available: true,
                quality: "320K \u6781\u9AD8",
                url: `/multi-api/stream?url=${encodeURIComponent(kgPlay.url)}&source=kugou`,
                note: "\u5168\u7F51\u539F\u58F0\u63D0\u53D6"
              };
            }
          }
        } catch (e) {
        }
      }
      try {
        const customRes = (def.key === "kg" || def.key === "bilibili") ? null : await lxManager.resolveMusicUrl(def.key, trackMeta, "320k");
        if (customRes && customRes.url && customRes.url.startsWith("http") && (await probeAudioUrl(customRes.url, { officialDurationSec }))) {
          return {
            key: def.key,
            name: def.name,
            available: true,
            quality: def.quality,
            url: `/multi-api/stream?url=${encodeURIComponent(customRes.url)}&source=${def.key === "wy" ? "netease" : def.key}`,
            note: customRes.sourceName || "\u81EA\u7531\u6E90\u63D0\u53D6"
          };
        }
      } catch (e) {
      }
      return {
        key: def.key,
        name: def.name,
        available: false,
        quality: def.quality,
        url: "",
        note: "\u8BE5\u5E73\u53F0\u672A\u627E\u5230\u5339\u914D\u97F3\u6E90"
      };
    });
    const withSourceTimeout = (promise, def) => Promise.race([
      promise,
      new Promise((resolve) => setTimeout(() => resolve({
        key: def.key,
        name: def.name,
        available: false,
        quality: def.quality,
        url: "",
        note: "探测超时，已跳过"
      }), 6e3))
    ]);
    const candidates = await Promise.all(checkPromises.map((p, i) => withSourceTimeout(p, sourceDefs[i])));
    const resultPayload = {
      id,
      name: songName,
      artist: artistName,
      candidates
    };
    if (songSourcesCache.size > 500) {
      const firstKey = songSourcesCache.keys().next().value;
      if (firstKey) songSourcesCache.delete(firstKey);
    }
    songSourcesCache.set(sourcesCacheKey, { time: Date.now(), data: resultPayload });
    return resultPayload;
  });
  server.get("/custom-sources", async () => {
    return {
      sources: lxManager.getSourcesList(),
      config: lxManager.getUserConfig()
    };
  });
  server.get("/user-config", async () => {
    return {
      config: lxManager.getUserConfig()
    };
  });
  server.post("/custom-sources/toggle", async (req, reply) => {
    const body = req.body;
    if (!body?.id) return reply.status(400).send({ error: "Missing id" });
    const ok = lxManager.toggleSource(body.id, body.enabled);
    return { success: ok };
  });
  server.post("/custom-sources/remove", async (req, reply) => {
    const body = req.body;
    if (!body?.id) return reply.status(400).send({ error: "Missing id" });
    const ok = lxManager.removeSource(body.id);
    return { success: ok };
  });
  server.post("/custom-sources/import", async (req, reply) => {
    const body = req.body;
    let scriptCode = body.code || "";
    if (body.url) {
      try {
        let fetchUrl = body.url.trim();
        if (fetchUrl.includes("raw.githubusercontent.com") && !fetchUrl.includes("ghproxy")) {
          fetchUrl = `https://ghproxy.net/${fetchUrl}`;
        }
        const resp = await import_axios6.default.get(fetchUrl, { timeout: 1e4 });
        scriptCode = typeof resp.data === "string" ? resp.data : JSON.stringify(resp.data);
      } catch (err) {
        return reply.status(400).send({ error: `\u4ECE URL \u62C9\u53D6\u97F3\u6E90\u5931\u8D25: ${err.message}` });
      }
    }
    if (!scriptCode.trim()) {
      return reply.status(400).send({ error: "\u97F3\u6E90\u811A\u672C\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A" });
    }
    const res = lxManager.addOrUpdateSource(scriptCode, body.filename);
    if (!res.success) {
      return reply.status(400).send({ error: res.error });
    }
    return { success: true, info: res.info };
  });
  server.post("/user-config", async (req) => {
    const body = req.body;
    const newCfg = lxManager.setUserConfig(body);
    return { success: true, config: newCfg };
  });
  server.get("/track/:id/url", async (req, reply) => {
    const params = req.params;
    const query = req.query;
    const quality = query.quality || "320k";
    let playResult = await MusicAggregator.getPlayUrl(params.id, quality);
    
    // 如果首选适配器解析失败，但带有歌曲名与歌手名，尝试通过多源智能提取进行兜底救援
    if (!playResult && (query.name || query.title)) {
      const songName = query.name || query.title || "";
      const artistName = query.artist || query.singer || "";
      try {
        const clean = (str) => String(str || "").toLowerCase().replace(/&nbsp;|\s+|[^\w\u4e00-\u9fa5]/g, "");
        const targetT = clean(songName);
        const targetA = clean(artistName);
        const kwSearchUrl = `http://search.kuwo.cn/r.s?client=kt&all=${encodeURIComponent(songName + " " + artistName)}&pn=0&rn=10&ft=music&rformat=json&encoding=utf8`;
        const kwSearchRes = await import_axios6.default.get(kwSearchUrl, { timeout: 4000 });
        let kwData = kwSearchRes.data;
        if (typeof kwData === "string") {
          try { kwData = JSON.parse(kwData.replace(/'/g, '"')); } catch (e) {}
        }
        if (kwData && Array.isArray(kwData.abslist) && kwData.abslist.length > 0) {
          for (const item of kwData.abslist) {
            const rawTitle = clean(item.SONGNAME);
            const rawArtist = clean(item.ARTIST);
            if (rawTitle.includes("伴奏") || rawTitle.includes("片段")) continue;
            const rid = String(item.MUSICRID || "").replace("MUSIC_", "");
            if (rid) {
              const antiUrl = `http://antiserver.kuwo.cn/anti.s?type=convert_url&rid=${rid}&format=mp3&response=url`;
              const antiRes = await import_axios6.default.get(antiUrl, { timeout: 3500 });
              const directAudioUrl = String(antiRes.data || "").trim();
              const probeOk = directAudioUrl && directAudioUrl.startsWith("http") ? await probeAudioUrl(directAudioUrl) : false;
              if (directAudioUrl && directAudioUrl.startsWith("http") && probeOk) {
                playResult = {
                  url: `/multi-api/stream?url=${encodeURIComponent(directAudioUrl)}&source=kuwo`,
                  quality: "320k",
                  format: "mp3",
                  sourceName: "全网原声提取"
                };
                break;
              }
            }
          }
        }
      } catch (e) {}
    }

    if (!playResult) {
      return reply.status(404).send({ error: "Song play url not found or restricted" });
    }
    return playResult;
  });
  server.get("/lyric", async (req, reply) => {
    const query = req.query;
    const id = String(query.id || "");
    let title = query.title || "";
    let artist = query.artist || query.singer || "";

    // 1. 如果是非纯数字 ID (例如 kuwo_xxx, bilibili_xxx, kugou_xxx 等)
    if (id && (!/^\d+$/.test(id) || id.includes("_"))) {
      const lyricData = await MusicAggregator.getLyric(id, { title, artist });
      const rawLrc = lyricData?.lrc || "";
      const rawTlrc = lyricData?.tlyric || "";
      return {
        code: 200,
        lrc: { lyric: rawLrc },
        tlyric: { lyric: rawTlrc },
        romalrc: { lyric: "" }
      };
    }

    // 2. 如果是纯数字网易云 ID，先转发网易云
    try {
      const upstreamRes = await import_axios6.default.get(`${NETEASE_UPSTREAM_URL}/lyric`, {
        params: req.query,
        headers: {
          Cookie: req.headers.cookie || "",
          "User-Agent": req.headers["user-agent"] || ""
        },
        timeout: 4000,
        validateStatus: () => true
      });
      if (upstreamRes.status === 200 && upstreamRes.data?.lrc?.lyric) {
        return upstreamRes.data;
      }
    } catch (e) {}

    // 3. 网易云无歌词或异常时，尝试用歌曲名从多源兜底搜索歌词
    if (!title && id) {
      try {
        const detailRes = await import_axios6.default.get(`${NETEASE_UPSTREAM_URL}/song/detail?ids=${id}`, {
          timeout: 3000,
          validateStatus: () => true
        });
        const songObj = detailRes.data?.songs?.[0];
        if (songObj) {
          title = songObj.name || "";
          artist = songObj.ar?.[0]?.name || songObj.artists?.[0]?.name || "";
        }
      } catch (e) {}
    }

    if (title) {
      try {
        const fallback = await KuwoAdapter.search(`${title} ${artist}`, 1, 3);
        if (fallback.length > 0) {
          const kwLyric = await KuwoAdapter.getLyric(fallback[0].originId);
          if (kwLyric?.lrc) {
            return {
              code: 200,
              lrc: { lyric: kwLyric.lrc },
              tlyric: { lyric: "" },
              romalrc: { lyric: "" }
            };
          }
        }
      } catch (e) {}
    }

    return forwardToNetease(req, reply);
  });

  server.get("/track/:id/lyric", async (req, reply) => {
    const params = req.params;
    const query = req.query;
    const lyricData = await MusicAggregator.getLyric(params.id, {
      title: query.title,
      artist: query.artist
    });
    return lyricData;
  });
  server.get("/stream", handleStreamProxy);
  server.all("/*", forwardToNetease);
};

// src/core/scriptManager.ts
var import_node_fs2 = __toESM(require("fs"));
var import_node_path2 = __toESM(require("path"));

// src/core/sandbox.ts
var import_node_vm2 = __toESM(require("vm"));
var import_axios7 = __toESM(require("axios"));
var LxScriptSandbox = class {
  scriptContent = "";
  context = null;
  isLoaded = false;
  scriptMeta = {};
  constructor(scriptContent) {
    if (scriptContent) {
      this.loadScript(scriptContent);
    }
  }
  loadScript(content) {
    this.scriptContent = content;
    const callbacks = {};
    const fakeLx = {
      EVENT_NAMES: {
        update: "update"
      },
      on: (event, handler) => {
        callbacks[event] = handler;
      },
      send: (event, data) => {
        if (event === "inited" && data?.status) {
          this.scriptMeta = {
            name: data.openDev ? "\u5F00\u53D1\u97F3\u6E90" : data.name || "\u5916\u90E8\u81EA\u5B9A\u4E49\u97F3\u6E90",
            version: data.version || "1.0.0",
            author: data.author || "Community",
            sources: data.sources || {}
          };
          this.isLoaded = true;
        }
      },
      request: async (url, options, callback) => {
        try {
          const res = await (0, import_axios7.default)({
            url,
            method: options.method || "GET",
            headers: options.headers || {},
            data: options.body || options.form || options.data,
            params: options.params,
            timeout: 1e4,
            validateStatus: () => true
          });
          if (typeof callback === "function") {
            callback(null, { statusCode: res.status, headers: res.headers }, res.data);
          }
        } catch (err) {
          if (typeof callback === "function") {
            callback(err, null, null);
          }
        }
      }
    };
    const sandbox = {
      lx: fakeLx,
      console: {
        log: (...args) => console.log("[LX-Script]", ...args),
        error: (...args) => console.error("[LX-Script-Err]", ...args),
        warn: (...args) => console.warn("[LX-Script-Warn]", ...args)
      },
      setTimeout,
      clearTimeout,
      Buffer,
      URL,
      JSON,
      Math,
      Date
    };
    try {
      this.context = import_node_vm2.default.createContext(sandbox);
      import_node_vm2.default.runInContext(this.scriptContent, this.context, { timeout: 5e3 });
      this.isLoaded = true;
      console.log("Successfully initialized custom LX script sandbox");
    } catch (err) {
      console.error("Failed to run LX script in sandbox:", err.message);
      this.isLoaded = false;
    }
  }
  getLoadedMeta() {
    return {
      loaded: this.isLoaded,
      meta: this.scriptMeta
    };
  }
};

// src/core/scriptManager.ts
var ScriptManager = class {
  static sandbox = new LxScriptSandbox();
  static scriptsDir = import_node_path2.default.resolve(process.cwd(), "../scripts");
  static init() {
    try {
      if (import_node_fs2.default.existsSync(this.scriptsDir)) {
        const files = import_node_fs2.default.readdirSync(this.scriptsDir).filter((f) => f.endsWith(".js"));
        if (files.length > 0) {
          const firstScript = import_node_path2.default.join(this.scriptsDir, files[0]);
          const content = import_node_fs2.default.readFileSync(firstScript, "utf-8");
          this.sandbox.loadScript(content);
          console.log(`[ScriptManager] Loaded script from ${firstScript}`);
        }
      }
    } catch (err) {
      console.warn("[ScriptManager] No pre-existing script loaded:", err.message);
    }
  }
  static updateScript(content, filename = "custom-source.js") {
    this.sandbox.loadScript(content);
    try {
      if (!import_node_fs2.default.existsSync(this.scriptsDir)) {
        import_node_fs2.default.mkdirSync(this.scriptsDir, { recursive: true });
      }
      import_node_fs2.default.writeFileSync(import_node_path2.default.join(this.scriptsDir, filename), content, "utf-8");
    } catch (err) {
      console.error("[ScriptManager] Failed to persist script to disk:", err.message);
    }
    return this.sandbox.getLoadedMeta();
  }
  static getStatus() {
    return this.sandbox.getLoadedMeta();
  }
};

// src/index.ts
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
var app = (0, import_fastify.default)({
  logger: {
    level: "info"
  }
});
process.on("unhandledRejection", (reason, promise) => {
  console.warn("[Process] Caught unhandledRejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[Process] Caught uncaughtException:", err);
});
async function main() {
  await app.register(import_cors.default, {
    origin: true,
    methods: ["GET", "POST", "OPTIONS"]
  });
  await app.register(import_sensible.default);
  app.addContentTypeParser('application/json', { parseAs: 'string' }, function (req, body, done) {
    try {
      var json = typeof body === 'string' && body.trim() ? JSON.parse(body) : {};
      done(null, json);
    } catch (err) {
      err.statusCode = 400;
      done(err, undefined);
    }
  });
  ScriptManager.init();
  await app.register(apiRoutes, { prefix: "/api" });
  app.get("/health", async () => ({ status: "ok", service: "Aura Music Backend" }));
  const port = Number(process.env.PORT) || 3e3;
  const host = process.env.HOST || "0.0.0.0";
  try {
    await app.listen({ port, host });
    console.log(`\u{1F3B5} Aura Music Backend is running on http://${host}:${port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}
main();
