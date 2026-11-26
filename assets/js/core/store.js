/* 状态持久化 + 方案（预设）管理 */
(function (Z) {
  const NS = 'zitie-studio:';
  let available = true;
  try { localStorage.setItem(NS + 'test', '1'); localStorage.removeItem(NS + 'test'); }
  catch (e) { available = false; }

  Z.store = {
    available: available,

    get(key, def) {
      if (!available) return def;
      try {
        const raw = localStorage.getItem(NS + key);
        return raw ? JSON.parse(raw) : def;
      } catch (e) { return def; }
    },
    set(key, val) {
      if (!available) return;
      try { localStorage.setItem(NS + key, JSON.stringify(val)); } catch (e) {}
    },
    remove(key) { if (available) try { localStorage.removeItem(NS + key); } catch (e) {} },

    saveSpec(moduleId, spec) { this.set('spec:' + moduleId, spec); },
    loadSpec(moduleId) { return this.get('spec:' + moduleId, null); },

    presets() { return this.get('presets', []); },
    addPreset(p) {
      const list = this.presets();
      p.at = Date.now();
      list.unshift(p);
      this.set('presets', list.slice(0, 60));
      return list;
    },
    dropPreset(i) {
      const list = this.presets();
      list.splice(i, 1);
      this.set('presets', list);
      return list;
    },
  };
})(window.ZT);
