use std::ffi::OsStr;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

pub const MAX_FILE_SIZE: u64 = 10 * 1024 * 1024;
pub const DEFAULT_NAME: &str = "untitled.md";

fn io_message(verb: &str, err: &io::Error) -> String {
    let reason = match err.kind() {
        io::ErrorKind::NotFound => "file or folder not found".to_string(),
        io::ErrorKind::PermissionDenied => "permission denied".to_string(),
        io::ErrorKind::StorageFull => "not enough disk space".to_string(),
        _ => format!("system error ({err})"),
    };
    format!("Unable to {verb} the file: {reason}.")
}

pub fn read_markdown_file(path: &Path) -> Result<String, String> {
    read_markdown_file_with_limit(path, MAX_FILE_SIZE)
}

pub fn read_markdown_file_with_limit(path: &Path, max_size: u64) -> Result<String, String> {
    let meta = fs::metadata(path).map_err(|e| io_message("open", &e))?;
    if !meta.is_file() {
        return Err("Unable to open this path: it is not a file.".into());
    }
    if meta.len() > max_size {
        return Err(format!(
            "This file is too large ({} MB): Plume opens documents up to {} MB.",
            meta.len() / (1024 * 1024),
            max_size / (1024 * 1024)
        ));
    }
    let bytes = fs::read(path).map_err(|e| io_message("read", &e))?;
    let text = String::from_utf8(bytes)
        .map_err(|_| "This file is not valid UTF-8 text: it cannot be opened.".to_string())?;
    Ok(text.strip_prefix('\u{feff}').map(str::to_owned).unwrap_or(text))
}

pub fn write_text_file(path: &Path, content: &str) -> Result<(), String> {
    fs::write(path, content).map_err(|e| io_message("save", &e))
}

pub fn with_default_extension(mut path: PathBuf) -> PathBuf {
    if path.extension().is_none() {
        path.set_extension("md");
    }
    path
}

pub fn display_name(path: &Path) -> String {
    path.file_name()
        .map(OsStr::to_string_lossy)
        .map(|n| n.into_owned())
        .unwrap_or_else(|| DEFAULT_NAME.to_string())
}

pub fn path_from_args<I, S>(args: I) -> Option<PathBuf>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let arg = args.into_iter().find(|a| {
        let s: &str = a.as_ref();
        !s.is_empty() && !s.starts_with('-')
    })?;
    let arg: &str = arg.as_ref();
    if arg.starts_with("file://") {
        url::Url::parse(arg).ok()?.to_file_path().ok()
    } else {
        Some(PathBuf::from(arg))
    }
}