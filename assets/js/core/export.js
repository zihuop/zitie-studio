/* 导出：打印 / SVG / PNG / 离线网页 */
(function (Z) {
  const U = Z.util;

  /** 找出页面里用到的字族，生成 @font-face（data URI，保证脱离服务也能渲染） */
  function usedFamilies(spec) {
    const fams = new Set();
    const grab = s => {
      String(s || '').split(',').forEach(p => {
        p = p.trim().replace(/^["']|["']$/g, '');
        if (p && !/^(serif|sans-serif|cursive|monospace)$/.test(p)) fams.add(p);
      });
    };
    if (spec.font) grab(Z.fonts.cssFamily(spec.font.id) || spec.font.family);
    if (spec.header && spec.header.titleFamily) grab(spec.header.titleFamily);
    return [...fams];
  }

  const b64Cache = new Map();
  function faceCSS(f) {
    const rec = Z.fonts.all().find(x => x.family === f);
    if (rec && rec.base64) return '@font-face{font-family:"' + f + '";src:url(data:font/ttf;base64,' + rec.base64 + ') format("truetype");}\n';
    let b64 = b64Cache.get(f);
    if (b64 === undefined) {
      const buf = Z.fonts.bytes(f);
      b64 = buf ? U.bufferToBase64(buf) : '';
      b64Cache.set(f, b64);
    }
    return b64 ? '@font-face{font-family:"' + f + '";src:url(data:font/ttf;base64,' + b64 + ') format("truetype");}\n' : '';
  }

  function fontCSS(spec) {
    return usedFamilies(spec).map(faceCSS).join('');
  }

  /** 导出前确保字体字节已就绪（file:// 下 fetch 可能失败，失败则不带内嵌字体并提示） */
  function withFonts(spec, done) {
    if (!Z.exporter.embed) return done('');
    const missing = usedFamilies(spec).filter(f => {
      const rec = Z.fonts.all().find(x => x.family === f);
      return !(rec && rec.base64) && !Z.fonts.bytes(f);
    });
    if (!missing.length) return done(fontCSS(spec));
    Promise.all(missing.map(f => {
      const rec = Z.fonts.all().find(x => x.family === f);
      if (!rec || !rec.file) return Promise.resolve();
      return fetch(rec.file).then(r => (r.ok ? r.arrayBuffer() : null))
        .then(b => { if (b) Z.fonts.cacheBytes(f, b); }).catch(() => {});
    })).then(() => {
      const css = fontCSS(spec);
      if (!css) U.toast('本机字体无法内嵌，导出的文件将依赖打开设备的字体', 4000);
      done(css);
    });
  }

  function sizeTip(name, text, H, css) {
    const mb = text.length / 1048576;
    const size = mb >= 1 ? mb.toFixed(1) + 'MB' : Math.round(text.length / 1024) + 'KB';
    U.toast(name + '（' + H + ' 页 · ' + size + (css ? '，已内嵌字体' : '，未内嵌字体') + '）', 3600);
  }

  function inject(svg, css) {
    if (!css) return svg;
    return svg.replace(/^(<svg[^>]*>)/, '$1<style>' + css + '</style>');
  }

  Z.exporter = {
    embed: true,

    print() {
      const pages = document.querySelectorAll('#sheet .sheet-page');
      if (!pages.length) { U.toast('还没有生成内容'); return; }
      window.print();
    },

    /** 多页合成一个 SVG（纵向排列，页面之间留 6mm 空白便于识别） */
    svg(spec, pages, name) {
      withFonts(spec, css => {
        const H = pages.length;
        const first = pages[0].match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
        const w = first ? +first[1] : 210, h = first ? +first[2] : 297;
        const gap = 6;
        const body = pages.map((p, i) =>
          '<g transform="translate(0,' + (i * (h + gap)) + ')">' + p.replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>').join('');
        const out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + (H * h + (H - 1) * gap) +
          '" width="' + w + 'mm" height="' + (H * h + (H - 1) * gap) + 'mm">' + (css ? '<style>' + css + '</style>' : '') + body + '</svg>';
        U.download(name + '.svg', new Blob([out], { type: 'image/svg+xml' }));
        sizeTip('已导出 SVG', out, H, css);
      });
    },

    png(spec, pages, name, dpi, cb) {
      withFonts(spec, css => {
        const scale = (dpi || 200) / 25.4;   // mm → px
        let i = 0;
        const next = () => {
          if (i >= pages.length) { U.toast('已导出 ' + pages.length + ' 张 PNG'); cb && cb(); return; }
          const idx = i++;
          const svg = inject(pages[idx], css);
          const m = svg.match(/width="([\d.]+)mm" height="([\d.]+)mm"/);
          const w = (m ? +m[1] : 210) * scale, h = (m ? +m[2] : 297) * scale;
          const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
          const img = new Image();
          const release = () => URL.revokeObjectURL(url);
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = Math.round(w); c.height = Math.round(h);
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            release();
            c.toBlob(b => {
              U.download(name + '-第' + (idx + 1) + '页.png', b);
              setTimeout(next, 260);
            }, 'image/png');
          };
          img.onerror = () => { release(); U.toast('PNG 导出失败，请改用「打印 / 存 PDF」'); cb && cb(true); };
          img.src = url;
        };
        next();
      });
    },

    /** 单文件离线网页：拷到任何设备双击即可打印 */
    html(spec, pages, name, title) {
      withFonts(spec, css => {
        const m = pages[0].match(/width="([\d.]+)mm" height="([\d.]+)mm"/);
        const w = m ? m[1] : 210, h = m ? m[2] : 297;
        if (css.length > 12e6) U.toast('正在内嵌大字体文件，请稍候…', 3000);
        const doc = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + U.esc(title || name) +
          '</title><style>' + css +
          '@page{size:' + w + 'mm ' + h + 'mm;margin:0}html,body{margin:0;background:#fff}' +
          '.p{break-after:page;page-break-after:after}.p:last-child{break-after:auto}' +
          'svg{display:block;width:' + w + 'mm;height:' + h + 'mm}' +
          '@media screen{body{padding:16px;background:#eee}.wrap{display:flex;flex-direction:column;gap:16px;align-items:center}' +
          'svg{box-shadow:0 4px 18px rgba(0,0,0,.15);background:#fff}}' +
          '</style></head><body><div class="wrap">' +
          pages.map(p => '<div class="p">' + p + '</div>').join('') + '</div></body></html>';
        U.download(name + '.html', new Blob([doc], { type: 'text/html;charset=utf-8' }));
        sizeTip('已导出离线网页', doc, pages.length, css);
      });
    },
  };
})(window.ZT);
