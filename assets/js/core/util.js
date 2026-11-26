/* 通用工具 */
window.ZT = window.ZT || {};

/* 模块注册表：必须先于各 modules/*.js 存在 */
ZT.modules = [];
ZT.registerModule = function (m) {
  m.groups = m.groups || '硬笔启蒙';
  ZT.modules.push(m);
};

ZT.util = {
  /** 保留两位小数，避免 SVG 出现超长数字 */
  n(v){ return Math.round(v * 100) / 100; },

  esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  },

  clamp(v, a, b){ return Math.min(b, Math.max(a, v)); },

  /** 按码位切分，避免拆坏 emoji / 增补汉字 */
  chars(text){
    const out = [];
    for (const ch of String(text || '')) out.push(ch);
    return out;
  },

  /** 属性拼接：跳过 undefined / null / false */
  attrs(o){
    let s = '';
    for (const k in o) {
      const v = o[k];
      if (v === undefined || v === null || v === false) continue;
      s += ' ' + k + '="' + (typeof v === 'number' ? ZT.util.n(v) : ZT.util.esc(v)) + '"';
    }
    return s;
  },

  debounce(fn, ms){
    let t;
    return function(){
      const a = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(self, a), ms || 220);
    };
  },

  /** 把字符串安全地塞进 svg 文本节点 */
  isSpace(ch){ return ch === ' ' || ch === '\t' || ch === '　'; },

  /** 判断是否为标点（用于字帖里"标点占格"处理与不描红） */
  isPunct(ch){
    return /[，。、；：？！…—～·．＂＇（）《》〔〕【】“”‘’,.;:?!'"()\[\]{}\-–]/.test(ch);
  },

  /** 竖排时不需要占格的标点简化 */
  isLightPunct(ch){ return /[，。、；：！？]/.test(ch); },

  download(filename, blob){
    if (ZT.native && ZT.native.save(filename, blob)) return;   // 桌面壳里没有下载管理器，走外壳落盘
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 800);
  },

  toast(msg, ms){
    const el = document.getElementById('toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(ZT.util._tt);
    ZT.util._tt = setTimeout(() => { el.hidden = true; }, ms || 2200);
  },

  bufferToBase64(buf){
    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  },

  /** 简易模板弹窗 */
  modal(title, sub, bodyHTML){
    const mask = document.getElementById('modal-mask');
    const m = document.getElementById('modal');
    m.innerHTML = '<button class="btn sm ghost modal-close">关闭</button><h2>' + ZT.util.esc(title) + '</h2>' +
      (sub ? '<p class="sub">' + sub + '</p>' : '') + bodyHTML;
    mask.hidden = false;
    m.querySelector('.modal-close').onclick = () => { mask.hidden = true; };
    mask.onclick = e => { if (e.target === mask) mask.hidden = true; };
    return m;
  },
};
