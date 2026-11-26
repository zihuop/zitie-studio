#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod print;
mod save;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![print::print_sheet, save::save_file])
        .run(tauri::generate_context!())
        .expect("字帖工坊启动失败");
}
