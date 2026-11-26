/* 应用主控：模块注册、导航、生成、导出、方案管理 */
(function (Z) {
  const U = Z.util;
  const modules = Z.modules;
  let current = null, spec = null, result = null, previewLimit = 4;

  /* ---------- 共享版式参数 ---------- */

  /* 共享分区只列「改了纸上真会有变化」的控件：
     · 格内内容以引擎真正画出的 mode 为准（无格 / 纯稿纸 / 只描红时，对应控件就该消失）
     · 只有 seq.mode='line' 才走「范字→描红→空格」循环，group/flow 由模块自己的样式决定
     · 模块自带 customLines（笔画、集字等）时不套 seq 那套参数 */
  Z.sheetSchema = function (spec, opt) {
    const o = opt || {};
    const seqDriven = o.seq !== false;
    const seq = spec.seq || {};
    // 首次渲染前引擎还没跑过，先当作什么都画了，build 之后面板会自动校正
    const M = o.modes || { model: true, trace: true, hollow: true };
    const lineMode = seqDriven && (seq.mode || 'line') === 'line';
    const hasModel = !!M.model;
    const faded = !!M.trace;
    const hollow = !!M.hollow;
    const anyGlyph = hasModel || faded || hollow;
    // 四线三格这类「按行画」的格型由行高/字母宽定尺寸，格子大小与字占格比例都管不到它
    const rowGrid = !!(Z.grids[spec.grid.type] && Z.grids[spec.grid.type].box === false);
    return [
      { legend: '纸张与留白', items: [
        { type: 'select', key: 'page.paper', label: '纸张', options: Z.papers.map(p => ({ value: p.value, label: p.label })) },
        { type: 'range', key: 'page.marginAll', label: '页边距', min: 6, max: 26, step: 0.5, unit: 'mm' },
        { type: 'select', key: 'paperBg', label: '纸色', options: [
          { value: '#ffffff', label: '纯白（最省墨）' }, { value: '#fbf7ec', label: '米白仿古' },
          { value: '#f7f1e6', label: '宣纸黄' }, { value: '#fdf3f2', label: '淡红格纸' },
        ] },
      ] },
      { legend: '格子', items: [
        { type: 'select', key: 'grid.type', label: '格型', options: Z.gridOptions },
        rowGrid ? null : { type: 'range', key: 'grid.size', label: '格子大小', min: 6, max: 45, step: 0.5, unit: 'mm' },
        { type: 'pair', items: [
          { type: 'range', key: 'grid.gapX', label: '字距', min: 0, max: 8, step: 0.2, unit: 'mm' },
          { type: 'range', key: 'grid.gapY', label: '行距', min: 0, max: 10, step: 0.2, unit: 'mm' },
        ] },
        // 无格时压根没有线可画，粗细与颜色都改不出效果
        spec.grid.type === 'none' ? null : { type: 'range', key: 'grid.lineWidth', label: '格线粗细', min: 0.1, max: 0.9, step: 0.05, unit: 'mm' },
        { type: 'pair', items: lineMode ? [
          { type: 'range', key: 'seq.blankRows', label: '组间空行', min: 0, max: 4, step: 1, unit: '行' },
          { type: 'range', key: 'grid.blankCols', label: '行首空列', min: 0, max: 4, step: 1, unit: '列' },
        ] : [
          { type: 'range', key: 'grid.blankCols', label: '行首空列', min: 0, max: 4, step: 1, unit: '列' },
        ] },
        // 无格时补出来的空白行纸上什么都不会多，只留一个会白动的开关没意义
        spec.grid.type === 'none' ? null : { type: 'toggle', key: 'grid.fillPage', label: '页尾补满空格（当练习纸用）', refresh: true },
        // 追加空白页是「补满」之后的事，关掉补满就没有空白页可追加
        (spec.grid.type === 'none' || spec.grid.fillPage === false) ? null
          : { type: 'range', key: 'grid.extraPages', label: '追加空白页', min: 0, max: 8, step: 1, unit: '页' },
        anyGlyph && !rowGrid ? { type: 'range', key: 'font.offsetY', label: '字上下偏移', min: -0.3, max: 0.3, step: 0.01, fmt: v => Math.round(v * 100) + '%' } : null,
        { type: 'seg', key: 'flow.dir', label: '书写方向', options: [
          { value: 'h', label: '横排' }, { value: 'v', label: '竖排（右起）' } ] },
        spec.grid.type === 'none' ? null : Z.gridHasDash[spec.grid.type]
          ? { type: 'pair', items: [
              { type: 'color', key: 'colors.line', label: '格线' },
              { type: 'color', key: 'colors.dash', label: '虚线' },
            ] }
          : { type: 'color', key: 'colors.line', label: '格线颜色' },
      ].filter(Boolean) },
      anyGlyph ? { legend: '范字与描红', items: [
        { type: 'select', key: 'font.id', label: '字体', options: Z.fonts.all().filter(f => f.usage !== 'latin').map(f => ({ value: f.id, label: f.name })) },
        rowGrid ? null : { type: 'range', key: 'font.ratio', label: '字占格比例', min: 0.5, max: 0.95, step: 0.01, fmt: v => Math.round(v * 100) + '%' },
      ].concat(lineMode ? [
        { type: 'pair', items: [
          { type: 'range', key: 'seq.model', label: '范字', min: 0, max: 4, step: 1, unit: '格' },
          { type: 'range', key: 'seq.trace', label: '临摹', min: 0, max: 8, step: 1, unit: '格', refresh: true },
          { type: 'range', key: 'seq.blank', label: '空格', min: 0, max: 8, step: 1, unit: '格' },
        ] },
      ] : []).concat(lineMode && seq.trace > 0 ? [
        { type: 'seg', key: 'seq.traceStyle', label: '临摹样式', options: [
          { value: 'trace', label: '淡色描红' }, { value: 'hollow', label: '双钩空心' } ] },
      ] : []).concat(faded ? [
        { type: 'range', key: 'trace.opacity', label: '描红深浅', min: 0.08, max: 1, step: 0.02, fmt: v => Math.round(v * 100) + '%' },
      ] : []).concat((function () {
        const cs = [];
        if (hasModel) cs.push({ type: 'color', key: 'colors.ink', label: '范字颜色' });
        if (faded || hollow) cs.push({ type: 'color', key: 'colors.trace', label: '描红颜色' });
        return cs.length > 1 ? [{ type: 'pair', items: cs }] : cs;
      })()).concat(lineMode ? [
        { type: 'range', key: 'seq.rowsPerItem', label: '每字行数', min: 1, max: 6, step: 1, unit: '行' },
      ] : []).filter(Boolean) } : null,
      { legend: '页眉页脚', items: [
        { type: 'toggle', key: 'header.show', label: '显示页眉' },
        // 页眉关掉了，标题和填写栏在纸上没有落脚的地方
        spec.header.show ? { type: 'text', key: 'header.title', label: '标题', placeholder: '例：硬笔书法练习' } : null,
        spec.header.show ? { type: 'text', key: 'header.fieldsSpec', label: '填写栏', placeholder: '姓名 班级 日期' } : null,
        { type: 'toggle', key: 'footer.show', label: '显示页脚' },
        spec.footer.show ? { type: 'text', key: 'footer.note', label: '页脚说明', placeholder: '例：坐姿要正，一笔一画写完整' } : null,
        spec.footer.show ? { type: 'toggle', key: 'footer.page', label: '显示页码' } : null,
        { type: 'text', key: 'watermark.text', label: '水印文字', placeholder: '留空则不显示' },
        { type: 'seg', key: 'frame.type', label: '外框', refresh: true, options: [
          { value: 'none', label: '无边框' }, { value: 'single', label: '单线' },
          { value: 'double', label: '双线' }, { value: 'guide', label: '界栏竖线' } ] },
        // 无边框时，颜色改了纸上也没有任何东西可以变色
      ].concat(spec.frame.type !== 'none' ? [
        { type: 'color', key: 'frame.color', label: '边框颜色' },
      ] : []) },
    ].filter(Boolean);
  };

  /* ---------- 归一化 ---------- */

  function normalize(s) {
    const m = s.page.marginAll == null ? 14 : s.page.marginAll;
    s.page.marginAll = m;
    s.page.margin = { t: m, b: Math.max(8, m * 0.7), l: m * 0.85, r: m * 0.85 };
    const f = (s.header.fieldsSpec || '').trim();
    s.header.fields = f ? f.split(/[\s,，、|]+/).filter(Boolean).map(label => ({ label: label, width: s.header.fieldWidth || 26 })) : [];
    s.font.family = Z.fonts.cssFamily(s.font.id);
    // 面板要显示这些值，先补成引擎实际使用的默认，滑块才不会显示 undefined / NaN
    const g = s.grid = s.grid || {};
    if (typeof g.gapX !== 'number') g.gapX = 0;
    if (typeof g.gapY !== 'number') g.gapY = 1.6;
    if (typeof g.lineWidth !== 'number') g.lineWidth = 0.28;
    if (g.fillPage == null) g.fillPage = true;
    if (typeof g.blankCols !== 'number') g.blankCols = 0;
    if (typeof g.extraPages !== 'number') g.extraPages = 0;
    if (typeof s.font.offsetY !== 'number') s.font.offsetY = 0;
    if (typeof g.slantAngle !== 'number') g.slantAngle = 15;
    if (typeof s.font.ratio !== 'number') s.font.ratio = 0.78;
    if (!s.trace) s.trace = {};
    if (typeof s.trace.opacity !== 'number') s.trace.opacity = 0.5;
    if (!s.seq) s.seq = {};
    ['model', 'trace', 'blank', 'rowsPerItem'].forEach(k => {
      if (typeof s.seq[k] !== 'number') s.seq[k] = { model: 1, trace: 2, blank: 3, rowsPerItem: 1 }[k];
    });
    if (typeof s.seq.blankRows !== 'number') s.seq.blankRows = 0;
    if (!s.seq.traceStyle) s.seq.traceStyle = 'trace';
    return s;
  }

  /* ---------- 导航与切换 ---------- */

  function buildNav() {
    const nav = document.getElementById('nav');
    nav.innerHTML = '';
    const order = [];
    modules.forEach(m => { if (!order.includes(m.groups)) order.push(m.groups); });
    order.forEach(g => {
      const t = document.createElement('div');
      t.className = 'nav-group'; t.textContent = g;
      nav.appendChild(t);
      modules.filter(m => m.groups === g).forEach(m => {
        const b = document.createElement('button');
        b.textContent = m.title; b.dataset.id = m.id;
        b.onclick = () => select(m.id);
        nav.appendChild(b);
      });
    });
  }

  function select(id) {
    current = modules.find(m => m.id === id) || modules[0];
    [...document.querySelectorAll('#nav button')].forEach(b => b.classList.toggle('on', b.dataset.id === current.id));
    document.getElementById('mod-title').textContent = current.title;
    document.getElementById('mod-desc').textContent = current.desc || '';
    const saved = Z.store.loadSpec(current.id);
    spec = merge(JSON.parse(JSON.stringify(current.defaults || {})), saved || {});
    document.getElementById('controls').dataset.module = current.id;
    renderControls();
    build();
    Z.store.set('lastModule', current.id);
  }

  function merge(base, extra) {
    for (const k in extra) {
      if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && base[k] && typeof base[k] === 'object') {
        merge(base[k], extra[k]);
      } else if (extra[k] !== undefined) base[k] = extra[k];
    }
    return base;
  }

  /* 同一个 spec 字段在面板里出现两次，改一处另一处的高亮不会跟着动 —— 共享分区跳过模块已声明的字段 */
  function fieldKeys(groups) {
    const out = [];
    (groups || []).forEach(g => (g.items || []).forEach(it => {
      if (!it) return;
      if (it.type === 'pair') (it.items || []).forEach(s => out.push(s.key));
      else if (it.key) out.push(it.key);
    }));
    return out;
  }

  function dropKeys(groups, used) {
    const seen = new Set(used);
    return (groups || []).map(g => {
      const items = [];
      (g.items || []).forEach(it => {
        if (!it) return;
        if (it.type === 'pair') {
          const keep = (it.items || []).filter(s => !seen.has(s.key));
          if (!keep.length) return;
          if (keep.length === 1) { items.push(keep[0]); return; }
          items.push(Object.assign({}, it, { items: keep }));
        } else if (!(it.key && seen.has(it.key))) items.push(it);
      });
      return Object.assign({}, g, { items: items });
    }).filter(g => g.items.length);
  }

  function panelSchema() {
    const own = current.schema ? current.schema(spec) : [];
    const shared = current.sharedSchema === false ? []
      : Z.sheetSchema(spec, { seq: current.seqSchema !== false, modes: lastModes });
    // hideKeys：模块把参数固定住时（格型跟着范本走、图片还没导入…），
    // 模块自己和共享分区里的那些控件都改了没反应，两边一起摘掉
    const hidden = typeof current.hideKeys === 'function' ? current.hideKeys(spec) : (current.hideKeys || []);
    return dropKeys(own, hidden).concat(dropKeys(shared, fieldKeys(own).concat(hidden)));
  }

  /* 面板「形状」：分区 + 每项绑定的字段。形状变了就说明该增删控件了 */
  function shapeOf(groups) {
    return (groups || []).map(g => g.legend + '#' + (g.items || []).filter(Boolean).map(it =>
      it.type === 'pair' ? it.items.map(s => s.key).join('+') : (it.key || it.type) + ':' + (it.label || '')
    ).join(',')).join(';');
  }

  let renderedShape = '';
  let lastModes = null;   // 最近一次排版画出来的格内内容类型

  function renderControls() {
    const box = document.getElementById('controls');
    normalize(spec);   // 分区显示与否取决于归一化后的 seq 值
    Z.ui.currentSchema = panelSchema();
    renderedShape = shapeOf(Z.ui.currentSchema);
    Z.ui.onChange = U.debounce(onChange, 160);
    Z.ui.onStructural = renderControls;
    Z.ui.render(box, Z.ui.currentSchema, spec);
  }

  function onChange() {
    Z.store.saveSpec(current.id, spec);
    build();
  }

  /* 参数一改，「该显示的控件」就可能变了（无格、纯稿纸、临摹 0 格、无边框…）——
     面板形状跟着重排，用户就不会点到改了没反应的开关。正在输入文本时不抢焦点 */
  function maybeReshape() {
    const a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type === 'text')) &&
        document.getElementById('controls').contains(a)) return;
    normalize(spec);
    if (shapeOf(panelSchema()) !== renderedShape) renderControls();
  }

  function build() {
    if (!current) return;
    normalize(spec);
    try {
      if (current.render) {
        result = { pages: current.render(spec) };
      } else {
        const content = current.content ? current.content(spec) : {};
        result = Z.engine.build(spec, content);
      }
    } catch (e) {
      console.error(e);
      document.getElementById('sheet').innerHTML = '<div class="viewer-empty">生成失败：' + U.esc(e.message) + '</div>';
      return;
    }
    lastModes = result.modes || null;
    Z.ui.pages(document.getElementById('sheet'), result.pages, previewLimit);
    Z.ui.setZoom(document.getElementById('zoom').value);
    document.getElementById('page-info').textContent = '共 ' + result.pages.length + ' 页 · 每页 ' +
      (result.linesPerPage || '-') + (spec.flow.dir === 'v' ? ' 列 × ' + result.slotsPerLine + ' 字' : ' 行 × ' + result.perLine + ' 格');
    if (current.afterBuild) current.afterBuild(spec, result);
    maybeReshape();
  }
  Z.app = { build, select, rebuildControls: renderControls, refreshFontBadge() {}, get spec() { return spec; } };

  /* ---------- 导出 ---------- */

  function fileName() {
    const t = (spec.header && spec.header.title) || current.title;
    return (t + '-' + (spec.text || '').replace(/\s/g, '').slice(0, 6)).replace(/[\\/:*?"<>|]/g, '') || '字帖';
  }

  function printAll() {
    if (!result || !result.pages.length) return U.toast('还没有内容');
    const G = result.geo;
    let pr = document.getElementById('page-rule');
    if (!pr) { pr = document.createElement('style'); pr.id = 'page-rule'; document.head.appendChild(pr); }
    if (G) pr.textContent = '@page{size:' + G.W + 'mm ' + G.H + 'mm;margin:0}';
    Z.ui.pages(document.getElementById('sheet'), result.pages, 0);
    Z.ui.setZoom(100);
    setTimeout(() => {
      const restore = () => {
        Z.ui.pages(document.getElementById('sheet'), result.pages, previewLimit);
        Z.ui.setZoom(document.getElementById('zoom').value);
      };
      const back = () => {
        document.removeEventListener('pointerdown', back);
        document.removeEventListener('keydown', back);
        restore();
      };
      if (Z.native.print) {
        // 面板打开时全部页面必须留在 DOM 里，等它关掉（页面重新可点）再收回预览
        U.toast('正在打开打印面板…');
        Z.native.print(G ? G.W : 210, G ? G.H : 297)
          .catch(e => { back(); U.toast('打印面板未能打开：' + e, 5000); });
        document.addEventListener('pointerdown', back);
        document.addEventListener('keydown', back);
      } else {
        window.print();
        restore();
      }
    }, 60);
  }

  /* ---------- 字体管理 ---------- */

  function fontModal() {
    const rows = Z.fonts.listForUI().map(f => {
      const badge = f.state === 'ok' ? '<span class="badge">可用</span>'
        : f.state === 'loading' ? '<span class="badge warn">加载中</span>'
        : f.state === 'miss' ? '<span class="badge off">本机没有</span>'
        : '<span class="badge warn">未确认</span>';
      return '<div class="font-item"><div class="sample" style="font-family:\'' + U.esc(f.family) + '\',serif">' + f.sample + '</div>' +
        '<div class="meta"><b>' + U.esc(f.name) + '</b><span>' + U.esc(f.kind) + ' · ' + (f.system ? '系统自带' : '本地内置，OFL 开源') + '</span></div>' + badge + '</div>';
    }).join('');
    const m = U.modal('字体管理', '内置字体全部为 SIL OFL 开源字体，已随项目放在 assets/fonts/ 下，断网可用。' +
      '想练欧体、颜体、柳体等碑帖字库，可以把自已有权使用的 .ttf/.otf 导进来。',
      '<div class="font-list">' + rows + '</div>' +
      '<div class="row"><label>导入本地字体文件（可多选）</label>' +
      '<input type="file" id="font-import" accept=".ttf,.otf,.ttc,.woff,.woff2" multiple></div>' +
      '<div class="hint">提示：直接双击 index.html 打开时，浏览器可能阻止加载 assets/fonts 里的字体。' +
      '推荐用 <b>启动.command</b>（或执行 <code>node server.js</code> 后访问 http://127.0.0.1:8642 ）以获得完整字体效果。</div>');
    m.querySelector('#font-import').onchange = e => {
      Z.fonts.importFiles(e.target.files, () => { U.toast('字体已导入'); fontModal(); renderControls(); build(); });
    };
  }

  /* ---------- 方案管理 ---------- */

  function presetModal() {
    const list = Z.store.presets();
    const body = list.length
      ? list.map((p, i) => '<div class="preset-row"><b>' + U.esc(p.name) + '</b><span class="hint">' +
          (p.module || '') + ' · ' + new Date(p.at).toLocaleString() + '</span>' +
          '<button class="btn sm" data-load="' + i + '">载入</button>' +
          '<button class="btn sm" data-del="' + i + '">删除</button></div>').join('')
      : '<p class="hint">还没有保存过方案。调好参数后点「保存方案」即可，下次打开一键还原。</p>';
    const m = U.modal('我的方案', '方案保存在本机浏览器里；也可以导出成 JSON 拷给别人或换设备。', body +
      '<hr class="sep"><div class="row"><label>把当前设置存为新方案</label><div class="inline">' +
      '<input type="text" id="preset-name" placeholder="例：二年级暑假 · 米字格描红">' +
      '<button class="btn primary sm" id="preset-save">保存</button></div></div>' +
      '<div class="seg"><button id="preset-export">导出全部 JSON</button><button id="preset-import">导入 JSON</button></div>' +
      (Z.store.available ? '' : '<div class="hint">⚠ 当前打开方式不允许本地存储，方案只能导出 JSON 保存。</div>'));
    m.querySelector('#preset-save').onclick = () => {
      const name = m.querySelector('#preset-name').value.trim() || current.title + ' ' + new Date().toLocaleDateString();
      Z.store.addPreset({ name: name, module: current.id, spec: JSON.parse(JSON.stringify(spec)) });
      U.toast('已保存'); presetModal();
    };
    m.querySelectorAll('[data-load]').forEach(b => b.onclick = () => {
      const p = Z.store.presets()[+b.dataset.load];
      select(p.module);
      spec = merge(JSON.parse(JSON.stringify(current.defaults || {})), p.spec);
      renderControls(); build();
      document.getElementById('modal-mask').hidden = true;
      U.toast('已载入方案：' + p.name);
    });
    m.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      Z.store.dropPreset(+b.dataset.del); presetModal();
    });
    m.querySelector('#preset-export').onclick = () => {
      U.download('字帖方案.json', new Blob([JSON.stringify(Z.store.presets(), null, 2)], { type: 'application/json' }));
    };
    m.querySelector('#preset-import').onclick = () => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = '.json';
      inp.onchange = () => {
        const f = inp.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try {
            const arr = JSON.parse(r.result);
            (Array.isArray(arr) ? arr : [arr]).forEach(p => Z.store.addPreset(p));
            U.toast('已导入'); presetModal();
          } catch (e) { U.toast('JSON 解析失败'); }
        };
        r.readAsText(f);
      };
      inp.click();
    };
  }

  /* ---------- 启动 ---------- */

  function wire() {
    document.getElementById('btn-print').onclick = printAll;
    document.getElementById('btn-svg').onclick = () => result && Z.exporter.svg(spec, result.pages, fileName());
    document.getElementById('btn-png').onclick = () => {
      if (!result) return;
      U.toast('正在生成 PNG…');
      Z.exporter.png(spec, result.pages, fileName(), 200);
    };
    document.getElementById('btn-html').onclick = () => result &&
      Z.exporter.html(spec, result.pages, fileName(), spec.header.title || current.title);
    document.getElementById('btn-reset').onclick = () => {
      Z.store.remove('spec:' + current.id);
      select(current.id);
      U.toast('已恢复默认');
    };
    document.getElementById('btn-fonts').onclick = fontModal;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') document.getElementById('modal-mask').hidden = true;
    });
    const embed = document.getElementById('embed-font');
    embed.checked = Z.store.get('embedFont', true) !== false;
    Z.exporter.embed = embed.checked;
    embed.onchange = () => {
      Z.exporter.embed = embed.checked;
      Z.store.set('embedFont', embed.checked);
      U.toast(embed.checked ? '导出会嵌入字体，文件较大但换机也能印' : '导出不嵌入字体，文件小、依赖本机字体', 3200);
    };
    document.getElementById('btn-presets').onclick = presetModal;
    document.getElementById('zoom').oninput = e => Z.ui.setZoom(e.target.value);
    document.getElementById('show-guide').onchange = e => {
      document.querySelectorAll('#sheet svg').forEach(s => {
        s.style.filter = e.target.checked ? 'contrast(1.5) saturate(1.3)' : '';
      });
    };
  }

  Z.app.boot = function () {
    Z.fonts.declare();
    buildNav();
    wire();
    Z.fonts.restoreImported(() => { renderControls(); build(); });
    select(Z.store.get('lastModule', modules[0] && modules[0].id));
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Z.app.boot);
  else Z.app.boot();
})(window.ZT);
