/* 排版引擎：纸张 → 行 → 格 → 字，输出整页 SVG */
(function (Z) {
  const U = Z.util, el = Z.el, rect = Z.rect, line = Z.line;

  Z.papers = [
    { value: 'A4', label: 'A4 210×297', w: 210, h: 297 },
    { value: 'A5', label: 'A5 148×210', w: 148, h: 210 },
    { value: 'B5', label: 'B5 176×250', w: 176, h: 250 },
    { value: 'Letter', label: 'Letter 216×279', w: 215.9, h: 279.4 },
    { value: 'square', label: '斗方 210×210', w: 210, h: 210 },
    { value: 'banner', label: '条幅 150×300', w: 150, h: 300 },
  ];

  Z.engine = {};

  /* ---------- 内容流 ---------- */

  /**
   * 把用户输入切成"组"（一个汉字 / 一个词 / 一个字母…）
   * groups: [{ text:'朋友', pinyin:'péng you' }]
   */
  Z.engine.groups = function (text, pinyinText, split) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const pys = (pinyinText || '').trim().split(/[\s,，、]+/);
    const groups = [];
    let pi = 0;
    lines.forEach(line => {
      if (!line) { groups.push({ break: true }); return; }
      let parts;
      if (split === 'char') parts = U.chars(line);
      else if (split === 'word') parts = line.split(/\s+/).filter(Boolean);
      else parts = U.chars(line);
      parts.forEach(p => {
        if (split === 'char') {
          groups.push({ text: p, pinyin: pys[pi] || '' });
        } else {
          const py = pys[pi] || '';
          groups.push({ text: p, pinyin: py, atomic: split === 'word' });
        }
        pi++;
      });
      groups.push({ lineBreak: true });
    });
    while (groups.length && (groups[groups.length - 1].lineBreak)) groups.pop();
    return groups;
  };

  /** 生成"每行一组"的槽位序列 */
  function slot(g, mode, opt) {
    return { text: g.text, pinyin: g.pinyin, mode: mode, style: opt };
  }

  Z.engine.lineGroups = function (groups, seq) {
    // 返回 [{ slots:[...] }] —— 每组占 rowsPerItem 行
    const out = [];
    groups.forEach(g => {
      if (g.lineBreak || g.break) return;
      const cycle = [];
      for (let i = 0; i < seq.model; i++) cycle.push(slot(g, 'model'));
      for (let i = 0; i < seq.trace; i++) cycle.push(slot(g, seq.traceStyle));
      for (let i = 0; i < seq.blank; i++) cycle.push(slot(g, 'blank'));
      if (!cycle.length) cycle.push(slot(g, 'blank'));
      for (let r = 0; r < (seq.rowsPerItem || 1); r++) out.push({ cycle: cycle.slice(), group: g });
      for (let r = 0; r < (seq.blankRows || 0); r++) out.push({ cycle: [{ text: '', mode: 'blank' }] });
    });
    return out;
  };

  Z.engine.flowSlots = function (groups, seq) {
    const out = [];
    groups.forEach(g => {
      if (g.break) { out.push({ pageBreak: true }); return; }
      if (g.lineBreak) { out.push({ lineBreak: true }); return; }
      const chars = U.chars(g.text);
      chars.forEach((ch, i) => {
        out.push({ text: ch, pinyin: g.pinyin ? (g.pinyin.split(/\s+/)[i] || '') : '', mode: seq.groupStyle || 'model' });
      });
      if (g.atomic) out.push({ gap: true });
    });
    return out;
  };

  /* ---------- 几何 ---------- */

  function geom(spec, contentH) {
    const p = spec.page;
    const pap = Z.papers.find(x => x.value === p.paper) || Z.papers[0];
    const W = pap.w, H = pap.h;
    const m = Object.assign({ t: 14, r: 12, b: 12, l: 12 }, p.margin || {});
    const headH = spec.header && spec.header.show ? (spec.header.height || 12) : 0;
    const footH = spec.footer && spec.footer.show ? (spec.footer.height || 8) : 0;
    const box = { x: m.l, y: m.t + headH, w: W - m.l - m.r, h: H - m.t - m.b - headH - footH };
    const g = spec.grid;
    const gd = Z.grids[g.type] || Z.grids.tian;
    const cellW = gd.box ? g.size : (g.charW || g.size * 0.62);
    const cellH = gd.box ? g.size : (g.rowH || g.size * 1.6);
    const pyH = spec.pinyin && spec.pinyin.show ? (spec.pinyin.height || g.size * 0.42) : 0;
    const rowH = cellH + (gd.box ? pyH : 0);
    const gx = g.gapX == null ? 0 : g.gapX;
    const gy = g.gapY == null ? 1.6 : g.gapY;

    const perLine = Math.max(1, Math.floor((box.w + gx) / (cellW + gx)) - (g.blankCols || 0));
    const perCol = Math.max(1, Math.floor((box.h + gy) / (rowH + gy)));
    const totalW = perLine * cellW + (perLine - 1) * gx;
    const totalH = perCol * rowH + (perCol - 1) * gy;
    const ox = box.x + (box.w - totalW) / 2 + (g.blankCols || 0) * (cellW + gx);
    const oy = box.y + (spec.grid.align === 'top' ? 0 : (box.h - totalH) / 2);
    return { W, H, m, box, gd, cellW, cellH, rowH, pyH, gx, gy, perLine, perCol, totalW, totalH, ox, oy };
  }
  Z.engine.geom = geom;

  /* ---------- 装饰 ---------- */

  function drawHeader(spec, G) {
    const h = spec.header; if (!h || !h.show) return '';
    const H = h.height || 12;
    const base = G.m.t + H * 0.62;
    let s = '';
    const fields = h.fields || [];
    // 先算出填写栏占掉的右侧宽度，标题只在剩下的区域里居中，避免压线
    const fieldsW = fields.length ? fields.length * ((h.fieldWidth || 30) + 4) - 4 : 0;
    const freeRight = G.W - G.m.r - fieldsW;
    if (h.title) {
      const cx = fields.length ? (G.m.l + freeRight) / 2 : G.W / 2;
      const freeW = (fields.length ? freeRight - G.m.l : G.W - G.m.l - G.m.r) - 2;
      const sp = h.titleSpacing == null ? 1.2 : h.titleSpacing;
      let size = h.titleSize || 7.4;
      const n = U.chars(h.title).length;
      if (n * (size + sp) > freeW) size = Math.max(4, freeW / n - sp);
      s += Z.text(h.title, cx, base, {
        anchor: 'middle', size: size,
        family: h.titleFamily || '"Songti SC","LXGW WenKai",serif',
        color: h.titleColor || '#1d1d1d', spacing: sp,
      });
    }
    if (fields.length) {
      const fw = h.fieldWidth || 30;
      let x = G.W - G.m.r;
      const sorted = fields.slice().reverse();
      sorted.forEach(f => {
        const label = f.label + '：';
        s += Z.text(label, x - f.width, base + (h.title ? 0.5 : 0), {
          size: 4.2, family: '"PingFang SC",sans-serif', color: '#5a6270',
        });
        const labelW = label.length * 4.2 * 0.62;
        s += Z.blank(x - f.width + labelW, base + (h.title ? 1.9 : 3.4), f.width - labelW - 2, { color: '#b6b6b6' });
        x -= f.width + 4;
      });
    } else if (h.subtitle) {
      s += Z.text(h.subtitle, G.W - G.m.r, base + 4, { anchor: 'end', size: 4.2, color: '#5a6270' });
    }
    return s;
  }

  function drawFooter(spec, G, pageNo, pageCount) {
    const f = spec.footer; if (!f || !f.show) return '';
    let s = '';
    const y = G.H - G.m.b * 0.55;
    if (f.note) s += Z.text(f.note, G.m.l, y, { size: 3.6, color: '#8b8b8b' });
    if (f.page) s += Z.text(pageNo + ' / ' + pageCount, G.W - G.m.r, y, { anchor: 'end', size: 3.6, color: '#8b8b8b' });
    return s;
  }

  function drawFrame(spec, G) {
    const f = spec.frame; if (!f || f.type === 'none') return '';
    const vertical = spec.flow && spec.flow.dir === 'v';
    const col = f.color || '#3a3a3a';
    const w = f.width || 0.5;
    let s = '';
    const b = spec.page.borderPad == null ? 4 : spec.page.borderPad;
    const x = G.m.l - b, y = G.m.t - b, ww = G.box.w + b * 2, hh = G.box.h + b * 2;
    if (f.type === 'single') s += rect(x, y, ww, hh, { color: col, w: w });
    if (f.type === 'double') {
      s += rect(x, y, ww, hh, { color: col, w: w });
      s += rect(x + 1.6, y + 1.6, ww - 3.2, hh - 3.2, { color: col, w: w * 0.55 });
    }
    if (f.type === 'guide') { // 界栏：竖排在列间、横排在行间画分隔线
      const n = vertical ? G.perLine : G.perCol;
      for (let i = 1; i < n; i++) {
        if (vertical) {
          const xc = G.ox + (G.perLine - i) * (G.cellW + G.gx) - G.gx / 2;
          s += line(xc, y, xc, y + hh, { color: col, w: w * 0.6 });
        } else {
          const yc = G.oy + i * (G.rowH + G.gy) - G.gy / 2;
          s += line(x, yc, x + ww, yc, { color: col, w: w * 0.6 });
        }
      }
    }
    return s;
  }

  function drawWatermark(spec, G) {
    const wm = spec.watermark; if (!wm || !wm.text) return '';
    const s = [];
    for (let i = 0; i < 3; i++) {
      s.push(el('text', {
        x: G.W * (0.22 + i * 0.28), y: G.H * (0.32 + (i % 2) * 0.34),
        'font-size': 34, fill: '#9b9b9b', opacity: wm.opacity == null ? 0.06 : wm.opacity,
        'text-anchor': 'middle',
        'font-family': '"Songti SC",serif',
        transform: 'rotate(-18 ' + G.W / 2 + ' ' + G.H / 2 + ')',
      }, U.esc(wm.text)));
    }
    return s.join('');
  }

  /* ---------- 单页 ---------- */

  /**
   * lines: 每行 = slots[]（横排）；dir=v 时 lines 表示列（自上而下），从右往左排。
   * spec: 见 build()
   */
  Z.engine.renderPage = function (spec, G, lines, pageNo, pageCount) {
    const g = spec.grid, gd = G.gd;
    const colors = Object.assign({ line: '#d8d8d8', dash: '#e6b8b8', ink: '#1f1f1f', trace: '#e0a9a9' }, spec.colors || {});
    const gridOpt = { color: colors.line, dashColor: colors.dash, w: g.lineWidth || 0.28 };
    let body = '';

    // 行/列方向
    const vertical = spec.flow && spec.flow.dir === 'v';

    lines.forEach((line, li) => {
      const slots = line.slots || line;
      if (vertical) {
        const colIndex = li;
        const x = G.ox + (G.perLine - 1 - colIndex) * (G.cellW + G.gx);
        slots.forEach((s, ci) => {
          if (s.gap) return;
          drawSlot(s, x, G.oy + ci * (G.cellH + G.gy), G.cellW, G.cellH, 0, true);
        });
      } else {
        const y = G.oy + li * (G.rowH + G.gy);
        slots.forEach((s, ci) => {
          if (s.gap) return;
          drawSlot(s, G.ox + ci * (G.cellW + G.gx), y, G.cellW, G.cellH, G.pyH, false);
        });
      }
    });

    function drawSlot(s, x, y, w, h, pyH, vert) {
      const mode = s.mode || 'model';
      if (mode === 'gap') return;
      if (!gd.rowLine) body += gd.draw(x, y + (vert ? 0 : pyH), w, h, gridOpt);
      if (s.pattern) {
        const box = { x: x + w * 0.08, y: y + pyH + h * 0.08, w: w * 0.84, h: h * 0.84 };
        (s.pattern.draw(box) || []).forEach(d => {
          if (/^\s*</.test(d)) { body += d; return; }
          body += el('path', {
            d: d, fill: 'none',
            stroke: mode === 'model' ? colors.ink : colors.trace,
            'stroke-width': (spec.grid.lineWidth || 0.28) * (mode === 'model' ? 1.1 : 1),
            'stroke-linecap': 'round', 'stroke-linejoin': 'round',
            'stroke-dasharray': mode === 'trace' ? '1.6,1.2' : null,
            opacity: mode === 'model' ? 1 : (spec.trace && spec.trace.opacity || 0.5),
          });
        });
        return;
      }
      if (s.image) {
        const id = 'cl' + (Z.engine._clip = (Z.engine._clip || 0) + 1);
        const im = s.image;
        body += el('clipPath', { id: id }, rect(x, y + pyH, w, h, { color: 'none', fill: '#000' }));
        body += el('g', { 'clip-path': 'url(#' + id + ')' },
          el('image', {
            href: im.src, x: x - im.col * w, y: y + pyH - im.row * h,
            width: im.cols * w, height: im.rows * h,
            opacity: im.opacity == null ? 1 : im.opacity,
            style: im.filter || '',
            preserveAspectRatio: 'xMidYMid meet',
          }));
        return;
      }
      if (s.stroke) {
        const box = { x: x + w * 0.14, y: y + pyH + h * 0.14, w: w * 0.72, h: h * 0.72 };
        body += el('path', {
          d: Z.brushPath(s.stroke.pts, s.stroke.ws, box),
          fill: mode === 'model' ? colors.ink : colors.trace,
          opacity: mode === 'model' ? 1 : (spec.trace && spec.trace.opacity || 0.4),
        });
        if (s.label) body += Z.text(s.label, x + w * 0.08, y + pyH + h * 0.98, { size: h * 0.2, color: '#8b8b8b' });
        return;
      }
      if (!s.text && !s.seal) return;
      if (s.seal) {
        const sw = Math.min(w, h) * 0.78, sx = x + (w - sw) / 2, sy = y + pyH + (h - sw) / 2;
        body += el('rect', { x: sx, y: sy, width: sw, height: sw, fill: s.sealColor || '#a8352a', rx: sw * 0.08 });
        const cs = U.chars(s.seal).slice(0, 4);
        const per = cs.length > 1 ? sw * 0.42 : sw * 0.62;
        cs.forEach((ch, i) => {
          const cx = sx + (i % 2 ? sw * 0.5 : 0) + sw * 0.25;
          const cy = sy + (i < 2 ? sw * 0.3 : sw * 0.76);
          body += el('text', {
            x: cx, y: cs.length > 1 ? cy : sy + sw * 0.7, 'text-anchor': 'middle',
            'font-family': '"Songti SC",serif', 'font-size': per, fill: '#fff',
          }, U.esc(ch));
        });
        return;
      }
      const fontFamily = s.family || spec.font && spec.font.family || '"LXGW WenKai",serif';
      const opt = {
        family: fontFamily,
        ratio: spec.font && spec.font.ratio || g.ratio || 0.76,
        mode: mode,
        color: s.color || colors.ink,
        traceColor: s.traceColor || colors.trace,
        traceOpacity: spec.trace && spec.trace.opacity == null ? 0.5 : spec.trace.opacity,
        hollowFill: spec.trace && spec.trace.hollowFill,
        size: s.size || cellFontSize(w, h, vert),
        italic: spec.font && spec.font.italic,
        offsetY: spec.font && spec.font.offsetY || 0,
      };
      if (gd.rowLine) {
        body += lineText(s, x, y, w, h, opt);
      } else {
        body += Z.glyph(s.text, x, y + pyH, w, h, opt);
        if (spec.pinyin && spec.pinyin.show && s.pinyin && showPy(mode)) {
          body += Z.text(s.pinyin, x + w / 2, y + pyH * 0.82, {
            anchor: 'middle', size: pyH * 0.62,
            family: spec.pinyin.family || '"Times New Roman","PingFang SC",serif',
            color: spec.pinyin.color || '#b06a5a',
          });
        }
      }
    }

    function showPy(mode) {
      const scope = (spec.pinyin && spec.pinyin.scope) || 'all';
      if (scope === 'all') return true;
      if (scope === 'model') return mode === 'model';
      if (scope === 'model-trace') return mode !== 'blank';
      return false;
    }

    function cellFontSize(w, h, vert) {
      // 有格时字号只认「字占格比例」；font.size 是给四线格这类按行画的格型用的（见 lineText）
      return Math.min(w, h) * (spec.font && spec.font.ratio || g.ratio || 0.76);
    }

    function lineText(s, x, y, w, h, opt) {
      // 四线三格 / 横线：字放在整行的槽位里
      const type = g.type;
      let fs = opt.size || h * 0.52, baseline;
      if (type === 'four') { baseline = y + h * 2 / 3; fs = spec.font && spec.font.size || h * 0.5; }
      else if (type === 'three') { baseline = y + h; fs = spec.font && spec.font.size || h * 0.62; }
      else { baseline = y + h * 0.86; fs = spec.font && spec.font.size || h * 0.6; }
      if (s.mode === 'blank') return '';
      const cx = x + w / 2;
      let fill = opt.color, stroke = null, sw = null, op = 1;
      if (s.mode === 'trace') { fill = colors.trace; op = opt.traceOpacity; }
      if (s.mode === 'hollow') { fill = 'none'; stroke = colors.trace; sw = fs * 0.018; op = 0.95; }
      return el('text', {
        x: cx, y: baseline, 'text-anchor': 'middle', 'font-family': opt.family,
        'font-size': fs, fill: fill, stroke: stroke, 'stroke-width': sw,
        opacity: op < 1 ? op : null, 'font-style': opt.italic ? 'italic' : null,
      }, U.esc(s.text));
    }

    // 线型格的整行横线
    let rowLines = '';
    if (gd.rowLine) {
      lines.forEach((line, li) => {
        if (vertical) return;
        const y = G.oy + li * (G.rowH + G.gy);
        rowLines += gd.draw(G.ox, y, G.perLine * G.cellW + (G.perLine - 1) * G.gx, G.cellH, gridOpt);
      });
    }
    // 斜线辅助（意大利斜体 / 数字右倾）
    if (spec.grid.slant) {
      const ang = (spec.grid.slantAngle || 15) * Math.PI / 180;
      const step = spec.grid.slantStep || Math.max(4, G.cellW * 0.75);
      const rise = G.totalH * Math.tan(ang);
      let sl = '';
      for (let x = G.ox - rise; x < G.ox + G.totalW + step; x += step) {
        sl += line(x, G.oy + G.totalH, x + rise, G.oy, { color: colors.line, w: (spec.grid.lineWidth || 0.28) * 0.8, dash: true, dashSize: '1.2,1.8' });
      }
      rowLines += el('clipPath', { id: 'slantClip' }, rect(G.ox, G.oy, G.totalW, G.totalH, { color: 'none', fill: '#000' })) +
        el('g', { 'clip-path': 'url(#slantClip)' }, sl);
    }

    const bg = spec.paperBg && spec.paperBg !== '#ffffff'
      ? rect(0, 0, G.W, G.H, { fill: spec.paperBg, color: 'none' }) : '';

    const svg = el('svg', {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 ' + G.W + ' ' + G.H,
      width: G.W + 'mm', height: G.H + 'mm',
      class: 'page-svg',
      preserveAspectRatio: 'xMidYMid meet',
    }, bg + drawWatermark(spec, G) + rowLines + body
        + drawFrame(spec, G) + drawHeader(spec, G) + drawFooter(spec, G, pageNo, pageCount));
    return svg;
  };

  /* ---------- 整帖 ---------- */

  /**
   * spec: 见 modules 中的 defaults
   * 返回 {pages:[svg], perLine, perCol, capacity}
   */
  Z.engine.build = function (spec, opts) {
    opts = opts || {};
    const G = geom(spec, 0);
    const vertical = spec.flow && spec.flow.dir === 'v';
    const slotsPerLine = vertical ? G.perCol : G.perLine;   // 一行/一列里的槽位数
    const linesPerPage = vertical ? G.perLine : G.perCol;    // 一页的行数/列数
    const perRowSlots = slotsPerLine;
    const capacity = perRowSlots * linesPerPage;

    let lines = [];   // [{slots:[...]}]
    if (opts.customLines) {
      lines = opts.customLines;
    } else if (spec.seq && spec.seq.mode === 'group') {
      // 词组：整词不拆行，每词写若干遍，遍与遍之间空一格
      const reps = Math.max(1, spec.seq.model);
      let cur = [];
      opts.groups.forEach(g => {
        if (g.lineBreak || g.break) { if (cur.length) { lines.push({ slots: cur }); cur = []; } return; }
        const unit = U.chars(g.text).map(ch => ({ text: ch, mode: spec.seq.groupStyle || 'model' }));
        const grp = [];
        for (let r = 0; r < reps; r++) {
          grp.push.apply(grp, unit);
          if (spec.seq.groupGap !== false) grp.push({ text: '', mode: 'gap' });
        }
        if (cur.length && cur.length + grp.length > perRowSlots) { lines.push({ slots: cur }); cur = []; }
        cur.push.apply(cur, grp);
        if (cur.length >= perRowSlots) { lines.push({ slots: cur }); cur = []; }
      });
      if (cur.length) lines.push({ slots: cur });
    } else if (spec.seq && spec.seq.mode === 'flow') {
      const slots = Z.engine.flowSlots(opts.groups, spec.seq);
      for (let i = 0; i < (spec.seq.indent || 0); i++) slots.unshift({ text: '', mode: 'blank' });
      let cur = [];
      slots.forEach(s => {
        if (s.lineBreak) { if (cur.length) { lines.push({ slots: cur }); cur = []; } return; }
        if (s.pageBreak) { if (cur.length) { lines.push({ slots: cur }); cur = []; } lines.push({ pageBreak: true }); return; }
        if (cur.length >= perRowSlots) { lines.push({ slots: cur }); cur = []; }
        cur.push(s);
      });
      if (cur.length) lines.push({ slots: cur });
    } else {
      const groups = Z.engine.lineGroups(opts.groups, spec.seq);
      groups.forEach(gp => {
        const slots = [];
        for (let i = 0; i < perRowSlots; i++) {
          const s = gp.cycle[i % gp.cycle.length];
          if (spec.seq.stopAfterCycle) { if (i >= gp.cycle.length) break; }
          slots.push(s);
        }
        for (let r = 1; r < (spec.seq.repeatLine || 1); r++) lines.push({ slots: slots.slice() });
        lines.push({ slots: slots, fresh: true });
      });
    }

    // 本页到底画了哪几种格子内容：面板据此决定「范字/描红」相关控件显示哪些
    const modes = {};
    lines.forEach(ln => (ln.slots || []).forEach(s => { if (s.mode) modes[s.mode] = true; }));

    // 页尾补空格行 / 追加空白页，让整页格子排满
    const blankLine = () => ({ slots: Array.from({ length: slotsPerLine }, () => ({ text: '', mode: 'blank' })) });
    if (spec.grid.fillPage !== false) {
      const rem = lines.length % linesPerPage;
      if (rem) for (let i = rem; i < linesPerPage; i++) lines.push(blankLine());
      const extra = spec.grid.extraPages || 0;
      for (let p = 0; p < extra; p++) for (let i = 0; i < linesPerPage; i++) lines.push(blankLine());
    }

    // 分页
    const pages = [];
    let bucket = [];
    lines.forEach(ln => {
      if (ln.pageBreak) { if (bucket.length) { pages.push(bucket); bucket = []; } return; }
      if (bucket.length >= linesPerPage) { pages.push(bucket); bucket = []; }
      bucket.push(ln);
    });
    if (bucket.length) pages.push(bucket);
    if (!pages.length) pages.push([]);

    const svgs = pages.map((ls, i) => Z.engine.renderPage(spec, G, ls, i + 1, pages.length));
    return {
      pages: svgs, perLine: G.perLine, perCol: G.perCol, slotsPerLine: slotsPerLine,
      linesPerPage: linesPerPage, capacity: capacity, geo: G, modes: modes,
    };
  };
})(window.ZT);
