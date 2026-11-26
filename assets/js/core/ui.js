/* 控制面板：由 schema 声明式生成，模块只需描述参数 */
(function (Z) {
  const U = Z.util;

  function get(o, path) {
    return path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  }
  function set(o, path, v) {
    const ks = path.split('.');
    let cur = o;
    for (let i = 0; i < ks.length - 1; i++) {
      if (cur[ks[i]] == null || typeof cur[ks[i]] !== 'object') cur[ks[i]] = {};
      cur = cur[ks[i]];
    }
    cur[ks[ks.length - 1]] = v;
  }

  Z.ui = {
    onChange: null,

    render(container, schema, spec) {
      const top = container.scrollTop;
      container.innerHTML = '';
      schema.forEach(group => {
        const fs = document.createElement('fieldset');
        const lg = document.createElement('legend');
        lg.textContent = group.legend;
        fs.appendChild(lg);
        (group.items || []).forEach(item => fs.appendChild(this.control(item, spec, group, container)));
        container.appendChild(fs);
      });
      container.scrollTop = top;   // 结构性重画后别把用户滚到的位置甩回顶部
    },

    control(item, spec, group, root) {
      const self = this;
      const row = document.createElement('div');
      row.className = 'row';

      // chips / buttons 这类「改 spec 但不直接改输入框」的控件，靠这里把文本框同步回来
      function syncFields() {
        if (!root) return;
        root.querySelectorAll('textarea[data-key], input[type=text][data-key]').forEach(el => {
          const v = get(spec, el.dataset.key);
          const s = v == null ? '' : String(v);
          if (el.value !== s) el.value = s;
        });
      }
      function emit() { syncFields(); self.onChange && self.onChange(spec); }
      function label() {
        if (!item.label) return null;
        const l = document.createElement('label');
        l.innerHTML = U.esc(item.label) + (item.unit && item.type === 'range'
          ? ' <span class="val">' + get(spec, item.key) + (item.unit || '') + '</span>' : '');
        row.appendChild(l);
      }

      switch (item.type) {
        case 'area': {
          label();
          const t = document.createElement('textarea');
          t.rows = item.rows || 3;
          t.placeholder = item.placeholder || '';
          t.value = get(spec, item.key) || '';
          t.dataset.key = item.key;
          if (item.role) t.dataset.role = item.role;
          t.className = item.mono ? 'mono' : '';
          t.oninput = U.debounce(() => { set(spec, item.key, t.value); emit(); }, 260);
          if (item.refresh) t.onblur = () => { if (self.onStructural) self.onStructural(); };
          row.appendChild(t);
          break;
        }
        case 'text': {
          label();
          const t = document.createElement('input');
          t.type = 'text'; t.value = get(spec, item.key) || ''; t.placeholder = item.placeholder || '';
          t.oninput = U.debounce(() => { set(spec, item.key, t.value); emit(); }, 240);
          row.appendChild(t);
          break;
        }
        case 'range': {
          const l = document.createElement('label');
          const val = () => (item.fmt ? item.fmt(get(spec, item.key)) : get(spec, item.key)) + (item.unit || '');
          l.innerHTML = U.esc(item.label) + ' <span class="val">' + val() + '</span>';
          row.appendChild(l);
          const r = document.createElement('input');
          r.type = 'range'; r.min = item.min; r.max = item.max; r.step = item.step || 1;
          r.value = get(spec, item.key);
          r.oninput = () => {
            set(spec, item.key, parseFloat(r.value));
            l.querySelector('.val').textContent = val();
            emit();
          };
          if (item.refresh) r.onchange = () => { if (self.onStructural) self.onStructural(); };
          row.appendChild(r);
          break;
        }
        case 'seg': {
          if (item.label) label();
          const seg = document.createElement('div');
          seg.className = 'seg';
          item.options.forEach(o => {
            const b = document.createElement('button');
            b.textContent = o.label; b.type = 'button';
            if (String(get(spec, item.key)) === String(o.value)) b.classList.add('on');
            b.onclick = () => {
              set(spec, item.key, o.value);
              [...seg.children].forEach(c => c.classList.remove('on'));
              b.classList.add('on');
              if (item.refresh && self.onStructural) { emit(); self.onStructural(); return; }
              emit();
            };
            seg.appendChild(b);
          });
          row.appendChild(seg);
          break;
        }
        case 'select': {
          label();
          const s = document.createElement('select');
          item.options.forEach(o => {
            const op = document.createElement('option');
            op.value = o.value; op.textContent = o.label;
            if (String(get(spec, item.key)) === String(o.value)) op.selected = true;
            s.appendChild(op);
          });
          s.onchange = () => { set(spec, item.key, s.value); emit(); };
          row.appendChild(s);
          break;
        }
        case 'toggle': {
          row.classList.add('inline');
          const c = document.createElement('input');
          c.type = 'checkbox'; c.checked = !!get(spec, item.key);
          const l = document.createElement('label');
          l.textContent = item.label;
          l.style.margin = '0';
          c.onchange = () => {
            set(spec, item.key, c.checked);
            // also：勾上时顺带打开它依赖的开关（例如「页脚印运笔要领」需要页脚）
            if (item.also) Object.keys(item.also).forEach(k => set(spec, k, item.also[k]));
            emit();
            if (item.refresh && self.onStructural) self.onStructural();
          };
          row.appendChild(c); row.appendChild(l);
          break;
        }
        case 'color': {
          row.classList.add('inline');
          const l = document.createElement('label');
          l.textContent = item.label;
          const c = document.createElement('input');
          c.type = 'color'; c.value = get(spec, item.key) || '#000000';
          c.oninput = U.debounce(() => { set(spec, item.key, c.value); emit(); }, 120);
          row.appendChild(l); row.appendChild(c);
          break;
        }
        case 'chips': {
          if (item.label) label();
          const box = document.createElement('div');
          box.className = 'chips';
          (item.items || []).forEach(c => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = c.label;
            if (c.wide) b.classList.add('wide');
            b.onclick = () => {
              const target = item.target || 'text';
              const cur = get(spec, target) || '';
              set(spec, target, c.replace ? c.text : cur + (cur && !/\s$/.test(cur) ? (item.joiner || ' ') : '') + c.text);
              if (typeof c.setup === 'function') c.setup(spec);
              emit();
              if (item.refresh && self.onStructural) self.onStructural();
            };
            box.appendChild(b);
          });
          row.appendChild(box);
          break;
        }
        case 'note': {
          const d = document.createElement('div');
          d.className = 'hint';
          d.innerHTML = item.html || U.esc(item.text || '');
          row.appendChild(d);
          break;
        }
        case 'pair': {
          const wrap = document.createElement('div');
          wrap.className = 'pair';
          item.items.forEach(sub => {
            const d = document.createElement('div');
            d.appendChild(self.control(sub, spec, group, root));
            wrap.appendChild(d);
          });
          row.appendChild(wrap);
          break;
        }
        case 'buttons': {
          const wrap = document.createElement('div');
          wrap.className = 'seg';
          item.items.forEach(b => {
            const btn = document.createElement('button');
            btn.type = 'button'; btn.textContent = b.label;
            btn.onclick = () => b.onClick(spec, emit, () => { emit(); if (self.onStructural) self.onStructural(); });
            wrap.appendChild(btn);
          });
          row.appendChild(wrap);
          break;
        }
        case 'file': {
          label();
          const inp = document.createElement('input');
          inp.type = 'file';
          inp.accept = item.accept || '*/*';
          if (item.multiple) inp.multiple = true;
          inp.onchange = () => item.onFile(inp.files, spec, emit);
          row.appendChild(inp);
          break;
        }
        default: {
          const d = document.createElement('div');
          d.className = 'hint';
          d.textContent = '未支持的控件：' + item.type;
          row.appendChild(d);
        }
      }
      if (item.hint) {
        const h = document.createElement('div');
        h.className = 'hint';
        h.innerHTML = item.hint;
        row.appendChild(h);
      }
      if (item.role === 'area') row.dataset.role = 'area';
      return row;
    },

    pages(container, svgs, limit) {
      container.innerHTML = '';
      const n = limit ? Math.min(limit, svgs.length) : svgs.length;
      for (let i = 0; i < n; i++) {
        const d = document.createElement('div');
        d.className = 'sheet-page';
        d.innerHTML = svgs[i];
        container.appendChild(d);
      }
      if (limit && svgs.length > limit) {
        const d = document.createElement('div');
        d.className = 'viewer-empty';
        d.textContent = '预览仅显示前 ' + limit + ' 页，打印与导出包含全部 ' + svgs.length + ' 页。';
        container.appendChild(d);
      }
    },

    setZoom(v) {
      document.querySelectorAll('.sheet-page').forEach(p => {
        const svg = p.querySelector('svg');
        const mm = (svg && parseFloat(svg.getAttribute('width'))) || 210;
        p.style.width = (mm * v / 100) + 'mm';
      });
    },
  };
})(window.ZT);
