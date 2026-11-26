/* 字体：内置开源字体登记、检测、导入、导出用字节缓存 */
(function (Z) {
  const U = Z.util;

  // 全部字体均为 SIL Open Font License 1.1，随项目本地分发，离线可用
  const ZT_FONTS = [
    { id: 'wenkai', name: '霞鹜文楷 · 规范楷体', family: 'LXGW WenKai', file: 'assets/fonts/LXGWWenKai-Regular.ttf',
      kind: '硬笔楷体', usage: 'hard', license: 'SIL OFL 1.1', sample: '永和大' },
    { id: 'mashan', name: '马善政 · 毛笔楷书', family: 'Ma Shan Zheng', file: 'assets/fonts/MaShanZheng-Regular.ttf',
      kind: '软笔楷书', usage: 'both', license: 'SIL OFL 1.1', sample: '永和' },
    { id: 'zhimang', name: '之芒 · 毛笔行书', family: 'Zhi Mang Xing', file: 'assets/fonts/ZhiMangXing-Regular.ttf',
      kind: '软笔行书', usage: 'brush', license: 'SIL OFL 1.1', sample: '永和' },
    { id: 'liujian', name: '柳建 · 毛笔草书', family: 'Liu Jian Mao Cao', file: 'assets/fonts/LiuJianMaoCao-Regular.ttf',
      kind: '软笔草书', usage: 'brush', license: 'SIL OFL 1.1', sample: '永和' },
    { id: 'longcang', name: '龙藏 · 硬笔行楷', family: 'Long Cang', file: 'assets/fonts/LongCang-Regular.ttf',
      kind: '硬笔行楷', usage: 'hard', license: 'SIL OFL 1.1', sample: '永和' },
    { id: 'xiaowei', name: '站酷小薇 · 碑刻风', family: 'ZCOOL XiaoWei', file: 'assets/fonts/ZCOOLXiaoWei-Regular.ttf',
      kind: '魏碑/隶意', usage: 'both', license: 'SIL OFL 1.1', sample: '永和' },
    { id: 'patrick', name: 'Patrick Hand · 英文手写', family: 'Patrick Hand', file: 'assets/fonts/PatrickHand-Regular.ttf',
      kind: '英文印刷手写', usage: 'latin', license: 'SIL OFL 1.1', sample: 'Aa Bb' },
    { id: 'shadows', name: 'Shadows Into Light · 英文连笔', family: 'Shadows Into Light', file: 'assets/fonts/ShadowsIntoLight.ttf',
      kind: '英文圆体连笔', usage: 'latin', license: 'SIL OFL 1.1', sample: 'Aa Bb' },
    // 系统字体（无需下载，本机存在即可）
    { id: 'sys-song', name: '系统宋体', family: 'Songti SC', fallback: '"Songti SC","SimSun",serif',
      kind: '系统 · 宋体', usage: 'both', system: true, sample: '永和' },
    { id: 'sys-ping', name: '系统黑体（苹方）', family: 'PingFang SC', fallback: '"PingFang SC","Microsoft YaHei",sans-serif',
      kind: '系统 · 黑体', usage: 'hard', system: true, sample: '永和' },
    { id: 'sys-kai', name: '系统楷体', family: 'Kaiti SC', fallback: '"Kaiti SC","KaiTi","STKaiti",serif',
      kind: '系统 · 楷体', usage: 'both', system: true, sample: '永和' },
    { id: 'sys-xing', name: '系统行楷', family: 'Xingkai SC', fallback: '"Xingkai SC","STXingkai",serif',
      kind: '系统 · 行楷', usage: 'brush', system: true, sample: '永和' },
    { id: 'sys-fang', name: '系统仿宋', family: 'STFangsong', fallback: '"STFangsong","FangSong",serif',
      kind: '系统 · 仿宋', usage: 'hard', system: true, sample: '永和' },
    { id: 'sys-li', name: '系统隶书', family: 'Baoli SC', fallback: '"Baoli SC","LiSu","STLiti",serif',
      kind: '系统 · 隶书', usage: 'brush', system: true, sample: '永和' },
    { id: 'sys-en', name: '系统英文手写（Chalkboard）', family: 'Chalkboard', fallback: '"Chalkboard SE","Chalkboard",cursive',
      kind: '系统 · 英文', usage: 'latin', system: true, sample: 'Aa Bb' },
  ];

  const bytesCache = new Map();   // family -> ArrayBuffer（导出 PNG/嵌字体用）
  const imported = new Map();     // family -> {name, base64}
  const status = new Map();       // id -> 'loading' | 'ok' | 'miss'

  Z.fonts = {
    all() { return ZT_FONTS.concat([...imported.values()]); },

    /** 供下拉框使用：value = CSS font-family 串 */
    cssFamily(id) {
      const f = this.all().find(x => x.id === id);
      if (!f) return id;
      return f.file || f.base64 ? '"' + f.family + '","Songti SC",serif' : (f.fallback || '"' + f.family + '"');
    },
    find(id) { return this.all().find(x => x.id === id); },

    declare() {
      const css = ZT_FONTS.filter(f => f.file).map(f =>
        '@font-face{font-family:"' + f.family + '";src:url("' + f.file + '") format("truetype");font-display:swap;}').join('\n');
      const st = document.createElement('style');
      st.id = 'zt-fonts';
      st.textContent = css;
      document.head.appendChild(st);
      ZT_FONTS.forEach(f => { if (f.file) this.probe(f); else status.set(f.id, this.sysCheck(f) ? 'ok' : 'miss'); });
    },

    /** 系统字体是否真的存在：宽度对比法（document.fonts.check 对缺失字族也会返回 true） */
    sysCheck(f) {
      try {
        const c = this._ctx || (this._ctx = document.createElement('canvas').getContext('2d'));
        const m = (spec, txt) => { c.font = spec; return c.measureText(txt).width; };
        const texts = ['永字八法', '永和九年歲在', 'ABCDEFG'];
        const identical = fallback => texts.every(t =>
          m('40px "' + f.family + '",' + fallback, t) === m('40px ' + fallback, t));
        return !(identical('monospace') && identical('cursive'));
      } catch (e) { return false; }
    },

    probe(f) {
      status.set(f.id, 'loading');
      if (!document.fonts || !document.fonts.load) { status.set(f.id, 'unknown'); return; }
      Promise.all([
        document.fonts.load('16px "' + f.family + '"', '永'),
        fetch(f.file).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
          .then(b => { bytesCache.set(f.family, b); }).catch(() => {}),
      ]).then(() => {
        status.set(f.id, bytesCache.has(f.family) ? 'ok' : 'miss');
        Z.app && Z.app.refreshFontBadge && Z.app.refreshFontBadge();
      }).catch(() => { status.set(f.id, 'miss'); Z.app && Z.app.refreshFontBadge && Z.app.refreshFontBadge(); });
    },

    state(id) { return status.get(id) || 'unknown'; },
    bytes(family) { return bytesCache.get(family) || null; },
    cacheBytes(family, buf) { bytesCache.set(family, buf); },

    /** 用户导入自己的字体（例如买到的欧体/颜体字库） */
    importFiles(fileList, cb) {
      const arr = [...fileList];
      let done = 0;
      arr.forEach(file => {
        const fr = new FileReader();
        fr.onload = () => {
          const buf = fr.result;
          const fname = file.name.replace(/\.(ttf|otf|ttc|woff2?)$/i, '');
          const family = 'ZT-' + fname.replace(/[^\w\u4e00-\u9fa5-]/g, '');
          try {
            const face = new FontFace(family, buf);
            face.load().then(() => {
              document.fonts.add(face);
              imported.set(family, {
                id: family, name: fname + '（导入）', family: family, base64: U.bufferToBase64(buf),
                kind: '自定义', usage: 'both', system: false, sample: '永和', source: file.name,
              });
              status.set(family, 'ok');
              this.persistImported();
              done++;
              if (done === arr.length) cb && cb();
            }).catch(() => { U.toast('「' + file.name + '」无法解析，可能格式不支持'); });
          } catch (e) { U.toast('「' + file.name + '」加载失败：' + e.message); }
        };
        fr.readAsArrayBuffer(file);
      });
    },

    /** 导入的字体存进 IndexedDB，下次打开还在（file:// 下可能不可用，自动降级） */
    persistImported() {
      if (!window.indexedDB) return;
      try {
        const req = indexedDB.open('zitie-studio', 1);
        req.onupgradeneeded = () => { req.result.createObjectStore('fonts', { keyPath: 'family' }); };
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('fonts', 'readwrite');
          [...imported.values()].forEach(f => tx.objectStore('fonts').put({ family: f.family, b64: f.base64, name: f.source }));
        };
        req.onerror = () => {};
      } catch (e) {}
    },
    restoreImported(cb) {
      if (!window.indexedDB) { cb && cb(); return; }
      try {
        const req = indexedDB.open('zitie-studio', 1);
        req.onsuccess = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains('fonts')) { cb && cb(); return; }
            const q = db.transaction('fonts').objectStore('fonts').getAll();
            q.onsuccess = () => {
              (q.result || []).forEach(rec => {
                const bin = atob(rec.b64);
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                const face = new FontFace(rec.family, bytes.buffer);
                face.load().then(() => {
                  document.fonts.add(face);
                  const item = { id: rec.family, name: rec.name + '（导入）', family: rec.family, base64: rec.b64,
                    kind: '自定义', usage: 'both', system: false, sample: '永和', source: rec.name };
                  imported.set(rec.family, item); status.set(rec.family, 'ok');
                  cb && cb();
                }).catch(() => cb && cb());
              });
              if (!(q.result || []).length) cb && cb();
            };
            q.onerror = () => cb && cb();
          } catch (e) { cb && cb(); }
        };
        req.onerror = () => cb && cb();
        setTimeout(() => cb && cb(), 1500);
      } catch (e) { cb && cb(); }
    },

    listForUI() {
      return this.all().map(f => ({
        id: f.id, name: f.name, kind: f.kind, sample: f.sample, family: f.family,
        state: f.system ? (this.sysCheck(f) ? 'ok' : 'miss') : this.state(f.id),
        file: f.file,
      }));
    },
  };
})(window.ZT);
