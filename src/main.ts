import "./styles.css";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import * as api from "./api";

const DEFAULT_NAME = "sans-titre.md";
const OPEN_REQUESTED_EVENT = "plume://open-requested";

type Mode = "edit" | "preview";
type Choice = "save" | "discard" | "cancel";

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Élément #${id} introuvable`);
  return node as T;
}

const textarea = el<HTMLTextAreaElement>("markdown-input");
const preview = el<HTMLElement>("markdown-preview");
const canvas = el<HTMLElement>("canvas");
const main = el<HTMLElement>("main");
const tabEdit = el<HTMLButtonElement>("tab-editer");
const tabPreview = el<HTMLButtonElement>("tab-apercu");
const panelEdit = el<HTMLElement>("panel-editer");
const panelPreview = el<HTMLElement>("panel-apercu");
const filenameEl = el<HTMLElement>("doc-filename");
const dotEl = el<HTMLElement>("unsaved-dot");
const statusEl = el<HTMLElement>("save-status");
const banner = el<HTMLElement>("error-banner");
const bannerText = el<HTMLElement>("error-text");
const dialogRoot = el<HTMLElement>("dialog-root");
const dialogTitle = el<HTMLElement>("dialog-title");
const dialogBody = el<HTMLElement>("dialog-body");
const btnDiscard = el<HTMLButtonElement>("btn-discard");
const btnCancel = el<HTMLButtonElement>("btn-cancel");
const btnConfirmSave = el<HTMLButtonElement>("btn-confirm-save");
const appRoot = el<HTMLElement>("app");
const statPos = el<HTMLElement>("stat-pos");
const statCount = el<HTMLElement>("stat-count");
const btnTheme = el<HTMLButtonElement>("btn-theme");
const themeIcon = document.getElementById("theme-icon") as unknown as SVGUseElement;

const appWindow = getCurrentWindow();

const doc = {
  name: DEFAULT_NAME,
  hasFile: false,
  savedContent: "",
  mode: "edit" as Mode,
};

let dialogOpen = false;
let busy = false;
let renderSeq = 0;

const isDirty = () => textarea.value !== doc.savedContent;

function refreshStatus(): void {
  const dirty = isDirty();
  filenameEl.textContent = doc.name;
  dotEl.hidden = !dirty;
  statusEl.textContent = dirty ? "Non enregistré" : doc.hasFile ? "Enregistré" : "Nouveau";
  statusEl.dataset.state = dirty ? "dirty" : doc.hasFile ? "saved" : "new";
  panelEdit.classList.toggle("is-empty", textarea.value === "");
  void appWindow.setTitle(`${dirty ? "• " : ""}${doc.name} — Plume`).catch(() => {});
  scheduleStats();
}

/* ── Barre d'état : position du curseur et compteurs ── */

let statsQueued = false;

function scheduleStats(): void {
  if (statsQueued) return;
  statsQueued = true;
  requestAnimationFrame(() => {
    statsQueued = false;
    const text = textarea.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const minutes = Math.ceil(words / 220);
    const plural = (n: number, w: string) => `${n.toLocaleString("fr-FR")} ${w}${n > 1 ? "s" : ""}`;
    statCount.textContent =
      `${plural(words, "mot")} · ${plural(chars, "caractère")}` + (words > 0 ? ` · ~${minutes} min` : "");

    const pos = textarea.selectionStart;
    const before = text.slice(0, pos);
    const line = before.split("\n").length;
    const col = pos - (before.lastIndexOf("\n") + 1) + 1;
    statPos.textContent = `Ln ${line}, Col ${col}`;
  });
}

/* ── Thème clair / sombre (suit le système tant que l'utilisateur n'a pas choisi) ── */

function applyTheme(theme: "light" | "dark"): void {
  document.documentElement.dataset.theme = theme;
  themeIcon.setAttribute("href", theme === "dark" ? "#i-sun" : "#i-moon");
}

function storedTheme(): string | null {
  try {
    return localStorage.getItem("plume-theme");
  } catch {
    return null;
  }
}

btnTheme.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem("plume-theme", next);
  } catch {
    /* stockage indisponible : le choix vaut pour cette session */
  }
});

const systemDark = matchMedia("(prefers-color-scheme: dark)");
systemDark.addEventListener("change", (e) => {
  if (!storedTheme()) applyTheme(e.matches ? "dark" : "light");
});
applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function showError(error: unknown): void {
  bannerText.textContent = typeof error === "string" ? error : String(error);
  banner.hidden = false;
}

function hideError(): void {
  banner.hidden = true;
}

async function renderPreview(): Promise<void> {
  const seq = ++renderSeq;
  try {
    const html = await api.renderMarkdown(textarea.value);
    if (seq === renderSeq && doc.mode === "preview") {
      preview.innerHTML = html;
    }
  } catch (e) {
    showError(e);
  }
}

function switchMode(mode: Mode): void {
  doc.mode = mode;
  const edit = mode === "edit";
  tabEdit.setAttribute("aria-selected", String(edit));
  tabEdit.tabIndex = edit ? 0 : -1;
  tabPreview.setAttribute("aria-selected", String(!edit));
  tabPreview.tabIndex = edit ? -1 : 0;
  panelEdit.hidden = !edit;
  panelPreview.hidden = edit;
  canvas.classList.toggle("is-edit", edit);
  appRoot.dataset.mode = mode;
  if (edit) {
    textarea.focus();
  } else {
    main.scrollTop = 0;
    void renderPreview();
  }
}


