/* 语文字帖：汉字 / 词组 / 段落 / 笔画 */
(function (Z) {
  const U = Z.util;
  let autoTip = '';   // 笔画字帖自动写进页脚的那句要领

  function base(o) {
    return Object.assign({
      text: '', pinyin: '',
      page: { paper: 'A4', marginAll: 14 },
      grid: { type: 'mi', size: 14, gapX: 0, gapY: 1.4, ratio: 0.78, lineWidth: 0.3 },
      flow: { dir: 'h' },
      font: { id: 'wenkai', ratio: 0.78 },
      seq: { mode: 'line', model: 1, trace: 2, blank: 3, rowsPerItem: 1, traceStyle: 'trace' },
      pinyin: { show: true, scope: 'model', height: 5.5, color: '#b06a5a', text: '' },
      trace: { opacity: 0.4 },
      colors: { line: '#d9d9d9', dash: '#f2c9c9', ink: '#1f1f1f', trace: '#e2938c' },
      frame: { type: 'none', color: '#8a2b20', width: 0.5 },
      paperBg: '#ffffff',
      header: { show: true, title: '', fieldsSpec: '姓名 班级 日期', height: 13 },
      footer: { show: true, page: true, note: '', height: 8 },
      watermark: { text: '', opacity: 0.06 },
    }, o || {});
  }

  function charChips() {
    return {
      type: 'chips', label: '快速填入字表', target: 'text', joiner: '',
      items: Z.data.charlib.concat(Z.data.structure).map(c => ({ label: c.name, text: c.chars, replace: true, wide: true })),
    };
  }

  function pinyinSection(spec) {
    const p = spec.pinyin || {};
    if (!p.show) return { legend: '拼音标注', items: [
      { type: 'toggle', key: 'pinyin.show', label: '在格子上方标拼音', refresh: true },
      { type: 'note', text: '打开后才会出现拼音行，并显示拼音内容、标注范围等选项。' },
    ] };
    const filled = String(p.text || '').trim();
    // 没有音节可画时，拼音颜色改的是一行不存在的字
    const pyHeight = { type: 'range', key: 'pinyin.height', label: '拼音行高', min: 3, max: 9, step: 0.5, unit: 'mm' };
    const pyColor = { type: 'color', key: 'pinyin.color', label: '颜色' };
    return { legend: '拼音标注', items: [
      { type: 'toggle', key: 'pinyin.show', label: '在格子上方标拼音', refresh: true },
      { type: 'area', key: 'pinyin.text', label: '拼音内容（用空格隔开，与字一一对应）', rows: 2,
        placeholder: '例：yī èr sān sì wǔ', refresh: true },
      filled
        ? { type: 'seg', key: 'pinyin.scope', label: '标注范围', options: [
            { value: 'model', label: '只标范字' }, { value: 'model-trace', label: '范字+描红' }, { value: 'all', label: '所有格' } ] }
        : { type: 'note', html: '先在上面的框里填拼音（如 <b>yī èr sān sì wǔ</b>），'
            + '<span class="warn">拼音内容为空时，标注范围怎么改页面都不会变。</span>' },
      filled ? { type: 'pair', items: [pyHeight, pyColor] } : pyHeight,
      { type: 'note', text: '离线版不带汉字→拼音词典，拼音需自己填；'
          + (filled ? '已填 ' + filled.split(/[\s,，、]+/).filter(Boolean).length + ' 个音节。' : '留空则整页不显示拼音。') },
    ] };
  }

  /* ---------------- 汉字 ---------------- */
  Z.registerModule({
    id: 'hanzi', groups: '硬笔启蒙', title: '汉字字帖',
    desc: '逐字练写：范字 → 描红 → 空白，一行一个字，打牢笔顺与结构基本功。',
    defaults: base({ text: '一二三四五\n上下大小人口', header: { show: true, title: '汉字笔顺练习', fieldsSpec: '姓名 班级 日期', height: 13 } }),
    schema(spec) {
      return [
        { legend: '练习内容', items: [
          { type: 'area', key: 'text', rows: 4, placeholder: '一行一个字；也可以一次输入多个字', role: 'area' },
          charChips(),
          { type: 'buttons', items: [
            { label: '清空', onClick: (s, emit) => { s.text = ''; emit(); } },
            { label: '每个字换行', onClick: (s, emit) => { s.text = U.chars(s.text).filter(c => !U.isSpace(c)).join('\n'); emit(); } },
          ] },
        ] },
        { legend: '练习结构', items: [
          { type: 'seg', key: 'seq.mode', label: '排列', refresh: true, options: [
            { value: 'line', label: '一行一字（推荐）' }, { value: 'flow', label: '连续排列' } ] },
          // 连续排列是一路写到底，压根没有「行尾循环」可以停
          spec.seq.mode === 'line' ? { type: 'toggle', key: 'seq.stopAfterCycle', label: '行尾不重复（只写一遍）' } : null,
        ].filter(Boolean) },
        pinyinSection(spec),
      ];
    },
    content(spec) {
      return { groups: Z.engine.groups(spec.text, (spec.pinyin && spec.pinyin.text) || '', 'char') };
    },
  });

  /* ---------------- 词组 ---------------- */
  Z.registerModule({
    id: 'cizu', groups: '硬笔启蒙', title: '词组字帖',
    desc: '以词为单位成行排列，整词不会被拆到下一行，边练字边记词。',
    defaults: base({
      text: '朋友 同学 认真 观察\n春天 阳光 花朵 快乐',
      grid: { type: 'tian', size: 13, gapX: 0, gapY: 1.6, ratio: 0.78, lineWidth: 0.3 },
      seq: { mode: 'group', model: 2, groupStyle: 'model', groupGap: true },
      header: { show: true, title: '词语抄写', fieldsSpec: '姓名 班级 日期', height: 13 },
      pinyin: { show: false },
    }),
    schema() {
      return [
        { legend: '词语内容', items: [
          { type: 'area', key: 'text', rows: 4, placeholder: '词与词之间用空格分开，一行一个词语组', role: 'area' },
          { type: 'chips', label: '常用词表', target: 'text', joiner: ' ', items: Z.data.words.map(w => ({ label: w.name, text: w.text, replace: true, wide: true })) },
          { type: 'range', key: 'seq.model', label: '每词写几遍', min: 1, max: 5, step: 1, unit: '遍' },
          { type: 'seg', key: 'seq.groupStyle', label: '样式', options: [
            { value: 'model', label: '范字（黑）' }, { value: 'trace', label: '描红' }, { value: 'hollow', label: '双钩' }, { value: 'blank', label: '空白格' } ] },
          { type: 'toggle', key: 'seq.groupGap', label: '词与词之间空一格' },
          { type: 'note', text: '词组帖一般把格型设为方格或田字格，字距略大更易读。' },
        ] },
      ];
    },
    content(spec) { return { groups: Z.engine.groups(spec.text, '', 'word') }; },
  });

  /* ---------------- 段落 ---------------- */
  Z.registerModule({
    id: 'duanluo', groups: '硬笔启蒙', title: '段落字帖',
    desc: '粘贴任意课文或作文片段，生成稿纸式方格；可只留格子当作文纸。',
    defaults: base({
      text: '春天来了，桃花红了，柳树绿了。\n小燕子从南方飞回来，在屋檐下忙着做巢。',
      grid: { type: 'fang', size: 9.5, gapX: 0, gapY: 1 },
      seq: { mode: 'flow', model: 0, trace: 0, blank: 0, indent: 2, groupStyle: 'trace' },
      header: { show: true, title: '段落书写', fieldsSpec: '姓名 日期', height: 12 },
      trace: { opacity: 0.28 },
      pinyin: { show: false },
    }),
    schema() {
      return [
        { legend: '文本', items: [
          { type: 'area', key: 'text', rows: 7, placeholder: '直接粘贴课文书段、作文、古诗词', role: 'area' },
          { type: 'chips', label: '古诗文范例', target: 'text', items: Z.data.poems.map(p => ({ label: p.name, text: p.text.replace(/[，。、；：？！\n]/g, ''), replace: true, wide: true })) },
        ] },
        { legend: '呈现方式', items: [
          { type: 'seg', key: 'seq.groupStyle', label: '格内内容', options: [
            { value: 'model', label: '印范字' }, { value: 'trace', label: '淡色原文' }, { value: 'blank', label: '纯稿纸（不印字）' } ] },
          { type: 'range', key: 'seq.indent', label: '段首缩进', min: 0, max: 4, step: 1, unit: '格' },
          { type: 'note', text: '选「纯稿纸」即得一张空白作文格纸，可自定义每页行列数。' },
        ] },
      ];
    },
    content(spec) {
      spec.seq.mode = 'flow';
      return { groups: Z.engine.groups(spec.text, '', 'char') };
    },
  });

  /* ---------------- 笔画 ---------------- */
  Z.registerModule({
    id: 'bihua', groups: '硬笔启蒙', title: '笔画字帖',
    desc: '横竖撇捺点提折钩逐笔练习：每行一个笔画，带运笔要领和例字。',
    defaults: base({
      text: '',
      grid: { type: 'mi', size: 15, gapX: 0, gapY: 2 },
      header: { show: true, title: '基本笔画练习', fieldsSpec: '姓名 日期', height: 13 },
      bihua: { brush: true, count: 3, example: 2, tips: true },
      pinyin: { show: false },
    }),
    sharedSchema: true, seqSchema: false,   // 每行由 bihua.* 自己排，不走范字/描红/空格循环
    hideKeys: s => s.bihua.tips ? ['footer.note'] : [],   // 要领句由模块代写，页脚说明改不出东西
    schema(spec) {
      return [
        { legend: '笔画形态', items: [
          { type: 'seg', key: 'bihua.brush', label: '笔画', options: [{ value: true, label: '毛笔粗细变化' }, { value: false, label: '硬笔均匀' }] },
          { type: 'range', key: 'bihua.count', label: '每笔临摹格数', min: 1, max: 12, step: 1, unit: '格' },
          { type: 'range', key: 'bihua.example', label: '行尾例字个数', min: 0, max: 4, step: 1, unit: '个' },
          { type: 'toggle', key: 'bihua.tips', label: '页脚印运笔要领（顺带打开页脚）', also: { 'footer.show': true }, refresh: true },
        ].concat(spec.bihua.tips && !spec.footer.show ? [
          { type: 'note', html: '<span class="warn">页脚被关掉了，运笔要领不会印出来。</span>' },
        ] : [
          { type: 'note', text: '笔画轮廓由矢量路径实时绘制，与字体无关，任何设备打印效果一致。' },
        ]) },
      ];
    },
    content(spec) {
      const G = Z.engine.geom(spec, 0);
      const perRow = G.perLine;
      const list = Z.data.strokes.map(s => spec.bihua.brush !== false ? s : Object.assign({}, s, {
        ws: s.ws.map(w => Math.max(0.026, w * 0.5)),
      }));
      const lines = list.map(s => {
        const slots = [{ stroke: s, mode: 'model', label: s.name }];
        for (let i = 0; i < spec.bihua.count; i++) slots.push({ stroke: s, mode: 'trace' });
        U.chars(s.example || '').slice(0, spec.bihua.example).forEach(ch => slots.push({ text: ch, mode: 'model' }));
        while (slots.length < perRow) slots.push({ text: '', mode: 'blank' });
        return { slots: slots.slice(0, perRow) };
      });
      // 只回收自己写进去的那句要领，别把用户自己填的页脚说明清掉
      if (spec.bihua.tips) spec.footer.note = autoTip = list.slice(0, 3).map(s => s.name + '：' + s.tip).join('　');
      else if (spec.footer.note === autoTip) spec.footer.note = autoTip = '';
      return { customLines: lines };
    },
  });

  Z.baseSpec = base;
})(window.ZT);

