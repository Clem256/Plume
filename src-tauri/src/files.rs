use std::ffi::OsStr;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

pub const MAX_FILE_SIZE: u64 = 10 * 1024 * 1024;
pub const DEFAULT_NAME: &str = "sans-titre.md";

fn io_message(verb: &str, err: &io::Error) -> String {
    let reason = match err.kind() {
        io::ErrorKind::NotFound => "fichier ou dossier introuvable".to_string(),
        io::ErrorKind::PermissionDenied => "permission refusée".to_string(),
        io::ErrorKind::StorageFull => "espace disque insuffisant".to_string(),
        _ => format!("erreur système ({err})"),
    };
    format!("Impossible de {verb} le fichier : {reason}.")
}

pub fn read_markdown_file(path: &Path) -> Result<String, String> {
    read_markdown_file_with_limit(path, MAX_FILE_SIZE)
}

pub fn read_markdown_file_with_limit(path: &Path, max_size: u64) -> Result<String, String> {
    let meta = fs::metadata(path).map_err(|e| io_message("ouvrir", &e))?;
    if !meta.is_file() {
        return Err("Impossible d'ouvrir ce chemin : ce n'est pas un fichier.".into());
    }
    if meta.len() > max_size {
        return Err(format!(
            "Ce fichier est trop volumineux ({} Mo) : Plume ouvre les documents jusqu'à {} Mo.",
            meta.len() / (1024 * 1024),
            max_size / (1024 * 1024)
        ));
    }
    let bytes = fs::read(path).map_err(|e| io_message("lire", &e))?;
    let text = String::from_utf8(bytes)
        .map_err(|_| "Ce fichier n'est pas un texte UTF-8 valide : il ne peut pas être ouvert.".to_string())?;
    Ok(text.strip_prefix('\u{feff}').map(str::to_owned).unwrap_or(text))
}

pub fn write_text_file(path: &Path, content: &str) -> Result<(), String> {
    fs::write(path, content).map_err(|e| io_message("enregistrer", &e))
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