function setDocument(name: string, content: string, hasFile: boolean): void {
  doc.name = name;
  doc.hasFile = hasFile;
  doc.savedContent = content;
  textarea.value = content;
  textarea.scrollTop = 0;
  textarea.setSelectionRange(0, 0);
  hideError();
  switchMode(hasFile ? "preview" : "edit");
  refreshStatus();
}

async function save(forceDialog = false): Promise<boolean> {
  const content = textarea.value;
  try {
    const name = forceDialog ? await api.saveDocumentAs(content) : await api.saveDocument(content);
    if (name === null) return false; // annulé
    doc.name = name;
    doc.hasFile = true;
    doc.savedContent = content;
    hideError();
    refreshStatus();
    return true;
  } catch (e) {
    showError(e);
    return false;
  }
}


function askUnsaved(kind: "close" | "continue"): Promise<Choice> {
  return new Promise((resolve) => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogTitle.textContent =
        kind === "close"
            ? "Enregistrer les modifications avant de fermer ?"
            : "Enregistrer les modifications avant de continuer ?";
    dialogBody.textContent = `Le document « ${doc.name} » contient des modifications non enregistrées qui seront perdues.`;
    btnDiscard.textContent = kind === "close" ? "Fermer sans enregistrer" : "Ne pas enregistrer";

    const buttons = [btnDiscard, btnCancel, btnConfirmSave];

    const finish = (choice: Choice) => {
      dialogOpen = false;
      dialogRoot.hidden = true;
      dialogRoot.removeEventListener("keydown", onKey);
      btnDiscard.onclick = btnCancel.onclick = btnConfirmSave.onclick = null;
      previouslyFocused?.focus();
      resolve(choice);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        finish("cancel");
      } else if (e.key === "Tab") {
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length;
        e.preventDefault();
        buttons[next].focus();
      }
    };

    btnDiscard.onclick = () => finish("discard");
    btnCancel.onclick = () => finish("cancel");
    btnConfirmSave.onclick = () => finish("save");
    dialogRoot.addEventListener("keydown", onKey);

    dialogOpen = true;
    dialogRoot.hidden = false;
    btnConfirmSave.focus();
  });
}

/** true si on peut poursuivre (rien à perdre, enregistré, ou abandon explicite). */
async function guardUnsaved(kind: "close" | "continue"): Promise<boolean> {
  if (!isDirty()) return true;
  const choice = await askUnsaved(kind);
  if (choice === "cancel") return false;
  if (choice === "discard") return true;
  return save();
}


async function guarded(action: () => Promise<void>): Promise<void> {
  if (busy || dialogOpen) return;
  busy = true;
  try {
    await action();
  } catch (e) {
    showError(e);
  } finally {
    busy = false;
  }
}

const actionNew = () =>
    guarded(async () => {
      if (!(await guardUnsaved("continue"))) return;
      await api.newDocument();
      setDocument(DEFAULT_NAME, "", false);
    });

const actionOpen = () =>
    guarded(async () => {
      if (!(await guardUnsaved("continue"))) return;
      const opened = await api.openFileDialog();
      if (opened) setDocument(opened.name, opened.content, true);
    });

const actionOpenPending = (withGuard: boolean) =>
    guarded(async () => {
      if (withGuard && !(await guardUnsaved("continue"))) return;
      const opened = await api.takePendingFile();
      if (opened) setDocument(opened.name, opened.content, true);
    });

const actionSave = () => guarded(async () => void (await save(false)));
const actionSaveAs = () => guarded(async () => void (await save(true)));

el("btn-new").addEventListener("click", () => void actionNew());
el("btn-open").addEventListener("click", () => void actionOpen());
el("btn-save").addEventListener("click", () => void actionSave());
el("btn-save-as").addEventListener("click", () => void actionSaveAs());
el("btn-dismiss-error").addEventListener("click", hideError);

textarea.addEventListener("input", refreshStatus);
for (const ev of ["keyup", "click", "select"] as const) textarea.addEventListener(ev, scheduleStats);

tabEdit.addEventListener("click", () => switchMode("edit"));
tabPreview.addEventListener("click", () => switchMode("preview"));
for (const tab of [tabEdit, tabPreview]) {
  tab.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const target = doc.mode === "edit" ? tabPreview : tabEdit;
      switchMode(doc.mode === "edit" ? "preview" : "edit");
      target.focus();
    }
  });
}

main.addEventListener("click", (e) => {
  if (doc.mode === "edit" && e.target === main) textarea.focus();
});

function onPreviewLink(e: MouseEvent): void {
  const link = (e.target as Element).closest("a");
  if (!link) return;
  e.preventDefault();
  const href = link.getAttribute("href") ?? "";
  if (/^(https?:|mailto:)/i.test(href)) {
    api.openExternal(href).catch(showError);
  }
}
preview.addEventListener("click", onPreviewLink);
preview.addEventListener("auxclick", onPreviewLink);

document.addEventListener("keydown", (e) => {
  if (dialogOpen || !(e.ctrlKey || e.metaKey)) return;
  const key = e.key.toLowerCase();
  if (key === "s") {
    e.preventDefault();
    void (e.shiftKey ? actionSaveAs() : actionSave());
  } else if (key === "n") {
    e.preventDefault();
    void actionNew();
  } else if (key === "o") {
    e.preventDefault();
    void actionOpen();
  }
});

void appWindow.onCloseRequested(async (event) => {
  event.preventDefault();
  if (dialogOpen) return;
  if (await guardUnsaved("close")) await appWindow.destroy();
});

void listen(OPEN_REQUESTED_EVENT, () => void actionOpenPending(true));

setDocument(DEFAULT_NAME, "", false);
void actionOpenPending(false);
textarea.focus();
