import { invoke } from "@tauri-apps/api/core";

export interface OpenedDocument {
    name: string;
    content: string;
}

export const renderMarkdown = (markdown: string) =>
    invoke<string>("render_markdown", { markdown });

export const takePendingFile = () =>
    invoke<OpenedDocument | null>("take_pending_file");

export const openFileDialog = () =>
    invoke<OpenedDocument | null>("open_file_dialog");

export const newDocument = () => invoke<void>("new_document");

export const saveDocument = (content: string) =>
    invoke<string | null>("save_document", { content });

export const saveDocumentAs = (content: string) =>
    invoke<string | null>("save_document_as", { content });

export const openExternal = (url: string) =>
    invoke<void>("open_external", { url });
