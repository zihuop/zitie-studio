/* Tauri 桌面壳桥接：浏览器里这些接口不参与，壳里把落盘与打印改走外壳 */
(function (Z) {
  const U = Z.util;
  const core = window.__TAURI__ && window.__TAURI__.core ? window.__TAURI__.core : null;
  // macOS 壳里的 WKWebView 没实现 window.print()，只能让外壳去调起系统打印面板

  Z.native = {
    shell: !!core,
    print: !!core && /Mac OS X/i.test(navigator.userAgent)
      ? (w, h) => core.invoke('print_sheet', { wMm: w, hMm: h })
      : null,

    /** 浏览器用 <a download>，壳里没有下载管理器，交给外壳写进「下载」目录 */
    save(name, blob) {
      if (!core) return false;
      const r = new FileReader();
      r.onload = () => {
        U.toast('正在写入 ' + name + ' …');
        core.invoke('save_file', { name: name, data: String(r.result).split(',')[1] || '' })
          .then(p => U.toast('已存到 ' + p, 6000))
          .catch(e => U.toast('保存失败：' + e, 6000));
      };
      r.onerror = () => U.toast('保存失败：读不出导出内容', 5000);
      r.readAsDataURL(blob);
      return true;
    },
  };
})(window.ZT);
