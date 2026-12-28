// Aura Music & Custom Sources Inject Helper
(function() {
  window._auraCustomTracks = window._auraCustomTracks || {};
  window._auraSongSourcesCache = window._auraSongSourcesCache || {};
  // 全局探测 Promise 共享锁：彻底解决点开收起重复发请求/打断/延长加载的问题
  window._auraInflightProbes = window._auraInflightProbes || {};

  function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '--:--';
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  }

  // 1. 自动重构排行榜页面与顶部导航
  function checkAndTransformToplistPage() {
    const isToplist = window.location.hash.includes('category=%E6%8E%92%E8%A1%8C%E6%A6%9C') || 
                      decodeURIComponent(window.location.hash).includes('category=排行榜') ||
                      decodeURIComponent(window.location.search).includes('category=排行榜');

    const explorePage = document.querySelector('.explore-page');
    if (!explorePage) return;

    const titleEl = explorePage.querySelector('h1');
    const buttonsEl = explorePage.querySelector('.buttons');

    if (isToplist) {
      if (titleEl && titleEl.textContent !== '排行榜') {
        titleEl.textContent = '排行榜';
      }
      if (buttonsEl) {
        buttonsEl.style.display = 'none';
      }
    } else {
      if (titleEl && titleEl.textContent === '排行榜') {
        titleEl.textContent = '发现';
      }
      if (buttonsEl) {
        buttonsEl.style.display = 'flex';
        buttonsEl.querySelectorAll('.button').forEach(btn => {
          if (btn.innerText.trim() === '排行榜') {
            btn.style.display = 'none';
          }
        });
      }
    }
  }

  // 2. 底部播放条音源微胶囊徽章
  function closeSourcePopover() {
    const pop = document.getElementById('aura-source-popover');
    if (pop) pop.classList.remove('open');
  }
  window.addEventListener('click', (e) => {
    const pop = document.getElementById('aura-source-popover');
    const badge = document.getElementById('aura-player-source-badge');
    if (pop && !pop.contains(e.target) && badge && !badge.contains(e.target)) {
      closeSourcePopover();
    }
  });

  let _lastBadgeText = '';
  let _lastTrackId = null;

  function getCurrentPlayingSourceKey(player) {
    if (window._currentCustomSourceKey) {
      return window._currentCustomSourceKey;
    }
    const src = String(player?._howler?._src || '');
    if (src.includes('source=bilibili') || src.includes('source=bili') || src.includes('bilivideo.com')) return 'bilibili';
    if (src.includes('source=netease') || src.includes('music.126.net')) return 'wy';
    if (src.includes('source=kw') || src.includes('source=kuwo') || src.includes('kuwo.cn')) return 'kw';
    if (src.includes('source=mg') || src.includes('migu.cn') || src.includes('mg.php')) return 'mg';
    if (src.includes('source=kg') || src.includes('kugou.com') || src.includes('kg.php')) return 'kg';
    if (src.includes('source=tx') || src.includes('y.qq.com') || src.includes('qq.php')) return 'tx';
    if (src.includes('qsvip') || src.includes('qdy')) return 'qsvip';
    return 'wy';
  }

  function updatePlayerSourceBadge() {
    const playingContainer = document.querySelector('.player .playing .container');
    const trackInfo = playingContainer?.querySelector('.track-info');
    const likeButton = playingContainer?.querySelector('.like-button');
    if (!playingContainer || !trackInfo) return;

    let badge = document.getElementById('aura-player-source-badge');
    if (!badge) {
      badge = document.createElement('button');
      badge.type = 'button';
      badge.id = 'aura-player-source-badge';
      badge.className = 'aura-player-badge';
      badge.title = '点击切换全网音源';

      if (likeButton) {
        playingContainer.insertBefore(badge, likeButton);
      } else {
        playingContainer.appendChild(badge);
      }

      badge.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSourcePopover();
      });
    }

    const player = (window._yesplayApp || document.getElementById('app')?.__vue__)?.$store?.state?.player;
    const curTrackId = player?.currentTrack?.id || null;
    if (curTrackId && curTrackId !== _lastTrackId) {
      _lastTrackId = curTrackId;
      if (!window._auraManualSwitching) {
        window._currentCustomSourceKey = null;
        window._currentCustomSourceName = null;
        window._currentCustomSourceQuality = null;
      }
    }
    if (player && player._howler && player._howler._src) {
      const src = String(player._howler._src);
      const activeKey = getCurrentPlayingSourceKey(player);
      const isFlacUrl = /\.flac(\?|$|%3F)/i.test(decodeURIComponent(src));

      let label = '网易云音乐';
      let quality = isFlacUrl ? 'FLAC' : '';

      if (window._currentCustomSourceName) {
        label = window._currentCustomSourceName;
        if (window._currentCustomSourceQuality) quality = window._currentCustomSourceQuality;
      } else if (activeKey === 'kw') {
        label = '酷我音乐';
        if (!quality) quality = 'MP3';
      } else if (activeKey === 'mg') {
        label = '咪咕音乐';
        if (!quality) quality = 'MP3';
      } else if (activeKey === 'kg') {
        label = '酷狗音乐';
        if (!quality) quality = 'MP3';
      } else if (activeKey === 'tx') {
        label = 'QQ音乐';
        if (!quality) quality = 'MP3';
      } else if (activeKey === 'qsvip') {
        label = '汽水VIP';
        if (!quality) quality = 'VIP';
      } else if (activeKey === 'bilibili') {
        label = 'B站原声';
        if (!quality) quality = 'AAC';
      } else if (activeKey === 'wy') {
        label = src.includes('music.126.net') ? '网易云官方' : '网易云解灰';
        if (!quality) quality = '在线';
      }

      // 若当前曲目已探测过音源列表，优先展示真实测出的码率与体积
      if (!window._currentCustomSourceQuality && curTrackId && window._auraSongSourcesCache) {
        const prefix = `${curTrackId}_`;
        for (const [ck, entry] of Object.entries(window._auraSongSourcesCache)) {
          const cands = Array.isArray(entry) ? entry : entry?.list;
          if (ck.startsWith(prefix) && Array.isArray(cands)) {
            const matched = cands.find(c => c.available && c.key === activeKey && c.quality);
            if (matched) { quality = matched.quality; break; }
          }
        }
      }

      const newText = quality ? `${label} · ${quality}` : label;
      if (newText !== _lastBadgeText) {
        _lastBadgeText = newText;
        badge.innerHTML = `<span>${newText}</span><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2.5" fill="none" style="margin-left: 4px;"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
      }
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
      _lastBadgeText = '';
    }
  }

  // 3. 多源切换悬浮面板（全局单例 Promise 锁：点开收起零打断、零重复网络开销）
  function toggleSourcePopover() {
    let pop = document.getElementById('aura-source-popover');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'aura-source-popover';
      pop.className = 'aura-source-popover-menu';
      document.body.appendChild(pop);
    }

    if (pop.classList.contains('open')) {
      pop.classList.remove('open');
      return;
    }

    const badge = document.getElementById('aura-player-source-badge');
    if (!badge) return;
    const rect = badge.getBoundingClientRect();
    
    pop.style.left = `${Math.max(16, rect.left - 20)}px`;
    pop.style.bottom = '76px';

    const player = (window._yesplayApp || document.getElementById('app')?.__vue__)?.$store?.state?.player;
    const track = player?.currentTrack;
    if (!track || !track.id) {
      pop.innerHTML = '<div class="aura-popover-empty">当前没有正在播放的曲目</div>';
      pop.classList.add('open');
      return;
    }

    const songId = track.id;
    const songName = encodeURIComponent(track.name || '');
    const artistName = encodeURIComponent(track.ar?.[0]?.name || track.artists?.[0]?.name || '');
    const cacheKey = `${songId}_${songName}_${artistName}`;

    function renderCandidateList(candidates) {
      const realActiveKey = getCurrentPlayingSourceKey(player);
      const availList = candidates.filter(c => c.available);
      pop.innerHTML = `
        <div class="aura-popover-header">
          <span class="aura-popover-title">切换音源 · ${track.name}</span>
          <span class="aura-popover-subtitle">探测到 ${availList.length} 个可用全网音源</span>
        </div>
        <div class="aura-popover-list">
          ${availList.length ? availList.map(c => {
            const isPlaying = c.key === realActiveKey;
            return `
              <div class="aura-popover-item available ${isPlaying ? 'current' : ''}" data-key="${c.key}" data-url="${encodeURIComponent(c.url)}" data-name="${c.name}" data-quality="${c.quality || ''}" title="${c.note || ''}">
                <div class="aura-popover-item-left">
                  <span class="aura-popover-dot dot-green"></span>
                  <span class="aura-popover-source-name">${c.name}</span>
                  <span class="aura-popover-quality">${c.quality || ''}</span>
                </div>
                <div class="aura-popover-item-right">
                  <span class="aura-popover-status">${isPlaying ? '正在播放' : '可切换'}</span>
                </div>
              </div>
            `;
          }).join('') : '<div class="aura-popover-empty">未探测到可用音源，已保留当前播放</div>'}
        </div>
      `;

      pop.querySelectorAll('.aura-popover-item').forEach(item => {
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          const isAvailable = item.classList.contains('available');
          const isCurrent = item.classList.contains('current');
          const sName = item.getAttribute('data-name');
          const targetUrl = decodeURIComponent(item.getAttribute('data-url'));
          const sKey = item.getAttribute('data-key');
          const sQuality = item.getAttribute('data-quality') || '';

          const toastDispatch = (window._yesplayApp || document.getElementById('app')?.__vue__)?.$store?.dispatch;
          const showToast = (msg) => {
            if (typeof toastDispatch === 'function') toastDispatch('showToast', msg);
          };

          if (isCurrent) {
            showToast(`当前已在播放 [${sName}] 音源`);
            return;
          }

          if (!isAvailable || !targetUrl) {
            showToast(`[${sName}] 暂未匹配到可用音轨，已保留当前播放`);
            return;
          }

          if (targetUrl && player) {
            // 保存切换前状态，若新音源加载失败则自动回退
            const prev = {
              url: player._howler?._src ? String(player._howler._src) : '',
              directUrl: player.currentTrack?._directUrl || null,
              name: window._currentCustomSourceName || null,
              key: window._currentCustomSourceKey || null,
              quality: window._currentCustomSourceQuality || null,
              seek: (() => { try { const v = player._howler?.seek(); return typeof v === 'number' ? v : 0; } catch { return 0; } })(),
            };

            window._currentCustomSourceName = sName;
            window._currentCustomSourceKey = sKey;
            window._currentCustomSourceQuality = sQuality;
            window._auraManualSwitching = true;

            if (player.currentTrack) {
              player.currentTrack._directUrl = targetUrl;
            }

            // 归零从头播放，消除不同平台音轨时间轴错乱
            player._playAudioSource(targetUrl, true);
            setTimeout(() => {
              const howler = player._howler;
              if (howler && typeof howler.once === 'function' && prev.url && prev.url !== targetUrl) {
                let rolledBack = false;
                const rollback = () => {
                  if (rolledBack || player.currentTrack?.id !== songId) return;
                  rolledBack = true;
                  window._currentCustomSourceName = prev.name;
                  window._currentCustomSourceKey = prev.key;
                  window._currentCustomSourceQuality = prev.quality;
                  if (player.currentTrack) {
                    if (prev.directUrl) player.currentTrack._directUrl = prev.directUrl;
                    else delete player.currentTrack._directUrl;
                  }
                  player._playAudioSource(prev.url, true);
                  setTimeout(() => {
                    try { if (player._howler && prev.seek > 0) player._howler.seek(prev.seek); } catch {}
                    updatePlayerSourceBadge();
                  }, 250);
                  showToast(`[${sName}] 加载失败，已自动回退原音源`);
                };
                howler.once('loaderror', rollback);
                howler.once('playerror', rollback);
              }
              try { if (howler) howler.seek(0); } catch {}
              window._auraManualSwitching = false;
            }, 200);

            updatePlayerSourceBadge();
            closeSourcePopover();
            showToast(`已切换至 [${sName}]${sQuality ? ` · ${sQuality}` : ''} 并从头播放`);
          }
        });
      });
    }

    // 1. 如果已有完成缓存，0毫秒直接展现（60秒过期：网易云直链约15分钟失效，缓存必须短）
    const SOURCES_CACHE_TTL = 60000;
    if (window._auraSongSourcesCache[cacheKey]) {
      const cachedEntry = window._auraSongSourcesCache[cacheKey];
      if (Date.now() - (cachedEntry.t || 0) < SOURCES_CACHE_TTL) {
        renderCandidateList(cachedEntry.list);
        pop.classList.add('open');
        return;
      }
      delete window._auraSongSourcesCache[cacheKey];
    }

    // 2. 如果还在请求中（或者首次请求），显示声波骨架并复用同一个 Promise，避免点开收起重复拉取
    pop.innerHTML = `
      <div class="aura-popover-header">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <span class="aura-popover-title">切换全网音源</span>
          <div class="aura-equalizer">
            <span class="aura-bar bar-1"></span>
            <span class="aura-bar bar-2"></span>
            <span class="aura-bar bar-3"></span>
            <span class="aura-bar bar-4"></span>
          </div>
        </div>
        <span class="aura-popover-subtitle">正在并发嗅探全网可用无损音频...</span>
      </div>
      <div class="aura-skeleton-list">
        <div class="aura-skeleton-row active-shimmer"><div class="aura-skel-icon"></div><div class="aura-skel-text"></div></div>
        <div class="aura-skeleton-row active-shimmer" style="animation-delay: 0.15s;"><div class="aura-skel-icon"></div><div class="aura-skel-text"></div></div>
        <div class="aura-skeleton-row active-shimmer" style="animation-delay: 0.3s;"><div class="aura-skel-icon"></div><div class="aura-skel-text"></div></div>
        <div class="aura-skeleton-row active-shimmer" style="animation-delay: 0.45s;"><div class="aura-skel-icon"></div><div class="aura-skel-text"></div></div>
      </div>
    `;
    pop.classList.add('open');

    if (!window._auraInflightProbes[cacheKey]) {
      window._auraInflightProbes[cacheKey] = fetch(`/api/song/sources?id=${songId}&name=${songName}&artist=${artistName}`)
        .then(res => res.json())
        .then(data => {
          window._auraSongSourcesCache[cacheKey] = { t: Date.now(), list: data.candidates || [] };
          delete window._auraInflightProbes[cacheKey];
          return data.candidates || [];
        })
        .catch(err => {
          delete window._auraInflightProbes[cacheKey];
          throw err;
        });
    }

    window._auraInflightProbes[cacheKey].then(candidates => {
      if (pop.classList.contains('open')) {
        renderCandidateList(candidates);
      }
    }).catch(() => {
      if (pop.classList.contains('open')) {
        pop.innerHTML = '<div class="aura-popover-empty">音源探测超时，请稍后重试</div>';
      }
    });
  }

  // 4. 搜索页面：完全融入原生生态（增加时长、格式、收藏爱心与多码率智能下载）
  let currentSearchSource = 'netease';

  function getActiveSearchKeyword() {
    const hash = window.location.hash;
    const match = hash.match(/\/search\/([^/?#]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1]).trim();
    }
    const navInput = document.querySelector('.search-box input');
    return navInput ? navInput.value.trim() : '';
  }

  function initSearchPageMultiSources() {
    const isSearch = window.location.hash.includes('/search') || window.location.pathname.startsWith('/search');
    const searchPage = document.querySelector('.search-page');
    if (!isSearch) return;

    const keyword = getActiveSearchKeyword();

    // 如果未输入搜索关键词或空搜索，则默认不显示搜索结果面板与多源Tab，直到用户在搜索框输入并触发搜索
    if (!keyword) {
      if (searchPage) searchPage.style.display = 'none';
      return;
    } else {
      if (searchPage) searchPage.style.display = 'block';
    }

    const noResultsEl = searchPage.querySelector('.no-results');
    if (noResultsEl) {
      noResultsEl.style.display = 'none';
    }

    if (!document.getElementById('aura-search-source-tabs')) {
      const tabsDiv = document.createElement('div');
      tabsDiv.id = 'aura-search-source-tabs';
      tabsDiv.className = 'aura-search-tabs-container';

      const sources = [
        { key: 'netease', name: '网易云音乐' },
        { key: 'aggregate', name: '全网聚合' },
        { key: 'kuwo', name: '酷我音乐' },
        { key: 'kugou', name: '酷狗音乐' },
        { key: 'bilibili', name: 'Bilibili' }
      ];

      tabsDiv.innerHTML = `
        <div class="aura-search-tabs-row">
          ${sources.map(s => `
            <button type="button" class="aura-search-tab-btn ${s.key === currentSearchSource ? 'active' : ''}" data-source="${s.key}">
              ${s.name}
            </button>
          `).join('')}
        </div>
        <div id="aura-multi-search-result" class="aura-multi-search-panel" style="display: none;"></div>
      `;

      searchPage.insertBefore(tabsDiv, searchPage.firstChild);

      tabsDiv.querySelectorAll('.aura-search-tab-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const src = btn.getAttribute('data-source');
          if (src === currentSearchSource) return;
          currentSearchSource = src;

          tabsDiv.querySelectorAll('.aura-search-tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const kw = getActiveSearchKeyword();
          handleSourceSwitch(src, kw);
        });
      });
    }

    const navInput = document.querySelector('.search-box input');
    if (navInput && !navInput.dataset.auraBound) {
      navInput.dataset.auraBound = 'true';
      navInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          setTimeout(() => {
            const kw = getActiveSearchKeyword();
            if (currentSearchSource !== 'netease') {
              handleSourceSwitch(currentSearchSource, kw);
            }
          }, 100);
        }
      });
    }
  }

  // 5. 全局现代圆角毛玻璃下拉菜单替换
  function enhanceSelectElements() {
    const selects = document.querySelectorAll('.settings-page select');
    selects.forEach(select => {
      if (select.dataset.auraEnhanced === 'true') {
        const wrap = select.nextElementSibling;
        if (wrap && wrap.classList.contains('aura-custom-select-wrap')) {
          const textEl = wrap.querySelector('.aura-custom-select-btn-text');
          const curOpt = select.options[select.selectedIndex];
          if (textEl && curOpt && textEl.textContent.trim() !== curOpt.text.trim()) {
            textEl.textContent = curOpt.text.trim();
          }
        }
        return;
      }

      select.dataset.auraEnhanced = 'true';
      select.style.display = 'none';

      const wrap = document.createElement('div');
      wrap.className = 'aura-custom-select-wrap';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'aura-custom-select-btn';

      const textSpan = document.createElement('span');
      textSpan.className = 'aura-custom-select-btn-text';
      const curOpt = select.options[select.selectedIndex];
      textSpan.textContent = curOpt ? curOpt.text.trim() : '请选择';

      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'aura-custom-select-arrow';
      arrowSpan.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

      btn.appendChild(textSpan);
      btn.appendChild(arrowSpan);
      wrap.appendChild(btn);

      const menu = document.createElement('div');
      menu.className = 'aura-custom-select-menu';

      function renderOptions() {
        menu.innerHTML = '';
        Array.from(select.options).forEach((opt, idx) => {
          const item = document.createElement('div');
          const isSelected = select.selectedIndex === idx;
          item.className = 'aura-custom-select-option' + (isSelected ? ' selected' : '');
          item.textContent = opt.text.trim();
          item.addEventListener('click', (e) => {
            e.stopPropagation();
            select.selectedIndex = idx;
            textSpan.textContent = opt.text.trim();
            select.dispatchEvent(new Event('change', { bubbles: true }));
            closeAllAuraDropdowns();
          });
          menu.appendChild(item);
        });
      }

      renderOptions();
      wrap.appendChild(menu);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const wasOpen = wrap.classList.contains('open');
        closeAllAuraDropdowns();
        if (!wasOpen) {
          renderOptions();
          wrap.classList.add('open');
        }
      });

      select.parentNode.insertBefore(wrap, select.nextSibling);
    });
  }

  // 6. 严格两端对齐、开关与删除垂直布局的音源管理模块
  let isLoadingSources = false;
  async function renderNativeCustomSources() {
    const page = document.querySelector('.settings-page');
    if (!page) return;
    const container = page.querySelector('.container') || page;

    if (document.getElementById('aura-custom-sources-container')) {
      return;
    }

    const allH3 = Array.from(container.querySelectorAll('h3'));
    const customH3 = allH3.find(h3 => h3.innerText.includes('自定义') || h3.innerText.includes('Customization'));
    if (!customH3) return;

    const block = document.createElement('div');
    block.id = 'aura-custom-sources-container';
    block.className = 'aura-settings-block';

    block.innerHTML = `
      <!-- 1. 音源外网代理项 -->
      <div class="item">
        <div class="left">
          <div class="title">音源外网代理</div>
          <div class="description">音源直连受限或超时时，可一键开启本地或远程 HTTP 代理</div>
        </div>
        <div class="right">
          <div class="aura-native-toggle">
            <input id="aura-proxy-toggle" type="checkbox" />
            <label for="aura-proxy-toggle"></label>
          </div>
        </div>
      </div>
      <!-- 代理表单行：输入框自适应撑开，更新代理按钮右靠齐 -->
      <div id="aura-proxy-form" class="aura-settings-row">
        <input type="text" id="aura-proxy-addr" class="text-input" placeholder="代理地址 ex. http://127.0.0.1:7890" />
        <button id="aura-save-proxy-btn" class="aura-settings-btn">更新代理</button>
      </div>

      <!-- 2. 导入远程音源项 -->
      <div class="item">
        <div class="left">
          <div class="title">导入洛雪音源</div>
          <div class="description">支持 GitHub / raw 直链音源，已内置全自动镜像加速</div>
        </div>
        <div class="right">
          <button id="aura-import-btn" class="aura-settings-btn">导入音源</button>
        </div>
      </div>
      <div class="aura-settings-row">
        <input type="text" id="aura-import-url" class="text-input" style="width: 100%; margin-right: 0;" placeholder="输入音源脚本远程 URL" />
      </div>

      <!-- 3. 已挂载音源列表标题项 -->
      <div class="item" style="margin-top: 32px; margin-bottom: 12px;">
        <div class="left">
          <div class="title">已挂载音源列表</div>
          <div class="description">全网多源智能提取与解灰引擎调度状态</div>
        </div>
        <div class="right">
          <button id="aura-refresh-sources-btn" class="aura-settings-btn">刷新状态</button>
        </div>
      </div>

      <!-- 4. 音源具体列表容器 -->
      <div id="aura-sources-list" class="aura-sources-group">
        <div style="color: var(--color-secondary); font-size: 14px; padding: 12px 0;">正在加载音源配置...</div>
      </div>
    `;

    customH3.parentNode.insertBefore(block, customH3.nextElementSibling);

    bindSourcesEvents();
    loadSourcesData();
  }

  async function loadSourcesData() {
    if (isLoadingSources) return;
    isLoadingSources = true;
    try {
      const res = await fetch('/api/custom-sources');
      const data = await res.json();
      const listEl = document.getElementById('aura-sources-list');
      if (!listEl) return;

      const proxyAddrInput = document.getElementById('aura-proxy-addr');
      const proxyToggle = document.getElementById('aura-proxy-toggle');
      const proxyForm = document.getElementById('aura-proxy-form');

      if (proxyAddrInput && data.config) {
        proxyAddrInput.value = data.config.proxyAddress || '';
      }
      if (proxyToggle && data.config) {
        proxyToggle.checked = !!data.config.proxyEnabled;
        if (proxyForm) {
          proxyForm.classList.toggle('disabled', !proxyToggle.checked);
        }
      }

      if (!data.sources || data.sources.length === 0) {
        listEl.innerHTML = '<div style="color: var(--color-secondary); font-size: 14px; padding: 10px 0;">暂无音源，可从上方输入 URL 导入</div>';
        return;
      }

      listEl.innerHTML = data.sources.map(s => {
        const platforms = s.sources ? Object.keys(s.sources).map(k => `<span class="aura-source-meta-tag">${k.toUpperCase()}</span>`).join('') : '';
        return `
          <div class="item">
            <div class="left">
              <div class="title">
                <span>${s.name || s.id}</span>
                <span class="aura-source-meta-tag">v${s.version || '1.0.0'}</span>
                ${platforms}
              </div>
              <div class="description">${s.description ? s.description + ' · ' : ''}${s.author ? '作者: ' + s.author : '社区音源'}</div>
            </div>
            <div class="right">
              <div class="aura-source-control-col">
                <div class="aura-native-toggle">
                  <input id="toggle-${s.id}" type="checkbox" class="aura-source-toggle" data-id="${s.id}" ${s.enabled ? 'checked' : ''} />
                  <label for="toggle-${s.id}"></label>
                </div>
                <button class="aura-source-del-btn" data-id="${s.id}">删除</button>
              </div>
            </div>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('.aura-source-toggle').forEach(input => {
        input.addEventListener('change', async (e) => {
          const id = e.target.getAttribute('data-id');
          const enabled = e.target.checked;
          await fetch('/api/custom-sources/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, enabled }),
          });
        });
      });

      listEl.querySelectorAll('.aura-source-del-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const id = e.target.getAttribute('data-id');
          if (!confirm(`确定要移除音源 ${id} 吗？`)) return;
          await fetch('/api/custom-sources/remove', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
          });
          loadSourcesData();
        });
      });
    } catch (err) {
      console.error('[Aura] Failed to load custom sources:', err);
    } finally {
      isLoadingSources = false;
    }
  }

  function bindSourcesEvents() {
    const refreshBtn = document.getElementById('aura-refresh-sources-btn');
    if (refreshBtn) refreshBtn.onclick = () => loadSourcesData();

    const saveProxyBtn = document.getElementById('aura-save-proxy-btn');
    const proxyToggle = document.getElementById('aura-proxy-toggle');
    const proxyAddrInput = document.getElementById('aura-proxy-addr');
    const proxyForm = document.getElementById('aura-proxy-form');

    const updateProxy = async () => {
      const isEnabled = proxyToggle ? proxyToggle.checked : false;
      if (proxyForm) proxyForm.classList.toggle('disabled', !isEnabled);
      await fetch('/api/user-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proxyEnabled: isEnabled,
          proxyAddress: proxyAddrInput ? proxyAddrInput.value.trim() : '',
        }),
      });
      alert('代理配置已更新');
    };

    if (saveProxyBtn) saveProxyBtn.onclick = updateProxy;
    if (proxyToggle) proxyToggle.onchange = updateProxy;

    const importBtn = document.getElementById('aura-import-btn');
    const importUrlInput = document.getElementById('aura-import-url');
    if (importBtn && importUrlInput) {
      importBtn.onclick = async () => {
        const url = importUrlInput.value.trim();
        if (!url) return alert('请输入远程脚本 URL');
        importBtn.innerText = '导入中...';
        importBtn.disabled = true;
        try {
          const res = await fetch('/api/custom-sources/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url }),
          });
          const ret = await res.json();
          if (ret.success) {
            importUrlInput.value = '';
            alert('音源导入成功！');
            loadSourcesData();
          } else {
            alert('导入失败: ' + (ret.error || '未知错误'));
          }
        } catch (e) {
          alert('导入请求异常: ' + e.message);
        } finally {
          importBtn.innerText = '导入音源';
          importBtn.disabled = false;
        }
      };
    }
  }

  window.initSettingsPanel = () => {
    enhanceSelectElements();
    renderNativeCustomSources();
  };

  // 定时响应视图切换与动态渲染
  setInterval(() => {
    checkAndTransformToplistPage();
    updatePlayerSourceBadge();
    initSearchPageMultiSources();
    if (document.querySelector('.settings-page')) {
      enhanceSelectElements();
      renderNativeCustomSources();
    }
  }, 250);
})();
﻿
﻿
// ============================================================
// 📱 手机端左右滑动手势切换主分类 (首页 ⇄ 发现 ⇄ 排行榜)
(function() {
  function getCurrentCategoryIndex() {
    const full = decodeURIComponent(window.location.href);
    if (full.includes('category=排行榜') || full.includes('category=%E6%8E%92%E8%A1%8C%E6%A6%9C')) {
      return 2;
    }
    if (full.includes('/explore')) {
      return 1;
    }
    return 0;
  }

  function switchToCategoryIndex(index) {
    const navLinks = Array.from(document.querySelectorAll('.navigation-links a'));
    if (!navLinks.length) return;

    if (index === 0) {
      navLinks[0]?.click();
    } else if (index === 1) {
      navLinks[1]?.click();
    } else if (index === 2) {
      // 排行榜链接在第三个
      navLinks[2]?.click();
    }
  }

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  let isTracking = false;

  window.addEventListener('touchstart', (e) => {
    if (window.innerWidth > 768) return;
    if (e.touches.length !== 1) return;

    const target = e.target;
    // 如果手指在可横向滑动的容器（封面卡片区、搜索Tab、进度条、输入框等）内，不截胡手势
    if (target.closest('.cover-row, .aura-search-tabs-row, .vue-slider, .progress-bar, input, textarea, button')) {
      isTracking = false;
      return;
    }

    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchStartTime = Date.now();
    isTracking = true;
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (!isTracking || window.innerWidth > 768) return;
    isTracking = false;

    if (e.changedTouches.length !== 1) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX;
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    const elapsed = Date.now() - touchStartTime;

    // 水平滑动手势判定：横向位移 >= 35px，且横向大于纵向 1.2 倍，500ms 内完成
    if (Math.abs(deltaX) < 35 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2 || elapsed > 500) {
      return;
    }

    const curIdx = getCurrentCategoryIndex();
    let targetIdx = curIdx;
    if (deltaX < 0) {
      // 左滑 -> 下一个分类 (首页(0) -> 发现(1) -> 排行榜(2))
      if (curIdx < 2) {
        targetIdx = curIdx + 1;
      }
    } else {
      // 右滑 -> 上一个分类 (排行榜(2) -> 发现(1) -> 首页(0))
      if (curIdx > 0) {
        targetIdx = curIdx - 1;
      }
    }

    if (targetIdx !== curIdx) {
      switchToCategoryIndex(targetIdx);
    }
  }, { passive: true });
})();
