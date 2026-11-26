/* 内容搜索：把散在各素材库里的诗文、字表、碑帖、单词统一检索，命中后直接载入对应字帖 */
(function (Z) {
  const U = Z.util;
  const PUNCT = /[，。、；：？！“”‘’（）《》【】,,.!?;:"'()\s]/g;

  function clean(t) { return String(t == null ? '' : t).replace(PUNCT, ''); }
  function preview(t) {
    const s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
    return s.length > 30 ? s.slice(0, 30) + '…' : s;
  }
  function moduleName(id) {
    const m = (Z.modules || []).find(x => x.id === id);
    return m ? m.title : id;
  }

  /* ---------------- 索引 ---------------- */
  let index = null;

  /** 集字创作：把字格缩到能装下最长的一句，避免半句被挤到下一列 */
  function fitCreation(spec) {
    const vertical = spec.flow.dir !== 'h';
    const longest = Math.max.apply(null, String(spec.text || '').split(/\s+/).map(l => U.chars(l).length).concat([1]));
    const per = () => { const G = Z.engine.geom(spec, 0); return vertical ? G.perCol : G.perLine; };
    for (let size = spec.grid.size || 40; size >= 16; size--) {
      spec.grid.size = size;
      if (per() >= longest) return;
    }
    spec.grid.size = 16;
  }

  function build() {
    const d = Z.data, out = [];
    const add = (kind, name, text, moduleId, apply, sub) => {
      if (!name || !text) return;
      out.push({ kind: kind, name: name, text: text, sub: sub || '', module: moduleId, apply: apply });
    };

    // 诗文 / 蒙学 → 段落字帖（一行一句，标点占格，淡色原文便于描红）
    (d.poems || []).forEach(p => add('诗文', p.name, p.text, 'duanluo', s => {
      s.text = p.text;
      s.seq.mode = 'flow';
      s.seq.groupStyle = 'trace';
      s.seq.indent = 0;
      s.header.show = true;
      s.header.title = p.name.split(' · ')[0];
    }, clean(p.text)));

    // 选字库 / 结构字 → 汉字字帖（一行一字）
    (d.charlib || []).forEach(c => add('字表', c.name, c.chars, 'hanzi', s => {
      s.text = c.chars;
      s.seq.mode = 'line';
      s.header.show = true;
      s.header.title = c.name + ' · 练习';
    }));
    (d.structure || []).forEach(c => add('结构', c.name, c.chars, 'hanzi', s => {
      s.text = c.chars;
      s.seq.mode = 'line';
      s.header.show = true;
      s.header.title = c.name + ' 专项';
    }, '同类结构字，练写时注意部件高低宽窄'));

    // 词语 → 词组字帖
    (d.words || []).forEach(w => add('词语', w.name, w.text, 'cizu', s => {
      s.text = w.text;
      s.seq.mode = 'group';
      s.header.show = true;
      s.header.title = w.name;
    }));

    // 碑帖 → 软笔临帖（自动切字体与格型）
    (d.rubbings || []).forEach(r => add('碑帖', r.name, r.chars + (r.text || ''), 'brush', s => {
      s.brush.script = r.script;
      s.brush.rub = r.id;
      s.brush.source = r.text ? 'text' : 'chars';
      s.brush.followFont = true;
      s.brush.followGrid = true;
      s.header.show = true;
      s.header.title = '临《' + r.name + '》';
    }, [r.script, r.master, r.era].filter(Boolean).join(' · ')));

    // 创作素材 → 集字创作
    (d.creation || []).forEach(c => add('创作', c.name, c.text, 'creation', s => {
      s.text = c.text;
      s.creation.form = /联/.test(c.name) ? 'duilian' : (s.creation.form || 'scroll');
      Z.applyForm(s);
      fitCreation(s);
    }, '条幅/对联内容，可再调形制与字格'));

    // 拼音模板 → 拼音字帖
    (d.pinyinTemplates || []).forEach(t => add('拼音', t.label, t.text, 'pinyin', s => {
      s.text = t.text;
      s.header.show = true;
      s.header.title = t.label + ' 练习';
    }));

    // 英文 → 字母 / 单词 / 段落
    (d.enGroups || []).forEach(g => add('字母', g.name, g.text, 'alphabet', s => {
      s.text = g.text;
      s.header.title = g.name;
    }));
    (d.enWords || []).forEach(w => add('英文', w.name, w.text, 'eword', s => {
      s.text = w.text;
      s.header.title = w.name;
    }));
    (d.enSentences || []).forEach(x => add('句型', x.name, x.text, 'eparagraph', s => {
      s.text = x.text;
      s.header.title = x.name;
    }));

    // 控笔图案
    (d.patterns || []).forEach(p => add('控笔', p.name, p.desc || p.name, 'pencontrol', s => {
      s.pen.pattern = p.id;
      s.pen.mix = false;
      s.header.title = p.name + ' 控笔练习';
    }, p.kind));

    // 基本笔画
    (d.strokes || []).forEach(k => add('笔画', k.name, k.tip || k.name, 'bihua', s => {
      s.header.title = '基本笔画练习';
    }, (k.alias || '') + ' 例字：' + (k.example || '')));

    return out;
  }

  /* ---------------- 匹配 ---------------- */
  function norm(t) {
    return String(t == null ? '' : t).toLowerCase().replace(/[，。、；：？！“”‘’（）《》,.!?;:'"()\s]/g, '');
  }

  function scoreOf(e, tokens) {
    const name = norm(e.name), sub = norm(e.sub), text = norm(e.text);
    let total = 0;
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      let s = 0;
      if (name === tk) s = 200;
      else if (name.indexOf(tk) === 0) s = 120;
      else if (name.indexOf(tk) > -1) s = 80;
      else if (sub.indexOf(tk) > -1) s = 45;
      else if (text.indexOf(tk) > -1) s = Math.max(12, 30 - Math.floor(text.indexOf(tk) / 60));
      if (!s) return 0;
      total += s;
    }
    return total;
  }

  function fallbackItem(q) {
    const raw = String(q || '').trim();
    if (!raw) return null;
    if (/^[\d\s+\-×÷=.,?:%]+$/.test(raw)) {
      return { kind: '自定义', name: '把「' + raw + '」练一遍', text: raw, sub: '', module: 'number',
        apply(s) { s.text = raw; s.header.title = '数字书写练习'; } };
    }
    if (/^[A-Za-z'’\s.,!?-]+$/.test(raw)) {
      const isPara = /\s/.test(raw.trim());
      return { kind: '自定义', name: '把「' + raw + '」练一遍', text: raw, sub: '', module: isPara ? 'eparagraph' : 'eword',
        apply(s) { s.text = raw; s.header.title = isPara ? 'English Handwriting' : '英文单词练习'; } };
    }
    const chars = clean(raw);
    if (!chars) return null;
    return { kind: '自定义', name: '把「' + chars + '」练一遍', text: chars, sub: '', module: 'hanzi',
      apply(s) {
        s.text = chars;
        s.seq.mode = 'line';
        s.header.show = true;
        s.header.title = chars.length > 8 ? '汉字书写练习' : chars + ' 书写练习';
      } };
  }

  Z.search = {
    all() { return index || (index = build()); },

    /** 返回按相关度排序的结果；末尾始终附一条「按原话直接生成」，保证任何输入都能出帖 */
    find(q) {
      const tokens = String(q || '').trim().toLowerCase().split(/[\s,，、;；/]+/).map(norm).filter(Boolean);
      if (!tokens.length) return [];
      const hits = this.all()
        .map(e => ({ e: e, s: scoreOf(e, tokens) }))
        .filter(x => x.s > 0)
        .sort((a, b) => b.s - a.s || a.e.name.localeCompare(b.e.name, 'zh'))
        .slice(0, 20)
        .map(x => x.e);
      const fb = fallbackItem(q);
      if (fb) hits.push(fb);
      return hits;
    },

    /** 载入到目标字帖：切模块 → 改 spec → 存盘 → 重画控件与页面 */
    open(item) {
      if (!item || !Z.app) return false;
      Z.app.select(item.module);
      const spec = Z.app.spec;
      try { item.apply(spec); } catch (e) { console.error(e); }
      Z.store.saveSpec(item.module, spec);
      Z.app.rebuildControls();
      Z.app.build();
      U.toast('已载入「' + item.name + '」→ ' + moduleName(item.module) + '，可直接打印', 3600);
      return true;
    },

    moduleName: moduleName,

    /* ---------------- 入口 UI ---------------- */
    mount() {
      const box = document.getElementById('search-box');
      const input = document.getElementById('search-input');
      const pop = document.getElementById('search-pop');
      const kbd = document.getElementById('search-kbd');
      if (!box || !input || !pop) return;
      if (kbd) kbd.textContent = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘K' : 'Ctrl K';

      let items = [], at = -1;

      const close = () => { pop.hidden = true; at = -1; };
      const pick = i => {
        const it = items[i];
        if (!it) return;
        close();
        Z.search.open(it);
      };
      const paint = () => {
        pop.innerHTML = items.map((e, i) =>
          '<button class="sr-item' + (i === at ? ' on' : '') + '" data-i="' + i + '">' +
            '<span class="sr-line"><span class="sr-kind' + (e.kind === '自定义' ? ' alt' : '') + '">' + U.esc(e.kind) + '</span>' +
            '<b class="sr-name">' + U.esc(e.name) + '</b>' +
            '<span class="sr-mod">' + U.esc(moduleName(e.module)) + '</span></span>' +
            '<span class="sr-prev">' + U.esc(preview(e.sub || e.text)) + '</span>' +
          '</button>').join('');
        [...pop.querySelectorAll('.sr-item')].forEach(b => {
          b.onclick = () => pick(+b.dataset.i);
          b.onmouseenter = () => { at = +b.dataset.i; [...pop.querySelectorAll('.sr-item')].forEach(x => x.classList.toggle('on', x === b)); };
        });
        pop.hidden = !items.length;
      };
      const quick = () => {
        items = ['咏鹅', '三字经', '静夜思', '兰亭序', '春联', '声母', 'cat']
          .map(q => Z.search.find(q)[0]).filter(Boolean);
        at = items.length ? 0 : -1;
        paint();
      };
      const run = () => {
        const q = input.value.trim();
        if (!q) return quick();
        items = Z.search.find(q);
        at = items.length ? 0 : -1;
        if (!items.length) { pop.innerHTML = '<p class="sr-empty">没有匹配的素材，按回车可把它直接写成字帖。</p>'; pop.hidden = false; return; }
        paint();
      };

      input.oninput = run;
      input.onfocus = () => { (input.value.trim() ? run : quick)(); };
      input.onkeydown = e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (pop.hidden) return run();
          at = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
          const rows = [...pop.querySelectorAll('.sr-item')];
          rows.forEach((x, i) => x.classList.toggle('on', i === at));
          if (rows[at]) rows[at].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (at > -1 && items[at]) return pick(at);
          const fb = fallbackItem(input.value);
          if (fb) { close(); Z.search.open(fb); }
        } else if (e.key === 'Escape') {
          close(); input.blur();
        }
      };
      document.addEventListener('mousedown', e => { if (!box.contains(e.target)) close(); });
      document.addEventListener('keydown', e => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.focus(); input.select(); }
      });
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Z.search.mount);
  else Z.search.mount();
})(window.ZT);
