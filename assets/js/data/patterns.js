/* 控笔练习图案生成器（全部由代码绘制，不引用任何外部素材） */
(function (Z) {
  const U = Z.util, n = U.n;

  function poly(pts, close) {
    let d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
    for (let i = 1; i < pts.length; i++) d += 'L' + n(pts[i][0]) + ' ' + n(pts[i][1]);
    return close ? d + 'Z' : d;
  }
  function wave(box, cycles, amp, phase) {
    const pts = [];
    const N = 60;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      pts.push([box.x + t * box.w, box.y + box.h / 2 + Math.sin(t * Math.PI * 2 * cycles + (phase || 0)) * amp]);
    }
    return pts;
  }
  function spiral(box, turns) {
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const R = Math.min(box.w, box.h) / 2 * 0.92;
    const pts = [];
    const N = 240, T = turns * Math.PI * 2;
    for (let i = 0; i <= N; i++) {
      const a = T * i / N;
      const r = R * i / N;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return pts;
  }
  function loops(box, count) {
    const pts = [];
    const step = box.w / count, cy = box.y + box.h / 2, ry = box.h * 0.42;
    for (let i = 0; i < count; i++) {
      for (let a = 0; a <= 32; a++) {
        const t = a / 32 * Math.PI * 2;
        pts.push([box.x + i * step + step / 2 + Math.cos(t) * step * 0.42 + Math.sin(t) * step * 0.12,
          cy + Math.sin(t) * ry]);
      }
    }
    return pts;
  }
  function zigzag(box, teeth) {
    const pts = [];
    for (let i = 0; i <= teeth; i++) {
      pts.push([box.x + (box.w * i) / teeth, box.y + (i % 2 ? box.h * 0.88 : box.h * 0.12)]);
    }
    return pts;
  }
  function gridDots(box, cols, rows) {
    const out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      out.push([box.x + (c + 0.5) * box.w / cols, box.y + (r + 0.5) * box.h / rows]);
    }
    return out;
  }
  function corners(box, cols, rows, mode) {
    const out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = box.x + c * box.w / cols, y = box.y + r * box.h / rows;
      const w = box.w / cols, h = box.h / rows;
      if (mode === 'square') out.push(poly([[x + w * .2, y + h * .2], [x + w * .8, y + h * .2], [x + w * .8, y + h * .8], [x + w * .2, y + h * .8]], true));
      if (mode === 'triangle') out.push(poly([[x + w / 2, y + h * .18], [x + w * .85, y + h * .82], [x + w * .15, y + h * .82]], true));
      if (mode === 'diamond') out.push(poly([[x + w / 2, y + h * .15], [x + w * .88, y + h / 2], [x + w / 2, y + h * .85], [x + w * .12, y + h / 2]], true));
      if (mode === 'hex') {
        const p = [];
        for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; p.push([x + w / 2 + Math.cos(a) * w * .4, y + h / 2 + Math.sin(a) * h * .42]); }
        out.push(poly(p, true));
      }
    }
    return out;
  }
  function arrows(box, cols, rows) {
    const out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = box.x + (c + 0.5) * box.w / cols, y = box.y + (r + 0.5) * box.h / rows;
      const s = Math.min(box.w / cols, box.h / rows) * 0.34;
      const a = (r * cols + c) * Math.PI / 4;
      const dx = Math.cos(a), dy = Math.sin(a);
      out.push(poly([[x - dx * s, y - dy * s], [x + dx * s, y + dy * s]]));
      out.push(poly([[x + dx * s - (dx * s * 0.55 - dy * s * 0.45), y + dy * s - (dy * s * 0.55 + dx * s * 0.45)],
        [x + dx * s, y + dy * s],
        [x + dx * s - (dx * s * 0.55 + dy * s * 0.45), y + dy * s - (dy * s * 0.55 - dx * s * 0.45)]]));
    }
    return out;
  }
  function maze(box, cols, rows) {
    const out = [];
    const cw = box.w / cols, ch = box.h / rows;
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
      if (r === 0 || r === rows || rnd() > 0.55) out.push(poly([[box.x + c * cw, box.y + r * ch], [box.x + (c + 1) * cw, box.y + r * ch]]));
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
      if (c === 0 || c === cols || rnd() > 0.55) out.push(poly([[box.x + c * cw, box.y + r * ch], [box.x + c * cw, box.y + (r + 1) * ch]]));
    }
    return out;
  }
  function concentric(box, rings) {
    const out = [];
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    for (let i = 1; i <= rings; i++) {
      const rx = box.w / 2 * (i / rings) * 0.94, ry = box.h / 2 * (i / rings) * 0.94;
      const p = [];
      for (let a = 0; a <= 40; a++) { const t = a / 40 * Math.PI * 2; p.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
      out.push(poly(p, true));
    }
    return out;
  }
  function waves(box, rows) {
    const out = [];
    for (let r = 0; r < rows; r++) {
      const b = { x: box.x, y: box.y + r * box.h / rows, w: box.w, h: box.h / rows };
      out.push(poly(wave(b, 3, b.h * 0.3)));
    }
    return out;
  }
  function slant(box, count) {
    const out = [];
    for (let i = 0; i <= count; i++) {
      const x = box.x + i * box.w / count;
      out.push(poly([[x, box.y + box.h], [x + box.h * 0.35, box.y]]));
    }
    return out;
  }
  function vertical(box, count) {
    const out = [];
    for (let i = 0; i <= count; i++) {
      const x = box.x + i * box.w / count;
      out.push(poly([[x, box.y], [x, box.y + box.h]]));
    }
    return out;
  }
  function stair(box, steps) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      pts.push([box.x + box.w * i / steps, box.y + box.h - box.h * i / steps]);
      pts.push([box.x + box.w * (i + 0.5) / steps, box.y + box.h - box.h * i / steps]);
    }
    return [poly(pts)];
  }
  function cloud(box, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const cx = box.x + (i + 0.5) * box.w / count, cy = box.y + box.h * 0.6;
      const p = [];
      for (let a = 0; a <= 60; a++) {
        const t = a / 60 * Math.PI * 2;
        const r = box.h * 0.3 * (1 + 0.28 * Math.sin(t * 4));
        p.push([cx + Math.cos(t) * r * 1.3, cy + Math.sin(t) * r]);
      }
      out.push(poly(p, true));
    }
    return out;
  }

  Z.data = Z.data || {};
  Z.data.patterns = [
    { id: 'wave', name: '波浪线', desc: '左右连续画弧，练手腕放松', kind: '线', draw: b => [poly(wave(b, 3, b.h * 0.34))] },
    { id: 'waves', name: '多层波浪', desc: '一行行叠加，练节奏稳定', kind: '线', draw: b => waves(b, 4) },
    { id: 'zigzag', name: '锯齿线', desc: '折角要尖，换向不停笔', kind: '线', draw: b => [poly(zigzag(b, 6))] },
    { id: 'hline', name: '横线组', desc: '平行等距，练控笔稳定', kind: '线', draw: b => vertical(b, 6).map(d => d) },
    { id: 'vline', name: '竖线组', desc: '从上到下，保持垂直', kind: '线', draw: b => vertical(b, 6) },
    { id: 'slant', name: '斜线组', desc: '统一倾斜角，练排线', kind: '线', draw: b => slant(b, 6) },
    { id: 'loops', name: '连续圆圈', desc: '像「8」字不断笔绕圈', kind: '圈', draw: b => [poly(loops(b, 4))] },
    { id: 'spiral', name: '螺旋线', desc: '由内向外绕，练转角匀速', kind: '圈', draw: b => [poly(spiral(b, 4))] },
    { id: 'rings', name: '同心圆', desc: '一圈圈描，圆心不能跑', kind: '圈', draw: b => concentric(b, 4) },
    { id: 'cloud', name: '云朵绕线', desc: '花瓣形绕圈，练方向转换', kind: '圈', draw: b => cloud(b, 3) },
    { id: 'square', name: '方格描边', desc: '横平竖直，转角顿笔', kind: '形', draw: b => corners(b, 3, 3, 'square') },
    { id: 'triangle', name: '三角描边', desc: '三条边连成一体', kind: '形', draw: b => corners(b, 3, 3, 'triangle') },
    { id: 'diamond', name: '菱形描边', desc: '斜线对称，练角度感', kind: '形', draw: b => corners(b, 3, 3, 'diamond') },
    { id: 'hex', name: '六边形', desc: '六条边等长', kind: '形', draw: b => corners(b, 3, 3, 'hex') },
    { id: 'stair', name: '阶梯线', desc: '直角转折，横竖交替', kind: '形', draw: b => stair(b, 5) },
    { id: 'arrow', name: '方向箭头', desc: '按箭头方向运笔，练笔序', kind: '综合', draw: b => arrows(b, 4, 3) },
    { id: 'dots', name: '点阵连线', desc: '把点连成图形，练目测距离', kind: '综合', draw: b => gridDots(b, 6, 5).map(p => Z.el('circle', { cx: p[0], cy: p[1], r: 0.45, fill: '#666' })) },
    { id: 'maze', name: '迷宫走线', desc: '沿通道描到出口', kind: '综合', draw: b => maze(b, 8, 6) },
  ];
})(window.ZT);
