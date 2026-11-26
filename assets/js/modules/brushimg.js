/* 碑帖图片导入：把自已拍的碑帖/字帖扫描切成格子做临摹页 */
(function (Z) {
  const U = Z.util;
  const base = o => JSON.parse(JSON.stringify(Z.baseSpec(o)));

  // 图片只存在内存里，避免塞爆本地存储
  const state = { src: null, iw: 0, ih: 0, name: '' };
  let hint = '';   // 没导图时自动写进页脚的那句提示
  /* 一张图都没导进来时，整页没有任何格子和字，这些参数改了纸上不会有变化 */
  const NEEDS_IMG = ['img.rows', 'img.cols', 'img.skip', 'img.mode', 'img.every', 'img.opacity', 'img.filter',
    'grid.size', 'grid.gapY', 'grid.type', 'grid.gapX', 'grid.blankCols', 'flow.dir', 'footer.note'];

  Z.registerModule({
    id: 'rubbing-img', seqSchema: false, groups: '软笔书法', title: '碑帖图片临摹',
    desc: '导入碑帖、字帖或老师范作的照片，按行列切格，生成对照页与半透明描红页。',
    defaults: base({
      text: '',
      grid: { type: 'none', size: 30, gapX: 1.5, gapY: 1.5, ratio: 0.9, lineWidth: 0.25 },
      img: { rows: 4, cols: 6, skip: 0, mode: 'pair', opacity: 0.32, filter: 'grayscale(1)', every: 1 },
      seq: { mode: 'line', model: 1, trace: 0, blank: 0 },
      header: { show: true, title: '碑帖临摹', fieldsSpec: '姓名 日期', height: 13 },
      footer: { show: true, page: true, note: '' },
      colors: { line: '#d9d9d9', dash: '#e6e6e6', ink: '#1c1c22', trace: '#cccccc' },
      pinyin: { show: false },
      paperBg: '#ffffff',
    }),
    hideKeys: () => state.src ? [] : NEEDS_IMG,
    schema(spec) {
      const has = !!state.src;
      return [
        { legend: '碑帖图片', items: [
          { type: 'note', html: has
              ? '已载入：<b>' + U.esc(state.name) + '</b>　原图 ' + state.iw + '×' + state.ih + ' px'
              : '支持手机拍的碑帖照片、字帖扫描、老师范写。图片只在本机处理，不会上传。导入后才会出现切格与版式参数。' },
          { type: 'file', accept: 'image/*', onFile: (files, s, emit) => {
              const f = files[0]; if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                const img = new Image();
                img.onload = () => {
                  state.src = r.result; state.iw = img.naturalWidth; state.ih = img.naturalHeight; state.name = f.name;
                  U.toast('图片已载入 ' + img.naturalWidth + '×' + img.naturalHeight);
                  Z.app.rebuildControls(); emit();
                };
                img.src = r.result;
              };
              r.readAsDataURL(f);
            } },
        ] },
        { legend: '切格', items: [
          { type: 'pair', items: [
            { type: 'range', key: 'img.rows', label: '原帖行数', min: 1, max: 20, step: 1, unit: '行' },
            { type: 'range', key: 'img.cols', label: '原帖列数', min: 1, max: 20, step: 1, unit: '列' } ] },
          { type: 'range', key: 'img.skip', label: '跳过前几个字', min: 0, max: 40, step: 1, unit: '格' },
          { type: 'note', text: '先照原帖的行列数填进上面两个数；边缘有装裱、题跋时用「跳过前几个字」去掉开头。' },
        ] },
        { legend: '临摹版式', items: [
          { type: 'seg', key: 'img.mode', label: '每格用法', options: [
            { value: 'pair', label: '左范字右空格' }, { value: 'copy', label: '半透明描红' },
            { value: 'tile', label: '整格范字（照贴写）' }, { value: 'alt', label: '范字与空格交替行' } ] },
          { type: 'range', key: 'img.every', label: '每帖取几字后空一位', min: 1, max: 8, step: 1, unit: '字' },
          { type: 'range', key: 'img.opacity', label: '范字浓淡', min: 0.1, max: 1, step: 0.05, fmt: v => Math.round(v * 100) + '%' },
          { type: 'seg', key: 'img.filter', label: '图片处理', options: [
            { value: 'none', label: '原样' }, { value: 'grayscale(1)', label: '黑白' },
            { value: 'grayscale(1) contrast(1.8)', label: '高对比' }, { value: 'invert(1) grayscale(1)', label: '反相(拓片)' } ] },
          { type: 'range', key: 'grid.size', label: '目标格大小', min: 12, max: 70, step: 1, unit: 'mm' },
          { type: 'range', key: 'grid.gapY', label: '行间距', min: 0, max: 12, step: 0.5, unit: 'mm' },
          { type: 'select', key: 'grid.type', label: '底格', options: Z.gridOptions },
        ] },
      ];
    },
    content(spec) {
      if (!state.src) {
        spec.footer.note = hint = '还没有导入碑帖图片；导入后即可自动切格。';
        return { groups: [] };
      }
      const im = spec.img;
      const G = Z.engine.geom(spec, 0);
      const perRow = G.perLine;
      const crops = [];
      const total = im.rows * im.cols;
      for (let i = im.skip; i < total; i++) crops.push({ row: Math.floor(i / im.cols), col: i % im.cols });
      const cell = (c, opacity) => ({
        mode: 'model',
        image: {
          src: state.src, cols: im.cols, rows: im.rows, col: c.col, row: c.row,
          opacity: opacity, filter: im.filter === 'none' ? '' : im.filter,
        },
      });
      const blank = () => ({ text: '', mode: 'blank' });
      const lines = [];
      let buf = [];
      const flush = () => {
        while (buf.length < perRow) buf.push(blank());
        lines.push({ slots: buf }); buf = [];
      };
      const push = s => { buf.push(s); if (buf.length >= perRow) flush(); };
      crops.forEach(c => {
        if (im.mode === 'pair') { push(cell(c, 1)); push(blank()); }
        else if (im.mode === 'copy' || im.mode === 'tile') push(cell(c, im.mode === 'copy' ? im.opacity : 1));
        else { push(cell(c, 1)); for (let k = 1; k < (im.every || 1); k++) push(blank()); }
      });
      if (buf.length) flush();
      if (im.mode === 'alt') {
        const out = [];
        lines.forEach(l => { out.push(l); out.push({ slots: new Array(perRow).fill(0).map(blank) }); });
        lines.length = 0;
        out.forEach(l => lines.push(l));
      }
      spec.footer.note = state.name + ' · 原帖 ' + im.rows + ' 行 × ' + im.cols + ' 列 · 共 ' + crops.length + ' 字';
      hint = '';
      return { customLines: lines };
    },
  });
})(window.ZT);
