use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};

use serde::Serialize;
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

use crate::{files, markdown};

#[derive(Default)]
pub struct AppState {
    pub current: Mutex<Option<PathBuf>>,
    pub pending: Mutex<Option<PathBuf>>,
}

impl AppState {
    pub fn with_pending(path: Option<PathBuf>) -> Self {
        Self {
            current: Mutex::new(None),
            pending: Mutex::new(path),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OpenedDocument {
    pub name: String,
    pub content: String,
}

fn lock<T>(mutex: &Mutex<T>) -> Result<MutexGuard<'_, T>, String> {
    mutex
        .lock()
        .map_err(|_| "Erreur interne : état de l'application indisponible.".to_string())
}

fn open_path(state: &AppState, path: PathBuf) -> Result<OpenedDocument, String> {
    let content = files::read_markdown_file(&path)?;
    let name = files::display_name(&path);
    *lock(&state.current)? = Some(path);
    Ok(OpenedDocument { name, content })
}

fn save_as_impl(
    app: &AppHandle,
    state: &AppState,
    content: &str,
) -> Result<Option<String>, String> {
    let current = lock(&state.current)?.clone();

    let mut dialog = app
        .dialog()
        .file()
        .set_title("Enregistrer sous")
        .add_filter("Markdown", &["md", "markdown"]);
    match &current {
        Some(path) => {
            if let Some(dir) = path.parent() {
                dialog = dialog.set_directory(dir);
            }
            dialog = dialog.set_file_name(files::display_name(path));
        }
        None => dialog = dialog.set_file_name(files::DEFAULT_NAME),
    }

    let Some(picked) = dialog.blocking_save_file() else {
        return Ok(None);
    };
    let path = files::with_default_extension(picked.into_path().map_err(|e| e.to_string())?);
    files::write_text_file(&path, content)?;
    let name = files::display_name(&path);
    *lock(&state.current)? = Some(path);
    Ok(Some(name))
}

#[tauri::command]
pub async fn render_markdown(markdown: String) -> String {
    markdown::render(&markdown)
}

#[tauri::command]
pub async fn take_pending_file(
    state: State<'_, AppState>,
) -> Result<Option<OpenedDocument>, String> {
    let pending = lock(&state.pending)?.take();
    match pending {
        None => Ok(None),
        Some(path) => open_path(state.inner(), path).map(Some),
    }
}

#[tauri::command]
pub async fn open_file_dialog(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Option<OpenedDocument>, String> {
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Ouvrir un document Markdown")
        .add_filter("Markdown", &["md", "markdown"])
        .add_filter("Texte brut", &["txt"])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    open_path(state.inner(), path).map(Some)
}

#[tauri::command]
pub fn new_document(state: State<'_, AppState>) -> Result<(), String> {
    *lock(&state.current)? = None;
    Ok(())
}

#[tauri::command]
pub async fn save_document(
    app: AppHandle,
    state: State<'_, AppState>,
    content: String,
) -> Result<Option<String>, String> {
    let current = lock(&state.current)?.clone();
    match current {
        Some(path) => {
            files::write_text_file(&path, &content)?;
            Ok(Some(files::display_name(&path)))
        }
        None => save_as_impl(&app, state.inner(), &content),
    }
}

#[tauri::command]
pub async fn save_document_as(
    app: AppHandle,
    state: State<'_, AppState>,
    content: String,
) -> Result<Option<String>, String> {
    save_as_impl(&app, state.inner(), &content)
}

#[tauri::command]
pub fn open_external(app: AppHandle, url: String) -> Result<(), String> {
    if !markdown::is_safe_external_url(&url) {
        return Err("Ce type de lien ne peut pas être ouvert.".to_string());
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| format!("Impossible d'ouvrir le lien : {e}"))
}
