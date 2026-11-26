/* SVG 图元：格线、字符、装饰 */
(function (Z) {
  const U = Z.util;
  const A = U.attrs;

  function el(tag, attrs, inner) {
    return '<' + tag + A(attrs) + (inner === undefined ? '/>' : '>' + inner + '</' + tag + '>');
  }
  Z.el = el;

  function line(x1, y1, x2, y2, o) {
    o = o || {};
    return el('line', {
      x1: x1, y1: y2 === undefined ? y1 : y1, x2: x2, y2: y2,
      stroke: (o.dash && o.dashColor) || o.color || '#c9c9c9',
      'stroke-width': o.w || 0.25,
      'stroke-dasharray': o.dash ? (o.dashSize || '1.1,1.1') : null,
      'stroke-linecap': o.cap || 'butt',
    });
  }

  function rect(x, y, w, h, o) {
    o = o || {};
    return el('rect', {
      x: x, y: y, width: w, height: h, fill: o.fill || 'none',
      stroke: (o.dash && o.dashColor) || o.color || '#c9c9c9', 'stroke-width': o.w || 0.28,
      'stroke-dasharray': o.dash ? (o.dashSize || '1.1,1.1') : null,
      rx: o.rx,
    });
  }
  Z.line = line; Z.rect = rect;

  /* ---------------- 格型 ----------------
     每个函数返回 x/y/w/h 范围内的图元字符串。
     o: {color, dashColor, w, dashSize}  color=实线色 dashColor=虚线色 w=线宽
  ------------------------------------------------- */
  const dashAttr = { dash: true };   // 虚线用 dashColor，实线框用 color

  Z.grids = {
    tian: { label: '田字格', box: true, draw(x, y, w, h, o) {
      let s = rect(x, y, w, h, o);
      s += line(x + w / 2, y, x + w / 2, y + h, Object.assign({}, o, dashAttr));
      s += line(x, y + h / 2, x + w, y + h / 2, Object.assign({}, o, dashAttr));
      return s;
    }},
    mi: { label: '米字格', box: true, draw(x, y, w, h, o) {
      let s = Z.grids.tian.draw(x, y, w, h, o);
      s += line(x, y, x + w, y + h, Object.assign({}, o, dashAttr, { dashSize: '1.4,1.2' }));
      s += line(x + w, y, x, y + h, Object.assign({}, o, dashAttr, { dashSize: '1.4,1.2' }));
      return s;
    }},
    jiu: { label: '九宫格', box: true, draw(x, y, w, h, o) {
      let s = rect(x, y, w, h, o);
      for (let i = 1; i < 3; i++) {
        s += line(x, y + h * i / 3, x + w, y + h * i / 3, Object.assign({}, o, dashAttr));
        s += line(x + w * i / 3, y, x + w * i / 3, y + h, Object.assign({}, o, dashAttr));
      }
      return s;
    }},
    hui: { label: '回宫格', box: true, draw(x, y, w, h, o) {
      let s = rect(x, y, w, h, o);
      const ix = x + w * 0.25, iy = y + h * 0.25;
      s += rect(ix, iy, w * 0.5, h * 0.5, Object.assign({}, o, dashAttr, { dashSize: '0.9,0.9' }));
      s += line(x + w / 2, y, x + w / 2, iy, Object.assign({}, o, dashAttr));
      s += line(x + w / 2, iy + h * 0.5, x + w / 2, y + h, Object.assign({}, o, dashAttr));
      s += line(x, y + h / 2, ix, y + h / 2, Object.assign({}, o, dashAttr));
      s += line(ix + w * 0.5, y + h / 2, x + w, y + h / 2, Object.assign({}, o, dashAttr));
      return s;
    }},
    fang: { label: '方格', box: true, draw(x, y, w, h, o) { return rect(x, y, w, h, o); }},
    huitian: { label: '回田格', box: true, draw(x, y, w, h, o) {
      let s = rect(x, y, w, h, o);
      s += rect(x + w * 0.22, y + h * 0.22, w * 0.56, h * 0.56, Object.assign({}, o, dashAttr, { dashSize: '0.8,0.8' }));
      s += line(x + w / 2, y, x + w / 2, y + h, Object.assign({}, o, dashAttr));
      s += line(x, y + h / 2, x + w, y + h / 2, Object.assign({}, o, dashAttr));
      return s;
    }},
    huimi: { label: '回米格', box: true, draw(x, y, w, h, o) {
      let s = rect(x, y, w, h, o);
      const ix = w * 0.24, iy = h * 0.24;
      s += rect(x + ix, y + iy, w - ix * 2, h - iy * 2, Object.assign({}, o, dashAttr, { dashSize: '0.8,0.8' }));
      s += line(x + w / 2, y, x + w / 2, y + h, Object.assign({}, o, dashAttr));
      s += line(x, y + h / 2, x + w, y + h / 2, Object.assign({}, o, dashAttr));
      s += line(x, y, x + w, y + h, Object.assign({}, o, dashAttr, { dashSize: '1.6,1.4' }));
      s += line(x + w, y, x, y + h, Object.assign({}, o, dashAttr, { dashSize: '1.6,1.4' }));
      return s;
    }},
    zuowen: { label: '作文格', box: true, draw(x, y, w, h, o) {
      return rect(x, y, w, h, Object.assign({}, o, { w: (o.w || 0.28) * 0.8 }));
    }},
    shi: { label: '十字格', box: true, draw(x, y, w, h, o) {
      let s = rect(x, y, w, h, Object.assign({}, o, { w: (o.w || 0.28) * 0.7 }));
      s += line(x, y + h / 2, x + w, y + h / 2, Object.assign({}, o, dashAttr));
      s += line(x + w / 2, y, x + w / 2, y + h, Object.assign({}, o, dashAttr));
      return s;
    }},
    hollow: { label: '空心格', box: true, draw(x, y, w, h, o) {
      return rect(x, y, w, h, Object.assign({}, o, { dash: true, dashSize: '1.6,1.4' }));
    }},
    none: { label: '无格', box: true, draw() { return ''; }},

    /* 四线三格：按"行"绘制，不是按格 */
    four: { label: '四线三格', box: false, rowLine: true, draw(x, y, w, h, o) {
      let s = '';
      for (let i = 0; i < 4; i++) {
        const yy = y + h * i / 3;
        const solid = (i === 1 || i === 2);
        s += line(x, yy, x + w, yy, Object.assign({}, o, solid ? {} : dashAttr, { w: solid ? (o.w || .28) : (o.w || .28) * .8 }));
      }
      return s;
    }},
    /* 三线两格（英文常见双线） */
    three: { label: '三线格', box: false, rowLine: true, draw(x, y, w, h, o) {
      let s = line(x, y, x + w, y, Object.assign({}, o, dashAttr));
      s += line(x, y + h / 2, x + w, y + h / 2, o);
      s += line(x, y + h, x + w, y + h, o);
      return s;
    }},
    /* 单横线（数字/描线） */
    ruled: { label: '横线', box: false, rowLine: true, draw(x, y, w, h, o) {
      return line(x, y + h, x + w, y + h, o);
    }},
  };

  Z.gridOptions = Object.keys(Z.grids).map(k => ({ value: k, label: Z.grids[k].label }));

  /* 这个格型会画虚线吗？跑一遍 draw 看输出，省得每加一种格型都要手动记一遍 */
  Z.gridHasDash = {};
  Object.keys(Z.grids).forEach(k => {
    let s = '';
    try { s = Z.grids[k].draw(0, 0, 10, 10, { color: '#000', dashColor: '#000', w: 0.3 }); } catch (e) { s = ''; }
    Z.gridHasDash[k] = /stroke-dasharray/.test(s);
  });

  /* ---------------- 文字 ---------------- */

  /**
   * 在格子里写一个字。
   * mode: model 示范 / trace 描红 / hollow 双钩(空心) / blank 空白
   */
  Z.glyph = function (ch, x, y, w, h, opt) {
    if (!ch) return '';
    opt = opt || {};
    const fs = opt.size || Math.min(w, h) * (opt.ratio || 0.74);
    const cx = x + w / 2;
    const cy = y + h / 2 + fs * (opt.offsetY || 0);
    const baseline = cy + fs * 0.355;
    let fill = opt.color || '#1d1d1d';
    let stroke = null, sw = null, opacity = opt.opacity == null ? 1 : opt.opacity;

    if (opt.mode === 'trace') { fill = opt.traceColor || '#d9c9c9'; opacity = opt.traceOpacity == null ? .85 : opt.traceOpacity; }
    if (opt.mode === 'hollow') {
      fill = opt.hollowFill || 'none';
      stroke = opt.traceColor || '#9a9a9a';
      sw = Math.max(0.16, fs * 0.016);
      opacity = opt.traceOpacity == null ? .95 : opt.traceOpacity;
    }
    if (opt.mode === 'blank') return '';

    return el('text', {
      x: cx, y: baseline,
      'text-anchor': 'middle',
      'font-family': opt.family || 'sans-serif',
      'font-size': fs,
      'font-weight': opt.weight || null,
      'font-style': opt.italic ? 'italic' : null,
      fill: fill, stroke: stroke, 'stroke-width': sw, opacity: opacity < 1 ? opacity : null,
      'letter-spacing': null,
    }, U.esc(ch));
  };

  /** 自由文本（标题、拼音、页码等） */
  Z.text = function (str, x, y, opt) {
    opt = opt || {};
    return el('text', {
      x: x, y: y,
      'text-anchor': opt.anchor || 'start',
      'font-family': opt.family || 'sans-serif',
      'font-size': opt.size || 4,
      fill: opt.color || '#555',
      'letter-spacing': opt.spacing || null,
      opacity: opt.opacity == null ? null : opt.opacity,
      'font-weight': opt.weight || null,
    }, U.esc(str));
  };

  /** 下划线（姓名/班级填写位） */
  Z.blank = function (x, y, w, o) {
    o = o || {};
    return line(x, y, x + w, y, { color: o.color || '#8b8b8b', w: o.w || 0.25 });
  };
})(window.ZT);
