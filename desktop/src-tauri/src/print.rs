/* macOS：调起系统打印面板。内核会按 @page 的毫米尺寸分页，面板里的「PDF」可直接存成 PDF。 */
use tauri::WebviewWindow;

#[tauri::command]
pub async fn print_sheet(window: WebviewWindow, w_mm: f64, h_mm: f64) -> Result<(), String> {
    open_panel(window, w_mm, h_mm)
}

#[cfg(target_os = "macos")]
fn open_panel(window: WebviewWindow, w_mm: f64, h_mm: f64) -> Result<(), String> {
    let (tx, rx) = std::sync::mpsc::channel::<Result<(), String>>();
    window
        .with_webview(move |wv| {
            let _ = tx.send(unsafe { show(wv.inner(), w_mm, h_mm) });
        })
        .map_err(|e| format!("无法访问渲染内核：{e}"))?;
    rx.recv_timeout(std::time::Duration::from_secs(15))
        .map_err(|e| format!("打印面板未能打开：{e}"))?
}

#[cfg(target_os = "macos")]
unsafe fn show(raw: *mut std::ffi::c_void, w_mm: f64, h_mm: f64) -> Result<(), String> {
    use objc2_app_kit::NSPrintInfo;
    use objc2_foundation::NSSize;
    use objc2_web_kit::WKWebView;

    let view: &WKWebView = &*(raw as *const WKWebView);
    let pt = |mm: f64| mm * 72.0 / 25.4;
    let info = NSPrintInfo::sharedPrintInfo();
    info.setPaperSize(NSSize {
        width: pt(w_mm),
        height: pt(h_mm),
    });
    info.setTopMargin(0.0);
    info.setLeftMargin(0.0);
    info.setBottomMargin(0.0);
    info.setRightMargin(0.0);
    info.setHorizontallyCentered(false);
    info.setVerticallyCentered(false);

    let op = view.printOperationWithPrintInfo(&info);
    op.setCanSpawnSeparateThread(true);
    let Some(ns) = view.window() else {
        return Err("找不到应用窗口".to_string());
    };
    op.runOperationModalForWindow_delegate_didRunSelector_contextInfo(
        &ns,
        None,
        None,
        std::ptr::null_mut(),
    );
    Ok(())
}

#[cfg(not(target_os = "macos"))]
fn open_panel(_window: WebviewWindow, _w_mm: f64, _h_mm: f64) -> Result<(), String> {
    Err("本机内核自带打印对话框".to_string())
}
