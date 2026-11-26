/* 把站点的 index.html + assets/ 拷成桌面壳的静态目录（零依赖，路径按脚本位置解析） */
const fs = require('fs');
const path = require('path');

const here = __dirname;
const site = path.resolve(here, '..', '..');   // zitie-studio/
const dist = path.resolve(here, '..', 'dist'); // desktop/dist/

function rmrf(p) {
  if (!fs.existsSync(p)) return;
  for (const name of fs.readdirSync(p)) {
    const cur = path.join(p, name);
    const st = fs.lstatSync(cur);
    if (st.isDirectory()) rmrf(cur); else fs.unlinkSync(cur);
  }
  fs.rmdirSync(p);
}

function cp(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const name of fs.readdirSync(src)) cp(path.join(src, name), path.join(dst, name));
  } else {
    fs.copyFileSync(src, dst);
  }
}

rmrf(dist);
fs.mkdirSync(dist, { recursive: true });
cp(path.join(site, 'index.html'), path.join(dist, 'index.html'));
cp(path.join(site, 'assets'), path.join(dist, 'assets'));

let bytes = 0, files = 0;
(function walk(p) {
  for (const name of fs.readdirSync(p)) {
    const cur = path.join(p, name);
    if (fs.statSync(cur).isDirectory()) walk(cur);
    else { files++; bytes += fs.statSync(cur).size; }
  }
})(dist);
console.log('dist 就绪：' + files + ' 个文件 · ' + (bytes / 1048576).toFixed(1) + 'MB → ' + dist);
