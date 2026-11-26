/* 控笔练习：矢量图案描红 */
(function (Z) {
  const base = o => JSON.parse(JSON.stringify(Z.baseSpec(o)));

  Z.registerModule({
    id: 'pencontrol', groups: '基础训练', title: '控笔练习',
    desc: '线条、圆圈、迷宫、图形描边——下笔稳不准，先看控笔。',
    defaults: base({
      text: '',
      grid: { type: 'fang', size: 22, gapX: 1, gapY: 1.5, lineWidth: 0.25 },
      seq: { mode: 'line', model: 1, trace: 3, blank: 4, rowsPerItem: 1 },
      pen: { pattern: 'wave', mix: false, rowsPerPattern: 2 },
      header: { show: true, title: '控笔练习', fieldsSpec: '姓名 日期', height: 12 },
      colors: { line: '#e0e0e0', dash: '#ededed', ink: '#2b2b2b', trace: '#c9c9c9' },
      pinyin: { show: false },
      trace: { opacity: 0.55 },
    }),
    sharedSchema: false,
    schema() {
      return [
        { legend: '选择图案', items: [
          { type: 'chips', label: '', target: 'pen.pattern', items: Z.data.patterns.map(p => ({
            label: p.name + ' · ' + p.kind, text: p.id, replace: true,
          })) },
          { type: 'note', html: '选中图案名称与练习提示会印在页脚，方便孩子知道练什么。' },
          { type: 'buttons', items: [
            { label: '整套图案连排', onClick: (s, e) => { s.pen.mix = true; e(); } },
            { label: '只练当前图案', onClick: (s, e) => { s.pen.mix = false; e(); } },
          ] },
        ] },
        { legend: '格子与重复', items: [
          { type: 'range', key: 'grid.size', label: '图案框大小', min: 10, max: 60, step: 1, unit: 'mm' },
          { type: 'range', key: 'grid.gapX', label: '左右间距', min: 0, max: 10, step: 0.5, unit: 'mm' },
          { type: 'range', key: 'grid.gapY', label: '上下间距', min: 0, max: 14, step: 0.5, unit: 'mm' },
          { type: 'range', key: 'seq.model', label: '范样格数', min: 0, max: 4, step: 1, unit: '格' },
          { type: 'range', key: 'seq.trace', label: '描红格数', min: 0, max: 8, step: 1, unit: '格' },
          // 范样与描红之后的空格子就是留给孩子自己画的，不需要再单独设个数
          { type: 'range', key: 'pen.rowsPerPattern', label: '每图案行数', min: 1, max: 6, step: 1, unit: '行' },
          { type: 'range', key: 'trace.opacity', label: '描红深浅', min: 0.1, max: 1, step: 0.05, fmt: v => Math.round(v * 100) + '%' },
        ] },
        { legend: '纸张', items: [
          { type: 'select', key: 'page.paper', label: '纸张', options: Z.papers.map(p => ({ value: p.value, label: p.label })) },
          { type: 'range', key: 'page.marginAll', label: '页边距', min: 6, max: 26, step: 0.5, unit: 'mm' },
          { type: 'seg', key: 'grid.type', label: '外框', options: [
            { value: 'fang', label: '方框' }, { value: 'none', label: '无框' }, { value: 'tian', label: '田字框' } ] },
        ] },
      ];
    },
    content(spec) {
      const G = Z.engine.geom(spec, 0);
      const perRow = G.perLine;
      const list = spec.pen.mix ? Z.data.patterns : Z.data.patterns.filter(p => p.id === spec.pen.pattern);
      const lines = [];
      list.forEach(p => {
        for (let r = 0; r < (spec.pen.rowsPerPattern || 1); r++) {
          const slots = [];
          for (let i = 0; i < spec.seq.model; i++) slots.push({ pattern: p, mode: 'model' });
          for (let i = 0; i < spec.seq.trace; i++) slots.push({ pattern: p, mode: 'trace' });
          while (slots.length < perRow) slots.push({ text: '', mode: 'blank' });
          lines.push({ slots: slots.slice(0, perRow) });
        }
      });
      if (!spec.footer.note) {
        spec.footer.show = true;
        spec.footer.note = list.length === 1 ? list[0].name + '：' + list[0].desc
          : '控笔要点：握笔放松、速度均匀、线条不抖不断。';
      }
      return { customLines: lines };
    },
  });
})(window.ZT);
