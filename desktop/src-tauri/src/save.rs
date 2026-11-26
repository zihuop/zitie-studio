/* 桌面版落盘：WKWebView 不处理 <a download>，导出内容交给外壳写进「下载」目录 */
use base64::Engine;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

pub(crate) fn sanitize(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .filter(|c| !matches!(c, '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|'))
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() {
        return "字帖".to_string();
    }
    trimmed.chars().take(80).collect()
}

/// 同名文件不覆盖：字帖-第1页.png → 字帖-第1页-2.png
fn unique(dir: &Path, name: &str) -> PathBuf {
    let cand = dir.join(name);
    if !cand.exists() {
        return cand;
    }
    let stem = Path::new(name)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| name.to_string());
    let ext = Path::new(name)
        .extension()
        .map(|s| format!(".{}", s.to_string_lossy()))
        .unwrap_or_default();
    for i in 2..1000 {
        let next = dir.join(format!("{stem}-{i}{ext}"));
        if !next.exists() {
            return next;
        }
    }
    cand
}

/// 导出落盘到「下载」目录（macOS 首次会弹一次系统授权）
pub(crate) fn out_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .download_dir()
        .map_err(|e| format!("找不到「下载」目录：{e}"))
}

#[tauri::command]
pub async fn save_file(app: AppHandle, name: String, data: String) -> Result<String, String> {
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data.as_bytes())
        .map_err(|e| format!("导出内容解析失败：{e}"))?;
    let file = unique(&out_dir(&app)?, &sanitize(&name));
    std::fs::write(&file, &bytes).map_err(|e| format!("写入文件失败：{e}"))?;
    Ok(file.display().to_string())
}
