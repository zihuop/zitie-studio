/* 英文字帖：字母 / 单词 / 段落 */
(function (Z) {
  const U = Z.util;
  const base = o => JSON.parse(JSON.stringify(Z.baseSpec(o)));

  const enDefaults = extra => base(Object.assign({
    text: '',
    grid: { type: 'four', size: 10, rowH: 11, charW: 5.5, gapX: 1.2, gapY: 2.4, lineWidth: 0.3 },
    font: { id: 'patrick', ratio: 0.7, size: 6.2, italic: false },
    seq: { mode: 'group', model: 1, groupStyle: 'model', groupGap: true, blankRows: 1 },
    header: { show: true, title: 'English Handwriting', fieldsSpec: 'Name Class Date', height: 13 },
    colors: { line: '#cfcfcf', dash: '#e0c3c8', ink: '#1f1f1f', trace: '#b6b6b6' },
    pinyin: { show: false },
  }, extra || {}));

  function sizeSection(spec) {
    return { legend: '四线格尺寸', items: [
      { type: 'range', key: 'grid.rowH', label: '行高（四线）', min: 6, max: 22, step: 0.5, unit: 'mm' },
      { type: 'range', key: 'grid.charW', label: '字母占宽', min: 2.5, max: 12, step: 0.25, unit: 'mm' },
      { type: 'range', key: 'grid.gapX', label: '字母间距', min: 0, max: 5, step: 0.25, unit: 'mm' },
      { type: 'range', key: 'grid.gapY', label: '行间距', min: 0, max: 14, step: 0.5, unit: 'mm' },
      { type: 'range', key: 'font.size', label: '字形大小', min: 3, max: 18, step: 0.5, unit: 'mm' },
      { type: 'seg', key: 'grid.type', label: '格线', options: [
        { value: 'four', label: '四线三格' }, { value: 'three', label: '三线格' }, { value: 'ruled', label: '单横线' } ] },
      { type: 'toggle', key: 'grid.slant', label: '加斜线辅助（斜体）', refresh: true },
      // 没开斜线时，角度改了纸上也没有任何变化
    ].concat(spec.grid.slant ? [
      { type: 'range', key: 'grid.slantAngle', label: '斜线角度', min: 5, max: 30, step: 1, unit: '°' },
    ] : []) };
  }

  /* ---------------- 字母 ---------------- */
  Z.registerModule({
    id: 'alphabet', groups: '拼音与英文', title: '英文字母',
    desc: 'Aa-Zz 逐字母练习，可大小写成对、按笔顺分组，四线格定位。',
    defaults: enDefaults({ text: 'Aa Bb Cc Dd Ee Ff Gg', en: { pairs: true } }),
    sharedSchema: true,
    schema(spec) {
      const text = spec.text || '';
      // 内容里没有单字母时，成对开关自然改不出东西，先把话说明白
      const hasLone = (text.split(/\s+/).filter(Boolean) || []).some(t => t.length === 1 && /[a-z]/i.test(t));
      return [
        { legend: '字母内容', items: [
          { type: 'area', key: 'text', rows: 3, placeholder: '例：Aa Bb Cc 或 a b c', role: 'area' },
          { type: 'chips', label: '快速填入', target: 'text', items: [
            { label: '大小写全部', text: Z.data.enLetters.upper.map((u, i) => u + Z.data.enLetters.lower[i]).join(' '), replace: true, wide: true },
            { label: '仅大写', text: Z.data.enLetters.upper.join(' '), replace: true },
            { label: '仅小写', text: Z.data.enLetters.lower.join(' '), replace: true },
          ].concat(Z.data.enGroups.map(g => ({ label: g.name, text: g.text, replace: true, wide: true }))) },
          { type: 'toggle', key: 'en.pairs', label: '输入只有单字母时自动补成 Aa 形式' },
          hasLone ? null : { type: 'note', text: '当前内容里没有单独的字母，上面这个开关改了也不会有变化；点「仅大写」再开关就能看到 A → Aa。' },
          { type: 'range', key: 'seq.model', label: '每组写几遍', min: 1, max: 6, step: 1, unit: '遍' },
        ].filter(Boolean) },
        sizeSection(spec),
      ];
    },
    content(spec) {
      let text = spec.text || '';
      // 就地展开，不缓存：缓存会让「关掉成对」永远回不去，输入改了也跟着旧值走
      if (spec.en && spec.en.pairs) {
        text = text.split(/\s+/).map(t => {
          if (t.length === 1 && /[a-z]/i.test(t)) return t.toUpperCase() + t.toLowerCase();
          return t;
        }).join(' ');
      }
      return { groups: Z.engine.groups(text, '', 'word') };
    },
  });

  /* ---------------- 单词 ---------------- */
  Z.registerModule({
    id: 'eword', groups: '拼音与英文', title: '英文单词',
    desc: '按词组行排列，词与词之间空一格，练字母占格与词距。',
    defaults: enDefaults({ text: 'apple book cat dog\negg fish girl home' }),
    schema(spec) {
      return [
        { legend: '单词内容', items: [
          { type: 'area', key: 'text', rows: 4, placeholder: '单词之间用空格分开', role: 'area' },
          { type: 'chips', label: '分类词表', target: 'text', items: Z.data.enWords.map(w => ({ label: w.name, text: w.text, replace: true, wide: true })) },
          { type: 'range', key: 'seq.model', label: '每词写几遍', min: 1, max: 5, step: 1, unit: '遍' },
          { type: 'seg', key: 'seq.groupStyle', label: '样式', options: [
            { value: 'model', label: '示范' }, { value: 'trace', label: '描红' }, { value: 'blank', label: '空白' } ] },
          { type: 'toggle', key: 'seq.groupGap', label: '词间空一格' },
        ] },
        sizeSection(spec),
      ];
    },
    content(spec) { return { groups: Z.engine.groups(spec.text, '', 'word') }; },
  });

  /* ---------------- 段落 ---------------- */
  Z.registerModule({
    id: 'eparagraph', groups: '拼音与英文', title: '英文段落',
    desc: '整段书写，自动按词换行不拆词，练流畅度与行气。',
    defaults: enDefaults({
      text: 'I have a small dog. His name is Lucky.\nHe likes to run in the park after school.',
      seq: { mode: 'flow', model: 1, groupStyle: 'model' },
      grid: { type: 'four', size: 10, rowH: 10, charW: 4.2, gapX: 0.9, gapY: 2, lineWidth: 0.3 },
    }),
    schema(spec) {
      return [
        { legend: '段落内容', items: [
          { type: 'area', key: 'text', rows: 7, placeholder: '粘贴课文、作文、句子', role: 'area' },
          { type: 'chips', label: '常用句型', target: 'text', items: Z.data.enSentences.map(s => ({ label: s.name, text: s.text, replace: true, wide: true })) },
          { type: 'seg', key: 'seq.groupStyle', label: '样式', options: [
            { value: 'model', label: '印原文' }, { value: 'trace', label: '淡色描红' }, { value: 'blank', label: '空白练习纸' } ] },
        ] },
        sizeSection(spec),
      ];
    },
    content(spec) {
      spec.seq.mode = 'group';
      spec.seq.model = 1;
      spec.seq.groupGap = true;
      return { groups: Z.engine.groups(spec.text, '', 'word') };
    },
  });
})(window.ZT);
