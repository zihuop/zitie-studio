/* 拼音字帖 + 数字字帖 */
(function (Z) {
  const U = Z.util;
  const base = o => JSON.parse(JSON.stringify(Z.baseSpec(o)));

  function lineGrid(section) {
    return { legend: '四线三格尺寸', items: [
      { type: 'range', key: 'grid.rowH', label: '整行高度', min: 8, max: 26, step: 0.5, unit: 'mm' },
      { type: 'range', key: 'grid.charW', label: '字母占宽', min: 3, max: 12, step: 0.25, unit: 'mm' },
      { type: 'range', key: 'grid.gapX', label: '字母间距', min: 0, max: 4, step: 0.25, unit: 'mm' },
      { type: 'range', key: 'grid.gapY', label: '行间距', min: 0, max: 12, step: 0.5, unit: 'mm' },
      { type: 'range', key: 'font.size', label: '字形大小', min: 4, max: 20, step: 0.5, unit: 'mm' },
      { type: 'note', text: '四线三格：上格写升高部分（b/d/h），中格写字母主体，下格写下降部分（g/p/q）。拼音帖按四线三格定位，格型不给改。' },
    ] };
  }

  /* ---------------- 拼音 ---------------- */
  Z.registerModule({
    id: 'pinyin', groups: '拼音与英文', title: '拼音字帖',
    desc: '声母、韵母、整体认读与带调音节，四线三格逐格定位。',
    defaults: base({
      text: 'b p m f d t n l\ng k h j q x zh ch sh r',
      grid: { type: 'four', size: 12, rowH: 12, charW: 6, gapX: 1.4, gapY: 3, lineWidth: 0.3 },
      font: { id: 'sys-en', ratio: 0.7, size: 7 },
      seq: { mode: 'group', model: 1, groupStyle: 'model', groupGap: true, blankRows: 1 },
      header: { show: true, title: '汉语拼音练习', fieldsSpec: '姓名 日期', height: 13 },
      colors: { line: '#cfcfcf', dash: '#e0c3c8', ink: '#1f1f1f', trace: '#b9b9b9' },
      pinyin: { show: false },
    }),
    schema(spec) {
      return [
        { legend: '练习内容', items: [
          { type: 'area', key: 'text', rows: 4, placeholder: '音节之间用空格分开，一行一组', role: 'area' },
          { type: 'chips', label: '快速填入', target: 'text', joiner: ' ', items: Z.data.pinyinTemplates.map(t => ({ label: t.label, text: t.text, replace: true, wide: true })) },
          { type: 'buttons', items: [
            { label: '清空', onClick: (s, e) => { s.text = ''; e(); } },
            { label: '按空格换行', onClick: (s, e) => { s.text = (s.text || '').replace(/\s+/g, '\n'); e(); } },
          ] },
        ] },
        { legend: '临摹方式', items: [
          { type: 'seg', key: 'seq.groupStyle', label: '格内样式', options: [
            { value: 'model', label: '黑色示范' }, { value: 'trace', label: '淡色描红' }, { value: 'blank', label: '空白自写' } ] },
          { type: 'range', key: 'seq.model', label: '每组写几遍', min: 1, max: 6, step: 1, unit: '遍' },
        ] },
        lineGrid(),
      ];
    },
    hideKeys: ['grid.type'],   // 格型固定四线三格，共享分区的格型下拉就没必要摆出来
    content(spec) {
      spec.grid.type = 'four';
      return { groups: Z.engine.groups(spec.text, '', 'word') };
    },
  });

  /* ---------------- 数字 ---------------- */
  Z.registerModule({
    id: 'number', groups: '拼音与英文', title: '数字字帖',
    desc: '0-9 规范书写，支持日字格、田字格与斜线格三种占位方式。',
    defaults: base({
      text: '0 1 2 3 4 5 6 7 8 9\n1234567890',
      grid: { type: 'tian', size: 12, gapX: 2, gapY: 2, ratio: 0.8, lineWidth: 0.3, rowH: 12, charW: 7 },
      font: { id: 'patrick', ratio: 0.8, size: 9 },
      seq: { mode: 'line', model: 1, trace: 4, blank: 5, rowsPerItem: 1 },
      header: { show: true, title: '数字书写练习', fieldsSpec: '姓名 日期', height: 13 },
      pinyin: { show: false },
    }),
    schema(spec) {
      return [
        { legend: '练习内容', items: [
          { type: 'area', key: 'text', rows: 3, placeholder: '一行一组数字', role: 'area' },
          { type: 'chips', label: '模板', target: 'text', items: [
            { label: '0-9 单个', text: '0 1 2 3 4 5 6 7 8 9', replace: true },
            { label: '0-9 连写', text: '0123456789\n0123456789', replace: true },
            { label: '大写数字', text: '零 一 二 三 四 五 六 七 八 九 十 百 千 万 亿', replace: true },
            { label: '算式', text: '25 + 37 =\n6 × 8 =\n144 ÷ 12 =', replace: true },
          ] },
        ] },
        { legend: '占格方式', items: [
          { type: 'seg', key: 'grid.type', label: '格子', options: [
            { value: 'tian', label: '田字格' }, { value: 'fang', label: '方格' },
            { value: 'shi', label: '十字格' }, { value: 'four', label: '四线格' }, { value: 'ruled', label: '横线' } ] },
          { type: 'toggle', key: 'grid.slant', label: '加书写斜线（数字略右倾）', refresh: true },
          // 没开斜线时，角度改了纸上也没有任何变化
        ].concat(spec.grid.slant ? [
          { type: 'range', key: 'grid.slantAngle', label: '斜线角度', min: 5, max: 30, step: 1, unit: '°' },
        ] : []) },
      ];
    },
    content(spec) {
      if (spec.grid.type === 'four' || spec.grid.type === 'ruled') {
        return { groups: Z.engine.groups(spec.text, '', 'char') };
      }
      return { groups: Z.engine.groups(spec.text, '', 'char') };
    },
  });
})(window.ZT);
