const state = {
  allLogs: [],
  selectedFileName: null,
  requestId: 0,
};

const elements = {};
const THEME_STORAGE_KEY = "log-monitor-theme";

function getSystemTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme, persist = false) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  if (persist) localStorage.setItem(THEME_STORAGE_KEY, theme);

  elements.themeIcon.textContent = isDark ? "☀" : "☾";
  elements.themeLabel.textContent = isDark ? "Claro" : "Escuro";
  elements.themeToggle.setAttribute("aria-label", isDark ? "Usar tema claro" : "Usar tema escuro");
  elements.themeToggle.setAttribute("aria-pressed", String(isDark));
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const initialTheme = savedTheme === "dark" || savedTheme === "light" ? savedTheme : getSystemTheme();
  applyTheme(initialTheme);
  elements.themeToggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    applyTheme(nextTheme, true);
  });

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  mediaQuery.addEventListener("change", () => {
    if (!localStorage.getItem(THEME_STORAGE_KEY)) applyTheme(getSystemTheme());
  });
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(dateString));
}

function setConnectionStatus(label, status) {
  elements.statusLabel.textContent = label;
  const statusClasses = {
    online: ["bg-emerald-500", "dark:bg-emerald-300", "shadow-[0_0_0_4px_rgba(105,214,174,0.1)]"],
    error: ["bg-red-500", "dark:bg-red-400", "shadow-[0_0_0_4px_rgba(242,121,121,0.1)]"],
    default: ["bg-amber-400", "dark:bg-amber-300", "shadow-[0_0_0_4px_rgba(243,191,112,0.1)]"],
  };
  elements.statusDot.className = ["h-2", "w-2", "rounded-full", ...(statusClasses[status] || statusClasses.default)].join(" ");
}

function setContentState(stateName) {
  elements.contentEmpty.hidden = stateName !== "empty";
  elements.contentLoading.hidden = stateName !== "loading";
  elements.contentError.hidden = stateName !== "error";
  elements.logContent.hidden = stateName !== "content";
}

function renderLogList() {
  const query = elements.searchInput.value.trim().toLocaleLowerCase();
  const visibleLogs = state.allLogs.filter((log) => log.name.toLocaleLowerCase().includes(query));

  elements.logList.replaceChildren();
  elements.listEmpty.classList.toggle("hidden", visibleLogs.length > 0);

  if (visibleLogs.length === 0) {
    elements.listEmpty.textContent = query
      ? "Nenhum arquivo corresponde à busca."
      : "Nenhum arquivo .log encontrado.";
    return;
  }

  visibleLogs.forEach((log) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = [
      "cursor-pointer",
      "block",
      "w-full",
      "rounded-[9px]",
      "border",
      "px-2.5",
      "py-3",
      "text-left",
      "transition",
      "hover:bg-slate-100",
      "dark:hover:bg-[#202c3a]",
      "focus-visible:outline-2",
      "focus-visible:outline-emerald-300",
      "focus-visible:outline-offset-2",
      state.selectedFileName === log.name ? "border-emerald-600/25 bg-emerald-500/10 dark:border-emerald-300/25 dark:bg-emerald-300/10" : "border-transparent bg-transparent",
    ].join(" ");
    item.addEventListener("click", () => selectLog(log));

    const name = document.createElement("span");
    name.className = "block overflow-hidden font-mono text-[11px] text-slate-800 text-ellipsis whitespace-nowrap dark:text-[#e7edf5]";
    name.textContent = log.name;

    const meta = document.createElement("span");
    meta.className = "mt-1.5 flex justify-between gap-2 text-[10px] text-slate-500 dark:text-[#617084]";

    const size = document.createElement("span");
    size.textContent = formatBytes(log.size);
    const modifiedAt = document.createElement("span");
    modifiedAt.textContent = formatDate(log.modifiedAt);
    meta.append(size, modifiedAt);

    item.append(name, meta);
    elements.logList.append(item);
  });
}

function renderCount() {
  const count = state.allLogs.length;
  elements.logCount.textContent = `${count} arquivo${count === 1 ? "" : "s"} encontrado${count === 1 ? "" : "s"}`;
}

async function fetchLogs() {
  elements.refreshButton.disabled = true;
  elements.logCount.textContent = "Atualizando...";

  try {
    const response = await fetch("/api/logs");
    if (!response.ok) throw new Error("Não foi possível consultar a lista de logs.");
    const payload = await response.json();
    state.allLogs = Array.isArray(payload.logs) ? payload.logs : [];
    renderCount();
    renderLogList();
    setConnectionStatus("Sistema online", "online");

    if (state.selectedFileName && !state.allLogs.some((log) => log.name === state.selectedFileName)) {
      state.selectedFileName = null;
      elements.selectedLogName.textContent = "Selecione um log";
      elements.selectedLogMeta.textContent = "Escolha um arquivo na lista para visualizar seu conteúdo.";
      setContentState("empty");
    }
  } catch (error) {
    elements.logCount.textContent = "Não foi possível carregar";
    setConnectionStatus("Falha de conexão", "error");
    elements.listEmpty.textContent = error instanceof Error ? error.message : "Tente novamente.";
    elements.listEmpty.classList.remove("hidden");
  } finally {
    elements.refreshButton.disabled = false;
  }
}

async function selectLog(log) {
  state.selectedFileName = log.name;
  const requestId = ++state.requestId;
  renderLogList();
  elements.selectedLogName.textContent = log.name;
  elements.selectedLogMeta.textContent = `${formatBytes(log.size)} · modificado em ${formatDate(log.modifiedAt)}`;
  setContentState("loading");

  try {
    const response = await fetch(`/api/logs/${encodeURIComponent(log.name)}`);
    if (!response.ok) throw new Error("O arquivo não está disponível para leitura.");
    const payload = await response.json();
    if (requestId !== state.requestId) return;
    elements.logContent.textContent = payload.content;
    setContentState("content");
  } catch (error) {
    if (requestId !== state.requestId) return;
    elements.contentErrorMessage.textContent = error instanceof Error ? error.message : "Tente novamente.";
    setContentState("error");
  }
}

function focusSearch(event) {
  if (event.key === "/" && document.activeElement !== elements.searchInput) {
    event.preventDefault();
    elements.searchInput.focus();
  }
}

function initialize() {
  elements.statusLabel = document.getElementById("status-label");
  elements.statusDot = document.getElementById("status-dot");
  elements.themeToggle = document.getElementById("theme-toggle");
  elements.themeIcon = document.getElementById("theme-icon");
  elements.themeLabel = document.getElementById("theme-label");
  elements.refreshButton = document.getElementById("refresh-button");
  elements.logCount = document.getElementById("log-count");
  elements.searchInput = document.getElementById("search-input");
  elements.logList = document.getElementById("log-list");
  elements.listEmpty = document.getElementById("list-empty");
  elements.selectedLogName = document.getElementById("selected-log-name");
  elements.selectedLogMeta = document.getElementById("selected-log-meta");
  elements.contentLoading = document.getElementById("content-loading");
  elements.contentEmpty = document.getElementById("content-empty");
  elements.contentError = document.getElementById("content-error");
  elements.contentErrorMessage = document.getElementById("content-error-message");
  elements.logContent = document.getElementById("log-content");

  initializeTheme();
  elements.refreshButton.addEventListener("click", fetchLogs);
  elements.searchInput.addEventListener("input", renderLogList);
  document.addEventListener("keydown", focusSearch);
  fetchLogs();
}

document.addEventListener("DOMContentLoaded", initialize);
