/* 笔画数据 + 毛笔笔画轮廓生成（路径为本项目自绘矢量，不依赖字体） */
(function (Z) {
  const U = Z.util;

  /* Catmull-Rom 重采样，得到平滑中心线 */
  function resample(pts, n) {
    n = n || 6;
    const out = [];
    const P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      for (let j = 0; j < n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t;
        out.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  /**
   * 中心线 + 宽度变化 → 毛笔笔画填充轮廓
   * pts: [[x,y]...] 归一化 0~1；ws: 同长度或更短的关键宽度（占框宽比例）
   */
  Z.brushPath = function (pts, ws, box) {
    const line = resample(pts, 8);
    const key = ws.length === pts.length
      ? resample(pts.map((p, i) => [i, ws[i]]), 8).map(p => p[1])
      : ws;
    const widths = [];
    for (let i = 0; i < line.length; i++) {
      const t = i / (line.length - 1);
      const idx = t * (ws.length - 1);
      const a = Math.floor(idx), b = Math.min(ws.length - 1, a + 1);
      widths.push(ws[a] + (ws[b] - ws[a]) * (idx - a));
    }
    const L = [], R = [];
    for (let i = 0; i < line.length; i++) {
      const p = line[i];
      const q = line[Math.min(line.length - 1, i + 1)];
      const r = line[Math.max(0, i - 1)];
      let dx = q[0] - r[0], dy = q[1] - r[1];
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const w = widths[i] * box.w * 0.5;
      L.push([box.x + p[0] * box.w + nx * w, box.y + p[1] * box.h + ny * w]);
      R.push([box.x + p[0] * box.w - nx * w, box.y + p[1] * box.h - ny * w]);
    }
    const path = L.concat(R.reverse());
    let d = 'M' + U.n(path[0][0]) + ' ' + U.n(path[0][1]);
    for (let i = 1; i < path.length; i++) d += 'L' + U.n(path[i][0]) + ' ' + U.n(path[i][1]);
    return d + 'Z';
  };

  /* 八种基本笔画（硬笔通用，软笔看粗细变化） */
  Z.data = Z.data || {};
  Z.data.strokes = [
    { id: 'heng', name: '横', alias: '永字八法 · 勒', dir: '→',
      pts: [[0.12, 0.55], [0.5, 0.5], [0.86, 0.45]],
      ws: [0.09, 0.05, 0.10],
      tip: '起笔轻顿，向右行笔时略向上斜，末端顿笔收回。横画不宜写平，左低右高约 5°。',
      example: '二三王', hard: true },
    { id: 'shu', name: '竖', alias: '永字八法 · 努', dir: '↓',
      pts: [[0.5, 0.12], [0.5, 0.55], [0.5, 0.9]],
      ws: [0.10, 0.06, 0.09],
      tip: '垂露竖收笔要顿住，笔画垂直居中；作主笔时最忌上粗下细失控。',
      example: '十中干' },
    { id: 'xuanshu', name: '悬针竖', alias: '竖 · 出锋', dir: '↓',
      pts: [[0.5, 0.12], [0.5, 0.6], [0.5, 0.92]],
      ws: [0.10, 0.06, 0.005],
      tip: '行笔到下部逐渐提起出锋，锋尖正对竖画中线，像针尖悬着。',
      example: '中干年' },
    { id: 'pie', name: '撇', alias: '永字八法 · 掠', dir: '↙',
      pts: [[0.72, 0.14], [0.58, 0.45], [0.3, 0.86]],
      ws: [0.10, 0.06, 0.008],
      tip: '上段重、下段轻，边行笔边提，出锋要快而不飘。撇长的字（如「人」）要向左下舒展。',
      example: '人大大' },
    { id: 'na', name: '捺', alias: '永字八法 · 磔', dir: '↘',
      pts: [[0.24, 0.18], [0.5, 0.52], [0.72, 0.74], [0.86, 0.8]],
      ws: [0.015, 0.05, 0.10, 0.01],
      tip: '先轻后重，到捺脚处顿足再向右平推出锋，形成「刀捺」。撇捺成字要左右对称撑开。',
      example: '人天木' },
    { id: 'dian', name: '点', alias: '永字八法 · 侧', dir: '↘',
      pts: [[0.38, 0.32], [0.62, 0.66]],
      ws: [0.03, 0.12],
      tip: '轻落笔迅速顿按，收笔回锋。点要写成「三角眼」，圆点反而无神。',
      example: '主心六' },
    { id: 'ti', name: '提（挑）', alias: '永字八法 · 策', dir: '↗',
      pts: [[0.24, 0.72], [0.5, 0.6], [0.78, 0.44]],
      ws: [0.09, 0.05, 0.008],
      tip: '左下顿笔，向右上快速挑出。做偏旁时（如「冫」「氵」末笔）角度要陡。',
      example: '虫冷挑' },
    { id: 'hengzhe', name: '横折', alias: '永字八法 · 努节', dir: '→↓',
      pts: [[0.18, 0.26], [0.74, 0.24], [0.78, 0.36], [0.72, 0.86]],
      ws: [0.08, 0.06, 0.10, 0.08],
      tip: '横到转角先顿笔、折锋下行，转折处要「方」，不能画圆弧。',
      example: '口日月' },
    { id: 'shuwangou', name: '竖弯钩', alias: '戈 · 趯', dir: '↓→↑',
      pts: [[0.3, 0.16], [0.33, 0.66], [0.55, 0.78], [0.76, 0.72], [0.82, 0.46]],
      ws: [0.09, 0.07, 0.09, 0.06, 0.008],
      tip: '竖段稍向左倾，转弯处圆转不停笔，向上钩出前需顿足。',
      example: '儿己见' },
    { id: 'shugou', name: '竖钩', alias: '趯', dir: '↓←',
      pts: [[0.52, 0.14], [0.52, 0.78], [0.48, 0.84], [0.34, 0.76]],
      ws: [0.09, 0.07, 0.10, 0.02],
      tip: '竖画到底顿笔向左下踢出，钩短而有劲，长度约为竖的十分之一。',
      example: '小事小' },
    { id: 'piezhe', name: '撇折', alias: '', dir: '↙→',
      pts: [[0.68, 0.16], [0.42, 0.56], [0.6, 0.66], [0.78, 0.7]],
      ws: [0.09, 0.04, 0.06, 0.09],
      tip: '撇到转角顿笔改向右上行，注意折点位置决定整个字的重心。',
      example: '云去能' },
    { id: 'hengpie', name: '横撇', alias: '', dir: '→↙',
      pts: [[0.2, 0.3], [0.66, 0.28], [0.56, 0.44], [0.28, 0.78]],
      ws: [0.08, 0.09, 0.05, 0.008],
      tip: '横短撇长，转折后向左下迅速撇出，两点水、三点的姿态靠它撑开。',
      example: '又友冬' },
  ];

  /* 硬笔（铅笔/钢笔）笔画宽度更均匀 */
  Z.data.strokesHard = Z.data.strokes.map(s => Object.assign({}, s, {
    ws: s.ws.map(w => Math.max(0.028, w * 0.55)),
  }));
})(window.ZT);
