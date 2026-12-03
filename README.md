# 字帖工坊 · 离线字帖生成器

给家里孩子练字用的字帖生成器：**完全在本机运行，不联网、不上传**。
调好参数 → 直接打印（或存 PDF）→ 也可以导出成一个单文件网页拷到任何电脑上打印。

> 本项目参照 [Z2H 字帖（z2h.cn）](https://z2h.cn/) 的字帖分类与交互设计演化而来，
> 在其基础上新增了软笔书法（碑帖临摹、集字创作）、控笔练习图案库、离线字体管理等模块，
> 并改造成纯本地运行、无构建步骤的形态。尊重原创，致谢 Z2H 项目。

内置 14 类字帖，覆盖硬笔启蒙与软笔书法临摹：

| 分组 | 字帖 | 说明 |
| --- | --- | --- |
| 硬笔启蒙 | 汉字字帖 | 一行一字：范字 → 描红 → 空白，可加拼音（拼音自己填，如 `yī èr sān`） |
| 硬笔启蒙 | 词组字帖 | 整词不拆行，词间可空一格 |
| 硬笔启蒙 | 段落字帖 | 粘贴课文/作文，稿纸式方格，也可只要空白格纸 |
| 硬笔启蒙 | 笔画字帖 | 12 个基本笔画，矢量绘制（不依赖字体），带运笔要领 |
| 拼音与英文 | 拼音字帖 / 数字字帖 / 英文字母 / 英文单词 / 英文段落 | 四线三格、斜线辅助、字母占格 |
| 硬笔启蒙 | 控笔练习 | 18 种线条图案（波浪/螺旋/锯齿…） |
| 软笔书法 | 碑帖临摹 | 16 种碑帖（楷/行/草/隶/篆/魏碑）+ 风格与要点说明、真草对照 |
| 软笔书法 | 永字八法 | 侧/勒/努/趯/策/掠/啄/磐，毛笔粗细由路径生成 |
| 软笔书法 | 碑帖图片临摹 | 导入自己拍的碑帖/范写照片，自动切格做对照页与描红页 |
| 软笔书法 | 集字创作 | 条幅/横幅/斗方/对联，竖排右起，带落款与印章位置 |

---

## 一、怎么打开

**最快的一条路：左上角搜索框**

输入内容名或直接粘一句诗，回车即出帖，然后点「打印 / 存 PDF」：

- `咏鹅`、`三字经`、`静夜思`、`春晓` → 段落字帖（一行一句、淡色原文，可直接描）
- `床前明月光` → 按诗句正文也能反查到出处
- `李白`、`王羲之`、`颜真卿` → 列出这个人所有可练的帖（诗文 / 碑帖）
- `兰亭序`、`多宝塔碑`、`曹全碑` → 碑帖临摹（自动切字体与格型）
- `声母`、`韵母`、`整体认读`、`a 四声` → 拼音字帖
- `启蒙40字`、`左右结构`、`姓名常用字` → 汉字字帖（一行一字）
- `成语`、`写景词语` → 词组字帖；`动物`、`cat`、`启蒙短句` → 英文字帖
- `波浪`、`螺旋` → 控笔练习；`春联`、`四字吉语` → 集字创作（对联会自动按 2 列排）
- 库里没有的内容（例如 `出师未捷身先死`）→ 结果最后一项是「把这句话练一遍」，任何输入都能出帖

快捷键：`⌘K` / `Ctrl+K` 聚焦，`↑` `↓` 选择，`Enter` 载入，`Esc` 关闭。
实现见 `assets/js/core/search.js`：它把 `Z.data` 各素材库拍平成一份索引（当前 149 条），
按「标题 &gt; 作者/书体 &gt; 正文」加权排序，命中后写入对应模块的 spec 并存盘、重画页面。

**推荐（字体效果完整）**

双击 `启动.command`，或在本目录执行：

```bash
node server.js          # 零依赖，仅用 Node 自带模块
```

然后浏览器访问 <http://127.0.0.1:8642>。

**也可以直接双击 `index.html`**（`file://`）
界面、排版、打印都能用，但浏览器可能拦截 `assets/fonts/` 里的字体文件与 IndexedDB，
导致：自定义字体显示成本机替代字体、导入的字体不会被记住、导出时无法内嵌字体。
要送打印店或换电脑用，请用下面的「导出离线网页」。

> 本机不需要安装任何 npm 包，也不需要构建步骤。
> 想把这份代码放进 git 仓库继续加功能：依赖、运行、打包、清缓存见第十节。

**想双击图标就用（不开终端、不开浏览器）**：见第五节，用 `desktop/` 打成 dmg / exe。

## 二、打印 / 存 PDF

1. 顶部点「打印 / 存 PDF」（会先把全部页展开，不受预览页数限制）。
2. 打印对话框里务必选 **缩放＝100% / 实际大小**，去掉「适应页面」，页边距选「无」。
   页面本身是按 mm 画的（`width="210mm"`），一旦被缩放，格子尺寸就不准了。
3. A4 以外的纸（A5 / B5 / Letter / 斗方 210×210 / 条幅 150×300）会自动写进 `@page`，
   但打印机驱动里也要手动选对应的纸张尺寸。
4. 描红颜色偏淡属正常（`范字浓淡` 可调）；想更省墨就把`格线颜色`调浅而不是加粗。

## 三、导出到本地 / 别的设备

右上角三个导出按钮，配合 **「导出嵌入字体」** 勾选框使用：

| 方式 | 产物 | 什么时候用 |
| --- | --- | --- |
| 导出离线网页 | 单个 `.html`，多页纵向排列 | **最常用**。拷 U 盘、发微信给打印店，双击即可打印，无需本目录 |
| 导出 SVG | 一个多页 `.svg` | 想在 AI / Figma / Inkscape 里再加工；矢量无损 |
| 导出 PNG | 每页一张 200dpi `.png` | 贴到 Word/PPT、发朋友圈 |

关于「导出嵌入字体」：

- **勾选**（默认）：把用到的字体整个 base64 塞进文件。换台没装字体的电脑也能印出一样的字形。
  代价是文件很大——霞鹜文楷约 25MB，导出的单页网页约 33MB。导出时会提示实际大小。
- **不勾选**：单页只有 100KB 出头，但对方电脑必须装了同款字体，否则中文会退回系统默认字体。
  本机自带的系统字体（宋体/楷体/隶书/行楷…）导出 PNG 时也可能取不到，PNG 建议保持勾选。
- 想既要小文件又要字体正确，就用「打印 / 存 PDF」，让浏览器把字体带进 PDF。

## 四、字体

`assets/fonts/` 内置 8 个字体，全部 **SIL Open Font License 1.1**，可自由分发与商用：
霞鹜文楷、马善政毛笔楷书、之芒毛笔行书、柳建毛笔草书、龙藏硬笔行楷、站酷小薇（碑刻风）、
Patrick Hand、Shadows Into Light。

左侧「字体管理」里可以：

- 看每个字体本机是否可用（内置的按文件加载状态判定，系统的按实际渲染宽度判定）。
- **导入自己的字库**（.ttf/.otf/.woff2）。想练欧体、颜体、柳体，就买/下载对应的字库导进来。
  导入的字体存在浏览器 IndexedDB 里，下次打开还在；导出时会一起 base64 内嵌。
  ⚠️ 商业字库（方正、汉仪、华文等）只可自用，别把导出的文件公开传播。

## 五、打包成桌面应用（dmg / exe）

`desktop/` 是一份 Tauri 2 外壳：把 `index.html` + `assets/` 整个打进一个原生窗口，
双击图标即用，不需要 Node、不需要浏览器、也不联网。

**macOS（本机就能出）**

```bash
cd desktop
npm install              # 只装 @tauri-apps/cli 命令行
npm run build:mac        # 约 3~6 分钟（首次编译 Rust 依赖更久）
```

产物：

- `desktop/src-tauri/target/release/bundle/dmg/ZiTieStudio_1.0.0_x64.dmg`
- `desktop/src-tauri/target/release/bundle/macos/ZiTieStudio.app`

没做开发者签名，第一次打开请右键图标 →「打开」；被 Gatekeeper 拦下时执行
`xattr -d com.apple.quarantine /Applications/ZiTieStudio.app`。

**Windows（需要一台 Windows 电脑）**

把整个目录拷过去，在 PowerShell 里跑：

```powershell
powershell -ExecutionPolicy Bypass -File desktop\build-win.ps1
```

前置三件套：Node LTS、Rust（rustup，MSVC 工具链）、VS 2022 Build Tools（勾选「使用 C++ 的桌面开发」）；
再加 WebView2 运行时（Win10/11 一般自带）。
产物是 `desktop\src-tauri\target\release\bundle\nsis\ZiTieStudio_1.0.0_x64.exe`。

### 不想用 winget：手动下载安装（推荐）

按下面顺序装，**每一步都要重开一个 PowerShell 窗口**再验证，否则 PATH 读不到。
（直链均已在 2026-11-24 实测可用；文件名里的版本号会变，以页面当前为准。）

| 顺序 | 装什么 | 直链 | 验证命令 |
| --- | --- | --- | --- |
| 1 | VS 2022 Build Tools（约 4.3 MB 引导器，实际下载 5~8 GB） | <https://aka.ms/vs/17/release/vs_buildtools.exe> | 见下方「装完必查」 |
| 2 | Rustup（约 12.8 MB） | <https://win.rustup.rs/x86_64> | `cargo -V` |
| 3 | Node LTS（MSI，约 30 MB） | <https://nodejs.org/dist/latest-v22.x/> → `node-v22.x.x-x64.msi` | `node -v`、`npm -v` |

1. **Build Tools**：双击 `vs_BuildTools.exe` → 「可选」里只勾 **使用 C++ 的桌面开发**（Desktop development with C++），
   右侧摘要确认包含 *MSVC v143 - VS 2022 C++ x64/x86 生成工具* 和 *Windows 11 SDK*（或 Windows 10 SDK）。
   其它组件（.NET、Python、CMake、单元测试）都不用勾。安装位置留默认 `C:\BuildTools` 即可。

2. **Rustup**：保存为 `rustup-init.exe` 后双击运行。它对两个问题都直接回车选默认：
   `Default host triple? [x86_64-pc-windows-msvc]`（**必须是 msvc，不要选 gnu**）、
   `Default toolchain? [stable-x86_64-pc-windows-msvc]`，最后选 `1) Proceed with installation`。
   它会自动检测上一步的 MSVC，若检测到就会继续；如果提示找不到 MSVC，说明第 1 步没装好。

3. **Node**：装 MSI 时保持默认勾选「Add to PATH」即可。
   本项目**不需要**全局安装 tauri CLI，`desktop\package.json` 里已经带了 `@tauri-apps/cli`。

**装完必查**（在一个**新**的 PowerShell 窗口里，三条都要有输出）：

```powershell
node -v          # v22.x.x 或 v24.x.x
cargo -V         # cargo 1.xx.x (xxxx 20xx-xx-xx)
rustup show      # Default host: x86_64-pc-windows-msvc / stable-x86_64-pc-windows-msvc (default)
```

`rustup show` 里若出现 `warning: toolchain ... is not installed`，补一句 `rustup default stable`。
若 `cargo -V` 报「不是内部或外部命令」，先执行 `. $env:USERPROFILE\.cargo\env.ps1` 或直接重开窗口。

再在项目根目录跑构建脚本（首次 Rust 编译 10~20 分钟，之后 2~4 分钟）：

```powershell
cd <项目目录>
powershell -ExecutionPolicy Bypass -File desktop\build-win.ps1
```

#### （可选）真要装 winget 本身

Win11 自带，先在 PowerShell 里试 `winget -v`——大概率已经有，不必再装。
确实没有时（Win10 老镜像、精简版系统），有两个办法：

- **省事**：Microsoft Store 搜「应用安装程序 / App Installer」安装，之后自动更新。
- **纯 GitHub**：<https://github.com/microsoft/winget-cli/releases/latest> 下载
  `Microsoft.DesktopAppInstaller_8wekyb3d8bbwe.msixbundle`（约 207 MB）和
  `DesktopAppInstaller_Dependencies.zip`（约 93 MB），解压后在**管理员 Windows PowerShell 5.1**
  （不是 PowerShell 7，`-LicenseFile` 参数在 7 里不可用）里执行：

  ```powershell
  cd $env:USERPROFILE\Downloads
  Add-AppxPackage -Package .\Microsoft.DesktopAppInstaller_8wekyb3d8bbwe.msixbundle `
    -DependencyPath (Get-ChildItem .\Dependencies\x64\*.appx) `
    -LicenseFile (Get-ChildItem .\*_License1.xml)
  winget -v
  ```

  `-DependencyPath` 里的 `x64` 要按 `Get-ChildItem .\Dependencies` 的实际文件夹名改（x64 / x86 / arm64），
  里面通常是 `Microsoft.VCLibs.*.Desktop.appx` + `Microsoft.WindowsAppRuntime.*.appx`；
  `*_License1.xml` 的文件名前缀是一串哈希，每个版本不同，所以用通配符匹配。
  老 Win10 报缺框架包时，参考 <https://learn.microsoft.com/troubleshoot/cpp/c-runtime-packages-desktop-bridge>。
  这样装的 winget **不会自动更新**（官方 README 明确说明），且需要系统允许侧载应用。

**发给别人试用（未签名的现实情况）**

- 安装程序是**当前用户**安装（默认 `installMode: currentUser`），不需要管理员权限。
- 首次运行 Windows 会拦：SmartScreen「Windows 已保护你的电脑」→ 点「更多信息」→「仍要运行」；
  从微信/QQ 收到的文件还要右键 → 属性 → 勾选「解除锁定」。建议打包成 zip 再传，exe 直传常被拦。
- 目标机器缺 WebView2 时安装程序会自动联网下载（Win11 自带，不会走到这步）。
  对方完全离线就把 `tauri.conf.json` 里 `webviewInstallMode` 改成 `{"type":"offlineInstaller"}`，安装包 +127MB。
- 只想免安装：把 `desktop\src-tauri\target\release\zitie-studio.exe` 单文件拷过去双击（站点和字体都在里面）。
- 只支持 Win10/11 x64；Win7/8 用不了（WebView2 不支持）。

> 在这台 Mac 上交叉编译 Windows 包要 rustup + LLVM(lld-link) + NSIS 三件套，
> Homebrew 装不齐（没有 Monterey 的 bottle，也没有 rustup），所以走 Windows 原生编译；
> 源码完全一致，产物行为也一样。

**桌面壳与浏览器的三点差异**

| | 浏览器 | 桌面壳 |
| --- | --- | --- |
| 打印 / 存 PDF | 浏览器打印预览 | 系统打印面板，纸张已按 `@page` 的 mm 尺寸设好，左下角「PDF ▾」可存成 PDF |
| 导出 SVG / PNG / 离线网页 | 进浏览器下载列表 | 直接写入「下载」文件夹（首次会弹一次系统授权） |
| 打印后面板关闭 | 浏览器自己收回 | 页面保持全部展开，直到你在面板上点「打印 / 存储为 PDF / 取消」后再回到窗口点一下，预览才收回 |

字体、内容、方案都存在壳自己的本地存储里，与浏览器那份互不影响；壳不会发起任何网络请求。

## 六、目录结构

```
.gitignore              排除 node_modules / dist / target / gen（见第十节）
index.html              页面骨架 + 全部 <script>（顺序有意义，别随意调换）
server.js               零依赖静态服务器（127.0.0.1:8642）
启动.command            macOS 双击启动
assets/css/app.css      界面样式 + @media print 打印规则
assets/css/sheet.css    纸张/预览尺寸、@page
assets/js/core/
  util.js               ZT 命名空间、模块注册表、通用小工具（esc/chars/download/toast/modal）
  native.js             桌面壳桥接（浏览器里这些接口不参与，见第五节）
  svg.js                ZT.el/rect/line、ZT.grids（各种格型）、ZT.glyph（范字/描红/双钩）
  engine.js             排版引擎：groups → lines → pages → 整页 SVG
  fonts.js              字体登记、检测、导入、导出用字节缓存
  store.js              localStorage（每个模块的设置）+ 方案（预设）
  export.js             打印 / SVG / PNG / 离线网页
  search.js             内容搜索：拍平 Z.data 建索引 + 命中后路由到对应模块（含侧栏搜索框逻辑）
  ui.js                 由 schema 声明式生成控制面板
  app.js                公共设置分区、模块切换、导出按钮、启动
assets/js/data/         字表、笔画路径、控笔图案、碑帖资料、英文素材
assets/js/modules/      每类字帖一个文件，只声明 defaults + schema + content
desktop/                Tauri 2 桌面壳（scripts/bundle-web.js 打包站点，src-tauri/ 是 Rust 外壳）
```

## 七、加一个新字帖模块

在 `assets/js/modules/` 新建一个文件，在 `index.html` 里 **放在 `core/ui.js` 之前** 引入即可
（`core/util.js` 最先、`core/app.js` 最后，中间顺序：engine → data → modules）。

```js
(function (Z) {
  const base = o => JSON.parse(JSON.stringify(Z.baseSpec(o)));   // 复用默认 spec
  Z.registerModule({
    id: 'mytest',                    // 唯一 id，用于存储与导航
    groups: '硬笔启蒙',              // 左侧分组名，新名字会自动出现在导航里
    title: '我的字帖',
    desc: '一句话说明，显示在标题下方。',
    defaults: base({ text: '一二三', grid: { type: 'mi', size: 16 } }),
    sharedSchema: true,              // false = 不要公共的纸张/格子/页眉页脚分区
    schema(spec) {                   // 控制面板：只声明参数，控件由 ui.js 生成
      return [{ legend: '内容', items: [
        { type: 'area', key: 'text', rows: 4, role: 'area' },
        { type: 'range', key: 'grid.size', label: '格子大小', min: 8, max: 60, step: 0.5, unit: 'mm' },
        { type: 'seg', key: 'grid.type', label: '格型', options: Z.gridOptions },
        { type: 'toggle', key: 'seq.stopAfterCycle', label: '行尾不重复' },
        { type: 'note', text: '提示文字。' },
      ] }];
    },
    content(spec) {                  // 二选一：
      return { groups: Z.engine.groups(spec.text, '', 'char') };  // 交给引擎按 seq 排
      // return { customLines: [{ slots: [...] }] };              // 完全自定义每行/每列
    },
  });
})(window.ZT);
```

要点：

- **控件类型**：`area / text / range / seg / select / toggle / color / chips / note / pair / buttons / file`。
  `key` 是 spec 里的路径（支持 `grid.size` 这种点号路径），改完自动存盘并重排。
  `chips` 的 `target` 指向要填充的字段，`replace:true` 表示覆盖而不是追加；
  条目可加 `setup(spec)` 顺带改别的字段（例如碑帖帖内 chips 会把「内容来源」切成自定义），
  chips 项加 `refresh:true` 表示填完要重画整个面板（内容来源这类会改变面板结构的字段）。
  `buttons` 的 `onClick(spec, emit, refresh)`：`emit` 只存盘重排，`refresh` 额外重画面板。
  任何 `emit()` 都会把面板里的文本框与 spec 同步，避免「点了字表但文本框/预览还是旧内容」。
  `seg` 加 `refresh:true` 表示这个选项会改变面板结构（切换后整块重画，如碑帖筛选）。
  `toggle` 加 `also:{'footer.show':true}` 表示勾上它时顺带打开依赖的开关（如「页脚印运笔要领」需要页脚）。
- **面板不许有「改了没反应」的开关**：`core/app.js` 每次排版后比较面板形状（`shapeOf`），
  参数一变就把失效的控件收起来、把新生效的补上（正在输入文本框时不打断）。
  共享分区（`Z.sheetSchema`）已经按这些条件自我裁剪：格型为 `none` 时不给格线粗细/补满空格/追加空白页；
  四线三格这类 `box:false` 的格型由行高与字母宽定尺寸，不给格子大小/字占格比例/字上下偏移；
  `grid.fillPage` 关掉后不再显示 `grid.extraPages`；页眉/页脚关掉后不再显示其下字段；
  引擎这一页只画了哪几种格内内容由 `Z.engine.build` 返回的 `result.modes` 决定，
  范字/描红/双钩相关控件只在真画了这种东西时才出现。
  模块自己固定住的参数用 `hideKeys` 声明（数组或 `hideKeys(spec)`），
  模块分区与共享分区里的同名字段会一起摘掉 —— 如碑帖帖「按范本自动切字体/格型」打开时隐藏
  `font.id` / `grid.type`，拼音帖把格型钉死为四线三格时隐藏 `grid.type`，
  碑帖图片没导入时隐藏整组切格与版式参数。
  `seqSchema:false` 表示每行由模块自己排（笔画、集字、碑帖图片），共享分区就不再摆范字/临摹/空格那组滑块。
  模块往页脚写提示语时只允许回收自己写进去的那句（见 `hanzi.js` 的 `autoTip`、`brush.js` 的 `autoRub`），
  不要每轮排版都覆盖或追加 `footer.note`，否则用户填的说明会被吃掉。
- **每行槽位**：`{ text, pinyin, mode, family, size, color, stroke, pattern, image, seal }`，
  `mode` 取 `model`（范字）/ `trace`（淡色描红）/ `hollow`（双钩空心）/ `blank`（空格）/ `gap`（占位不画）。
- **让引擎排页面**：`spec.seq.mode` = `line`（一行一组，按 `model/trace/blank` 循环铺满行）、
  `group`（整词不拆行）、`flow`（连续文本，`seq.indent` 段首缩进）。
- **页尾补空格**：`grid.fillPage`（默认 true）把最后一页补满；`grid.extraPages` 只在补满打开时追加整页空白格纸
  （两者都只在有格可见时出现在面板里）。成品类（集字创作）设 `fillPage:false`。
- **竖排**：`flow.dir = 'v'` 时 lines 表示"列"，从右往左，`perLine` 变成列数。
- **加一种格型**：在 `core/svg.js` 的 `ZT.grids` 里加一项
  `{ label, box, rowLine?, draw(x, y, w, h, o) }`，`box:true` 表示格子是 `size×size` 的方块，
  `rowLine:true` 表示按整行绘制（四线三格、横线）。加完自动出现在所有格型下拉里。
  `draw` 收到的 `o` 是 `{ color, dashColor, w, dashSize, dash }`：实线用 `color`、虚线用 `dashColor`
  （`dash:true` 只是标记，不是颜色）。会不会画虚线由 `Z.gridHasDash` 跑一遍 `draw` 自动检测，
  有虚线才在面板里多出一个「虚线」颜色选择。
- **加一批字表/碑帖资料**：往 `assets/js/data/` 对应文件里的数组追加一条记录即可，
  字帖模块用 `chips` 直接引用（`{ name, chars }` / `{ name, text }`）。
  如果希望它同时能被左上角搜索框搜到，在 `core/search.js` 的 `build()` 里加一行 `add(类别, 名称, 正文, 模块id, 写入spec的函数)`。

## 八、已知边界

- **离线版没有"汉字→拼音"词典**，拼音要自己在`拼音内容`里填（空格隔开、与字一一对应）。
- **没有笔顺分步图**。笔画形状是按控制点手绘的矢量路径（与字体无关，任何机器打印一致），
  但真正的笔顺动画/逐笔拆解需要外部笔顺数据库（如 makemeahanzi，许可需自行确认），列入待办。
- 碑帖临摹用的是字体渲染的范字，不是原帖扫描；想要原帖效果请用「碑帖图片临摹」导入照片。
- 导入的碑帖图片只在内存里，刷新就没了（防止塞爆本地存储）；需要复用请保存方案并重新导入。
- 繁体、日文字形依赖字体本身是否包含该字形。

## 九、隐私与版权

- 全程无网络请求：所有页面在本机生成，输入的字、导入的图片不会离开这台电脑。
- 界面文案、碑帖风格说明、字表编排均为原创；碑帖原文用的是公共领域的古诗文。
- 内置字体全部 OFL；系统字体与自行导入的字库请自行确认使用范围。

## 十、作为源码仓库维护（依赖 / 运行 / 打包）

前端是零构建的原生 JS，桌面壳才需要装依赖。仓库里只放「删了就得重写」的东西，
其余全部由命令生成，已写进 `.gitignore`。

### 目录里该有什么

| 内容 | 进仓库 | 怎么再来 / 为什么要排除 |
| --- | --- | --- |
| `index.html`、`assets/`、`server.js`、`启动.command` | ✅ | 就是源码（50MB 几乎全在 `assets/fonts/` 的 8 个 ttf） |
| `desktop/package.json`、`package-lock.json`、`scripts/`、`build-win.ps1` | ✅ | lock 文件保证别人装到同一个 CLI 版本 |
| `desktop/src-tauri/` 的 `Cargo.toml`、`Cargo.lock`、`build.rs`、`tauri.conf.json`、`src/`、`capabilities/`、`icons/` | ✅ | Rust 侧源码与图标 |
| `desktop/node_modules/` | ❌ | `cd desktop && npm install` 重建（约 17MB）。**跨平台不能复用**：里面是 `@tauri-apps/cli` 的平台原生二进制，Mac 上拷给 Windows 会 `ERR_DLOPEN_FAILED` |
| `desktop/dist/` | ❌ | `npm run bundle` 重建；每次 `dev` / `build` 前脚本会自动重做，拷过去也是白拷 |
| `desktop/src-tauri/target/` | ❌ | cargo 编译缓存，本机 2.5GB，是仓库体积膨胀的元凶 |
| `desktop/src-tauri/gen/` | ❌ | `tauri-build` 生成的权限 schema |

一条命令把缓存清干净（源码不受影响，产物会一起删掉，需要先用 `cp` 把 dmg/exe 挪出去）：

```bash
rm -rf desktop/node_modules desktop/dist desktop/src-tauri/target desktop/src-tauri/gen
find . -name .DS_Store -delete
du -sh .            # 约 56M
```

### 装依赖

```bash
# 站点本身：什么都不用装（Node 只是用来起静态服务器）
node -v                  # 有 Node 即可，版本不限；不联网

# 桌面壳：只在要打包/调试壳时才装
xcode-select --install   # macOS 需要的 clang 工具链（Windows 见第五节三件套）
cd desktop && npm install
cargo -V && rustc -V     # 确认 Rust 就位
```

### 运行

| 想干什么 | 命令 |
| --- | --- |
| 日常用 / 功能最全（字体、IndexedDB 都正常） | `node server.js` → 浏览器开 <http://127.0.0.1:8642>（mac 可直接双击 `启动.command`） |
| 临时看一眼 | 双击 `index.html`（`file://` 下字体与本地存储可能受限，见第一节） |
| 改前端时热重载 | 起 `node server.js`，再 `cd desktop && npm run dev` |
| 只重生成壳的静态目录 | `cd desktop && npm run bundle` |

改完自查：`node server.js` 打开页面，把改到的模块点一遍（左侧菜单 + 顶部公共设置 + 导出按钮），
再 `cd desktop && npm run dev` 确认壳里行为一致。

### 打包

```bash
cd desktop
npm install
npm run build:mac    # dmg + .app（产物见第五节路径）
npm run build:win    # 在 Windows 上跑，出 NSIS exe；等价于 powershell -File desktop\build-win.ps1
```

产物一律在 `desktop/src-tauri/target/release/bundle/` 下，`target/` 已被忽略，不会误提交。
编译失败先看最后 20 行：`link.exe not found` = 缺 C++ 工具链；`ERR_DLOPEN_FAILED` = 混用了别平台的 `node_modules`。

### 上传到 git

```bash
cd zitie-studio
git init -b main
git add .
git status --short          # 提交前确认没有 node_modules / target / dist / 安装包
git commit -m "字帖工坊：14 类字帖 + 桌面壳"
git remote add origin <你的仓库地址>
git push -u origin main
```

公开仓库前建议补两件事：

1. `assets/fonts/` 里 8 个字体是 SIL OFL 1.1，许可要求分发字体时附带许可证副本 ——
   从各自上游仓库（Google Fonts / lxgw/LxgwWenKai）各取一份 `OFL.txt` 放进 `assets/fonts/licenses/`，
   并在第四节表格里标上作者与来源。
2. 确认没有把私人内容写进 `assets/js/data/`（自定义字表、导入的碑帖图片都不在这里，它们只存在浏览器本地）。

后续加功能的落点见第六、七节：新模块 = `assets/js/modules/` 加一个文件 + `index.html` 加一行 `<script>`；
要能被搜索框搜到，再在 `assets/js/core/search.js` 的 `build()` 里登记一条。

