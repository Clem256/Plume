mod commands;
mod files;
mod markdown;

use commands::AppState;
use tauri::{Emitter, Manager};

const OPEN_REQUESTED_EVENT: &str = "plume://open-requested";

pub fn run() {
    let initial = files::path_from_args(
        std::env::args_os()
            .skip(1)
            .map(|a| a.to_string_lossy().into_owned()),
    );

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            if let Some(path) = files::path_from_args(argv.iter().skip(1)) {
                if let Ok(mut pending) = app.state::<AppState>().pending.lock() {
                    *pending = Some(path);
                }
                let _ = app.emit(OPEN_REQUESTED_EVENT, ());
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(AppState::with_pending(initial))
        .invoke_handler(tauri::generate_handler![
            commands::render_markdown,
            commands::take_pending_file,
            commands::open_file_dialog,
            commands::new_document,
            commands::save_document,
            commands::save_document_as,
            commands::open_external,
        ])
        .run(tauri::generate_context!())
        .expect("erreur au lancement de Plume");
}
