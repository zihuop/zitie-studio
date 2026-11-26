/* 软笔书法：碑帖临摹 / 软笔笔画 / 集字创作 */
(function (Z) {
  const U = Z.util;
  let autoRub = '';   // 「印范本书家与要点」自动写进页脚的那句
  let autoStrokeTip = '';   // 软笔笔画自动写进页脚的那句运笔要领
  const PAIR_TIP = '　上行楷书、下行草书对照';
  const base = o => JSON.parse(JSON.stringify(Z.baseSpec(o)));

  function rubOf(id) { return Z.data.rubbings.find(r => r.id === id) || Z.data.rubbings[0]; }

  /* ---------------- 碑帖临摹 ---------------- */
  Z.registerModule({
    id: 'brush', groups: '软笔书法', title: '碑帖临摹',
    desc: '选一件碑帖，配上毛笔字体与米字格，范字 / 描红 / 双钩 / 竖排，一页纸就能开练。',
    defaults: base({
      text: '',
      brush: { rub: 'jiuchenggong', script: '全部', source: 'chars', followFont: true, followGrid: true, info: true, pair: false },
      grid: { type: 'hui', size: 22, gapX: 0, gapY: 1.6, ratio: 0.82, lineWidth: 0.3 },
      font: { id: 'mashan', ratio: 0.82 },
      seq: { mode: 'line', model: 1, trace: 2, blank: 3, rowsPerItem: 1, traceStyle: 'trace' },
      colors: { line: '#d9d9d9', dash: '#e3c8c8', ink: '#22222a', trace: '#c9a9a2' },
      header: { show: true, title: '软笔临帖', fieldsSpec: '姓名 日期', height: 14 },
      footer: { show: true, page: true, note: '', height: 8 },
      paperBg: '#ffffff',
      trace: { opacity: 0.36 },
      pinyin: { show: false },
    }),
    schema(spec) {
      const script = spec.brush.script || '全部';
      const list = Z.data.rubbings.filter(r => script === '全部' || r.script === script);
      const cur = spec.brush.rub;
      if (list.length && !list.find(r => r.id === cur)) spec.brush.rub = list[0].id;
      const rub = rubOf(spec.brush.rub);
      return [
        { legend: '取法范本', items: [
          { type: 'seg', key: 'brush.script', label: '书体', refresh: true, options: Z.data.scripts.map(s => ({ value: s, label: s })) },
          { type: 'select', key: 'brush.rub', label: '碑帖', options: list.map(r => ({ value: r.id, label: r.name + '（' + r.master + '）' })) },
          { type: 'note', html: '<b>' + U.esc(rub.name) + '</b>　' + U.esc(rub.script) + ' · ' + U.esc(rub.master) + ' · ' + U.esc(rub.era) +
              '<br>' + U.esc(rub.style) +
              (rub.points && rub.points.length ? '<br>要点：' + rub.points.map(U.esc).join('；') : '') },
          { type: 'toggle', key: 'brush.followFont', label: '按范本自动切字体', refresh: true },
          { type: 'toggle', key: 'brush.followGrid', label: '按范本自动切格型', refresh: true },
          { type: 'toggle', key: 'brush.info', label: '把范本书家与要点印在页脚（顺带打开页脚）', also: { 'footer.show': true }, refresh: true },
          { type: 'note', text: '两个「自动」关掉后本页保持当前字体与格型，只是不再跟着范本切换，你可以自己挑。' },
        ] },
        { legend: '临摹内容', items: [
          { type: 'seg', key: 'brush.source', label: '内容来源', refresh: true, options: [
            { value: 'chars', label: '代表字' },
            // 有些碑帖只收了代表字，选「原文节选」等于没选
            rub.text ? { value: 'text', label: '原文节选' } : null,
            { value: 'custom', label: '我自己写' } ].filter(Boolean) },
          spec.brush.source === 'custom' ? { type: 'area', key: 'text', rows: 3, placeholder: '输入要临的字', role: 'area' }
            : { type: 'note', text: '本帖内容：' + (spec.brush.source === 'text' ? (rub.text || rub.chars).slice(0, 60) + '…' : rub.chars) },
          { type: 'chips', label: '也可换成这些内容', target: 'text', refresh: true, items: Z.data.poems.map(p => ({
              label: p.name, text: p.text.replace(/[，。、；：？！\n]/g, ''), replace: true, wide: true,
              setup: s => { s.brush.source = 'custom'; } })) },
          { type: 'buttons', label: '', items: [
            { label: '填入本帖代表字', onClick: (s, e, r) => { s.brush.source = 'custom'; s.text = rubOf(s.brush.rub).chars; r(); } },
            { label: '填入本帖原文', onClick: (s, e, r) => { s.brush.source = 'custom'; s.text = rubOf(s.brush.rub).text || rubOf(s.brush.rub).chars; r(); } },
          ] },
        ] },
        { legend: '临摹方式', items: [
          spec.seq.trace > 0 ? { type: 'seg', key: 'seq.traceStyle', label: '临摹样式', refresh: true, options: [
            { value: 'trace', label: '淡墨描红' }, { value: 'hollow', label: '双钩填墨' } ] } : null,
          { type: 'pair', items: [
            { type: 'range', key: 'seq.model', label: '范字', min: 0, max: 3, step: 1, unit: '格' },
            { type: 'range', key: 'seq.trace', label: '临摹', min: 0, max: 8, step: 1, unit: '格', refresh: true },
            { type: 'range', key: 'seq.blank', label: '空格', min: 0, max: 8, step: 1, unit: '格' },
          ] },
          spec.seq.trace > 0 && spec.seq.traceStyle !== 'hollow'
            ? { type: 'range', key: 'trace.opacity', label: '描红深浅', min: 0.08, max: 1, step: 0.02, fmt: v => Math.round(v * 100) + '%' } : null,
          { type: 'toggle', key: 'brush.pair', label: '真草对照（上楷下草，学草书认字用）' },
        ].filter(Boolean) },
        { legend: '软笔版式', items: [
          { type: 'range', key: 'grid.size', label: '格子大小', min: 12, max: 60, step: 1, unit: 'mm' },
          spec.brush.followGrid
            ? { type: 'note', html: '格型跟着范本走：本帖用<b>' + (Z.grids[spec.grid.type] || Z.grids.tian).label + '</b>。想自己定就关掉「按范本自动切格型」。' }
            : { type: 'select', key: 'grid.type', label: '格型', options: Z.gridOptions },
          { type: 'seg', key: 'flow.dir', label: '排列', options: [{ value: 'h', label: '横排' }, { value: 'v', label: '竖排（右起）' }] },
          { type: 'seg', key: 'frame.type', label: '界栏', refresh: true, options: [
            { value: 'none', label: '无' }, { value: 'guide', label: '竖排界栏' }, { value: 'single', label: '外框' }, { value: 'double', label: '双边' } ] },
          spec.frame.type === 'none' ? { type: 'note', text: '选「无」时不画任何边框与界栏，下面的颜色也就没有可变色的东西。' }
            : { type: 'color', key: 'frame.color', label: '界栏颜色（朱丝栏=红）' },
          { type: 'select', key: 'paperBg', label: '纸色', options: [
            { value: '#ffffff', label: '白' }, { value: '#fbf7ec', label: '米白' }, { value: '#f5eddc', label: '宣纸' }, { value: '#f7ead8', label: '仿古洒金' } ] },
          { type: 'note', text: '竖排时把格型设为「无格」+ 竖排界栏，就是传统的朱丝栏写经样式。' },
        ] },
      ];
    },
    // 跟着范本走时，字体与格型由 content() 每轮回写，面板再摆下拉就是会白动的开关
    hideKeys: s => (s.brush.followFont ? ['font.id'] : []).concat(s.brush.info ? ['footer.note'] : [])
      .concat(s.brush.followGrid ? ['grid.type'] : []),
    content(spec) {
      const rub = rubOf(spec.brush.rub);
      if (spec.brush.followFont) { spec.font.id = rub.font; spec.font.family = Z.fonts.cssFamily(rub.font); }
      if (spec.brush.followGrid) spec.grid.type = rub.grid;
      // 只回收自己写进去的那句，别把用户自己填的页脚说明清掉
      if (spec.brush.info) spec.footer.note = autoRub = '《' + rub.name + '》' + rub.script + ' · ' + rub.master + ' · ' + rub.era +
        (rub.points ? '　' + rub.points[0] : '');
      else if (spec.footer.note === autoRub) spec.footer.note = autoRub = '';
      let text = spec.brush.source === 'custom' ? spec.text
        : spec.brush.source === 'text' ? (rub.text || rub.chars) : rub.chars;
      text = (text || '').replace(/[，。、；：？！“”‘’（）\n]/g, '');
      // 对照说明归模块管：先摘掉自己那句再加回去，避免每轮排版都往上叠一句
      spec.footer.note = (spec.footer.note || '').replace(PAIR_TIP, '');
      if (spec.brush.pair) {
        const G = Z.engine.geom(spec, 0);
        const kai = Z.fonts.cssFamily('wenkai'), cao = Z.fonts.cssFamily('liujian');
        const lines = [];
        U.chars(text).forEach(ch => {
          [[kai, ''], [cao, '']].forEach(pair => {
            const slots = [];
            for (let i = 0; i < spec.seq.model; i++) slots.push({ text: ch, mode: 'model', family: pair[0] });
            for (let i = 0; i < spec.seq.trace; i++) slots.push({ text: ch, mode: spec.seq.traceStyle, family: pair[0] });
            for (let i = 0; i < spec.seq.blank; i++) slots.push({ text: ch, mode: 'blank', family: pair[0] });
            while (slots.length < G.perLine) slots.push({ text: '', mode: 'blank' });
            lines.push({ slots: slots.slice(0, G.perLine) });
          });
        });
        spec.footer.note += PAIR_TIP;
        return { customLines: lines };
      }
      // 不把范本内容回写进 spec.text：写了「我自己写」却拿不到空输入框，切换内容来源也就看不出差别
      return { groups: Z.engine.groups(text, '', 'char') };
    },
  });

  /* ---------------- 软笔笔画（永字八法） ---------------- */
  Z.registerModule({
    id: 'brushstroke', seqSchema: false, groups: '软笔书法', title: '软笔笔画',
    desc: '永字八法：侧勒努趯掠啄磬戈，逐笔看粗细变化与出锋位置。',
    defaults: base({
      text: '',
      grid: { type: 'mi', size: 26, gapX: 0, gapY: 2, lineWidth: 0.3 },
      font: { id: 'mashan', ratio: 0.82 },
      seq: { mode: 'line', model: 1, trace: 2, blank: 3 },
      bihua: { brush: true, count: 3, example: 2, tips: true },
      header: { show: true, title: '毛笔基本笔画', fieldsSpec: '姓名 日期', height: 14 },
      colors: { line: '#dcdcdc', dash: '#e6d0d0', ink: '#22222a', trace: '#c9a9a2' },
      trace: { opacity: 0.35 },
      pinyin: { show: false },
    }),
    schema(spec) {
      return [
        { legend: '笔画', items: [
          { type: 'range', key: 'bihua.count', label: '每笔临摹格数', min: 1, max: 8, step: 1, unit: '格' },
          { type: 'range', key: 'bihua.example', label: '行尾例字', min: 0, max: 4, step: 1, unit: '个' },
          { type: 'toggle', key: 'bihua.tips', label: '页脚印运笔要领（顺带打开页脚）', also: { 'footer.show': true }, refresh: true },
          { type: 'note', text: '笔画形状是本项目自绘的矢量轮廓：起笔重、行笔轻、收笔顿，用宽度变化模拟毛笔。' },
        ] },
      ];
    },
    hideKeys: s => s.bihua.tips ? ['footer.note'] : [],   // 要领由模块自己写，页脚说明改不出东西
    content(spec) {
      const G = Z.engine.geom(spec, 0);
      const lines = Z.data.strokes.map(s => {
        const slots = [{ stroke: s, mode: 'model', label: s.alias || s.name }];
        for (let i = 0; i < spec.bihua.count; i++) slots.push({ stroke: s, mode: 'trace' });
        U.chars(s.example || '').slice(0, spec.bihua.example).forEach(ch => slots.push({ text: ch, mode: 'model' }));
        while (slots.length < G.perLine) slots.push({ text: '', mode: 'blank' });
        return { slots: slots.slice(0, G.perLine) };
      });
      // 只回收自己写进去的那句要领，别把用户自己填的页脚说明清掉
      if (spec.bihua.tips) spec.footer.note = autoStrokeTip = '中锋行笔、起收有顿挫；横画左低右高，竖画垂直居中，撇捺舒展对称。';
      else if (spec.footer.note === autoStrokeTip) spec.footer.note = autoStrokeTip = '';
      return { customLines: lines };
    },
  });

  /* ---------------- 集字创作 ---------------- */
  Z.registerModule({
    id: 'creation', seqSchema: false, groups: '软笔书法', title: '集字创作',
    desc: '把一句诗、一副对联写成条幅/横幅/斗方，带落款与印章位置，直接装裱级排版。',
    defaults: base({
      text: '宁静致远',
      creation: { form: 'scroll', tail: '童××习字', seal: '勤学', tailScale: 0.62, frameInk: '#22222a' },
      grid: { type: 'none', size: 40, gapX: 0, gapY: 0, ratio: 0.86, lineWidth: 0.3, fillPage: false },
      font: { id: 'mashan', ratio: 0.86 },
      seq: { mode: 'line', model: 1, trace: 0, blank: 0 },
      flow: { dir: 'v' },
      frame: { type: 'single', color: '#2f2f2f', width: 0.6 },
      header: { show: false, title: '', fieldsSpec: '', height: 0 },
      footer: { show: false, page: false, note: '' },
      page: { paper: 'banner', marginAll: 16 },
      colors: { line: '#cccccc', dash: '#dddddd', ink: '#1c1c22', trace: '#cccccc' },
      paperBg: '#ffffff',
      pinyin: { show: false },
    }),
    schema(spec) {
      return [
        { legend: '作品内容', items: [
          { type: 'area', key: 'text', rows: 3, placeholder: '正文，一行一句（竖排时每句换列）', role: 'area' },
          { type: 'chips', label: '常用内容', target: 'text', items: Z.data.creation.map(c => ({ label: c.name, text: c.text, replace: true, wide: true }))
              .concat(Z.data.poems.slice(0, 6).map(p => ({ label: p.name, text: p.text, replace: true, wide: true }))) },
          { type: 'text', key: 'creation.tail', label: '落款（小字）' },
          { type: 'text', key: 'creation.seal', label: '印章文字（1-4 字，留空不印）' },
          { type: 'range', key: 'creation.tailScale', label: '落款大小', min: 0.3, max: 0.9, step: 0.02, fmt: v => Math.round(v * 100) + '%' },
        ] },
        { legend: '形制', items: [
          { type: 'seg', key: 'creation.form', label: '样式', refresh: true, options: [
            { value: 'scroll', label: '条幅（竖排）' }, { value: 'banner', label: '横幅（横排）' },
            { value: 'square', label: '斗方' }, { value: 'duilian', label: '对联（两列）' } ] },
          { type: 'select', key: 'page.paper', label: '纸张', options: Z.papers.map(p => ({ value: p.value, label: p.label })) },
          { type: 'range', key: 'grid.size', label: '字格大小', min: 18, max: 70, step: 1, unit: 'mm' },
          { type: 'range', key: 'page.marginAll', label: '留白', min: 8, max: 40, step: 1, unit: 'mm' },
          { type: 'select', key: 'font.id', label: '字体', options: Z.fonts.all().filter(f => f.usage !== 'hard').map(f => ({ value: f.id, label: f.name })) },
          { type: 'seg', key: 'grid.type', label: '底格', options: [
            { value: 'none', label: '无格（成品）' }, { value: 'mi', label: '米字格（起稿）' }, { value: 'fang', label: '方格' } ] },
          { type: 'seg', key: 'frame.type', label: '边框', refresh: true, options: [
            { value: 'none', label: '无' }, { value: 'single', label: '单线' }, { value: 'double', label: '双线' }, { value: 'guide', label: '界栏' } ] },
          spec.frame.type === 'none' ? { type: 'note', text: '选「无」时不画边框，颜色没有可变色的东西。' }
            : { type: 'color', key: 'frame.color', label: '边框/界栏颜色' },
          { type: 'select', key: 'paperBg', label: '纸色', options: [
            { value: '#ffffff', label: '白宣' }, { value: '#fbf7ec', label: '米白' }, { value: '#f5eddc', label: '宣纸黄' }, { value: '#f7e2e0', label: '万年红（春联）' } ] },
          { type: 'note', text: '条幅/对联为竖排右起；打印时选「实际大小」，不要选「适应页面」。' },
        ] },
      ];
    },
    content(spec) {
      const G = Z.engine.geom(spec, 0);
      const c = spec.creation;
      if (c.form !== c._form) { c._form = c.form; Z.applyForm(spec); }
      const tail = (c.tail || '').replace(/\s/g, '');
      const vertical = spec.flow.dir !== 'h';
      const per = vertical ? G.perCol : G.perLine;   // 竖排=每列几字，横排=每行几字
      const lines = [];
      const pushCol = (chars, opt) => {
        const slots = chars.map(ch => Object.assign({ text: ch, mode: 'model' }, opt || {}));
        while (slots.length < per) slots.push({ text: '', mode: 'blank' });
        lines.push({ slots: slots.slice(0, per) });
      };
      // 正文：输入里的一行 = 一列（竖排）/ 一行（横排）；装不下自动另起
      String(spec.text || '').split(/\r?\n/).map(t => U.chars(t.replace(/\s/g, ''))).filter(a => a.length)
        .forEach(chars => {
          if (chars.length <= per) pushCol(chars);
          else for (let i = 0; i < chars.length; i += per) pushCol(chars.slice(i, i + per));
        });
      // 落款：优先接在最后一列（行）的空位后，装不下再另起一列
      const tailSlots = U.chars(tail).map(ch => ({ text: ch, mode: 'model', size: (vertical ? G.cellW : G.cellH) * c.tailScale }));
      if (tailSlots.length) {
        if (c.seal) tailSlots.push({ text: '', mode: 'model', seal: c.seal });
        const last = lines[lines.length - 1];
        const room = last ? last.slots.filter(s => s.mode === 'blank').length : 0;
        if (last && tailSlots.length <= room) {
          const filled = last.slots.filter(s => s.mode !== 'blank').concat(tailSlots);
          while (filled.length < per) filled.push({ text: '', mode: 'blank' });
          last.slots = filled;
        } else {
          for (let i = 0; i < tailSlots.length; i += per) {
            const chunk = tailSlots.slice(i, i + per);
            while (chunk.length < per) chunk.push({ text: '', mode: 'blank' });
            lines.push({ slots: chunk });
          }
        }
      }
      return { customLines: lines };
    },
  });

  // 形制切换时同步纸张与方向
  Z.applyForm = function (spec) {
    const f = spec.creation && spec.creation.form;
    if (!f) return;
    if (f === 'scroll') { spec.flow.dir = 'v'; spec.page.paper = 'banner'; }
    if (f === 'banner') { spec.flow.dir = 'h'; spec.page.paper = 'A4'; }
    if (f === 'square') { spec.flow.dir = 'v'; spec.page.paper = 'square'; }
    if (f === 'duilian') { spec.flow.dir = 'v'; spec.page.paper = 'banner'; spec.creation.duilian = true; }
  };
})(window.ZT);
