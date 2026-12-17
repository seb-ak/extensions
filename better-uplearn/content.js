const RATES = "1 2 3 5 10 15 16";
const DEFAULT_EQ_URL = "https://pmt.physicsandmathstutor.com/download/Physics/A-level/Past-Papers/AQA/Data%20Sheet.pdf";
const PDF_VIEWER_PARAMS = "#toolbar=0&navpanes=0&view=FitW";
const EQ_KEY = "better-uplearn-eq-url";
const TB_KEY = "better-uplearn-pdf-toolbar";
const CALC_HEIGHT_KEY = "better-uplearn-calculator-height";
const CALC_BOTTOM_MARGIN_KEY = "better-uplearn-calculator-bottom-margin";
const EQ_HEIGHT_KEY = "better-uplearn-equation-sheet-height";
const EQ_HEIGHT_CALC_OPEN_KEY = "better-uplearn-equation-sheet-height-calc-open";
const THREE_FINGER_RESIZE_KEY = "better-uplearn-three-finger-resize";
const DEFAULT_TOOLBAR = 58;
const MAX_TOOLBAR = 300;
const DEFAULT_CALC_HEIGHT = 266;
const DEFAULT_CALC_BOTTOM_MARGIN = 0;
const MAX_CALC_BOTTOM_MARGIN = 1000;
const DEFAULT_EQ_HEIGHT = 480;
const DEFAULT_EQ_HEIGHT_CALC_OPEN = 40;
const MIN_PANEL_HEIGHT = 266;
const MAX_PANEL_HEIGHT = 1000;
const MIN_EQ_HEIGHT_CALC_OPEN = 40;
const MOBILE_QUERY = "(hover: none) and (pointer: coarse)";
const CALC_OPEN_SESSION_KEY = "better-uplearn-calculator-open";
const EQ_OPEN_SESSION_KEY = "better-uplearn-equation-sheet-open";
const videoEndRampStates = new WeakMap();
let scheduled = false;

function getRememberedOpenState(key) {
    try {
        return sessionStorage.getItem(key) === "true";
    } catch (error) {
        console.error("Better UpLearn: couldn't read panel state.", error);
        return false;
    }
}

function rememberOpenState(key, open) {
    try {
        sessionStorage.setItem(key, String(open));
    } catch (error) {
        console.error("Better UpLearn: couldn't save panel state.", error);
    }
}

let calcOpenRequested = getRememberedOpenState(CALC_OPEN_SESSION_KEY);
let eqOpenRequested = getRememberedOpenState(EQ_OPEN_SESSION_KEY);

const PLAYER_PROGRESS_CSS = `
  media-time-range, media-volume-range {
    color-scheme: light !important;
    --media-primary-color: #DDDAD6 !important;
    --media-time-range-buffered-color: rgb(221 218 214 / 0.45) !important;
  }
  media-time-range::part(progress),
  media-time-range::part(thumb),
  media-volume-range::part(progress),
  media-volume-range::part(thumb) {
    background-color: #DDDAD6 !important;
  }
`;

const style = document.createElement("style");
style.textContent = `
  :root {
    --border-colour-better-uplearn: #C6EFF4;
    --bu-calculator-height: 380px;
    --bu-calculator-bottom-margin: 0px;
    --bu-equation-sheet-height: 480px;
    --bu-equation-sheet-height-calc-open: 100px;
  }
  html { overflow-anchor: none; }

  .mastery-circle-progress > svg:not(:has(mask)) {
    background: transparent !important;
  }
  .mastery-circle-progress > svg:not(:has(mask)) circle:first-of-type {
    opacity: 0.2 !important;
  }

  .mastery-circle-progress > svg:has(mask) > circle:first-of-type {
    opacity: 0.35 !important;
  }

  .mastery-circle-progress > p[data-better-uplearn-mastery] {
    pointer-events: none;
    font-weight: 800;
    line-height: 1;
    padding-left: 0.2rem;
    padding-bottom: 0.1rem;
  }

  [data-testid="quiz-tools"] {
    margin-top: 1rem;
    margin-bottom: 0.5rem;
  }

  #persistent-eq {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    height: var(--bu-equation-sheet-height, 480px);
    display: flex;
    flex-direction: column;
    border-top: 2px solid var(--border-colour-better-uplearn);
    background: #1b1b1b;
    z-index: 1000;
    overflow: hidden !important;
    transform: translateY(calc(100% + 100vh + var(--bu-calculator-height, 380px) + var(--bu-calculator-bottom-margin, 0px)));
    pointer-events: none;
  }
  #persistent-eq.open {
    transform: translateY(0);
    pointer-events: auto;
  }
  #persistent-eq iframe {
    flex: 1;
    width: 100%;
    border: 0;
  }
  /* only PDFs have a viewer toolbar to push out of view */
  #persistent-eq.is-pdf iframe {
    margin-top: calc(-1 * var(--bu-pdf-toolbar, 64px));
    height: calc(100% + var(--bu-pdf-toolbar, 64px));
  }

  /* calculator open: sheet sits above it and is shorter */
  body.calc-open #persistent-eq {
    bottom: calc(var(--bu-calculator-height, 380px) + var(--bu-calculator-bottom-margin, 0px));
    height: var(--bu-equation-sheet-height-calc-open, 100px);
  }

  #persistent-calc {
    position: fixed;
    left: 0;
    right: 0;
    bottom: var(--bu-calculator-bottom-margin, 0px);
    width: 100%;
    height: var(--bu-calculator-height, 380px);
    display: none;
    flex-direction: column;
    border-top: 2px solid var(--border-colour-better-uplearn);
    background: #1b1b1b;
    z-index: 1000;
    overflow-y: scroll;
    overscroll-behavior-y: none;
    -webkit-overflow-scrolling: touch;
  }
  body.calc-open #persistent-calc.open { display: flex; }
  #calc-bottom-margin-fill {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    display: none;
    height: var(--bu-calculator-bottom-margin, 0px);
    background: #1B1B1B;
    z-index: 999;
    pointer-events: none;
  }
  body.calc-open:not(.panels-unavailable) #calc-bottom-margin-fill {
    display: block;
  }
  #better-uplearn-panel-scroll-spacer {
    width: 100%;
    height: 0;
    flex: 0 0 auto;
    pointer-events: none;
  }
  body.panels-unavailable #persistent-calc.open,
  body.panels-unavailable #persistent-eq.open {
    transform: translateY(calc(100% + 100vh + var(--bu-calculator-height, 380px) + var(--bu-calculator-bottom-margin, 0px)));
    pointer-events: none;
  }

  #persistent-calc iframe {
    flex: 1;
    width: 100%;
    border: 0;
  }
  body.adjust-panels #persistent-calc,
  body.adjust-panels #persistent-eq {
    cursor: ns-resize;
    touch-action: none;
    user-select: none;
  }
  body.adjust-panels #persistent-calc iframe,
  body.adjust-panels #persistent-eq iframe {
    pointer-events: none !important;
  }
  .panel-adjust-overlay {
    position: absolute;
    inset: 0;
    z-index: 1002;
    display: none;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font: 600 16px sans-serif;
    pointer-events: none;
  }
  body.adjust-panels #persistent-calc.open .panel-adjust-overlay,
  body.adjust-panels #persistent-eq.open .panel-adjust-overlay {
    display: flex;
  }
  #calc-close, #eq-close {
    display: none;
    align-self: flex-end;
    margin: 2px 8px;
    padding: 2px 10px;
    font: 600 12px sans-serif;
    color: #e8e6e3;
    background: #333;
    border: 1px solid var(--border-colour-better-uplearn);
    border-radius: 6px;
    cursor: pointer;
  }
  /* only show our close button when the page's own Calculator button is missing */
  body:not(:has([data-testid="quiz-tools"])) #calc-close,
  body:not(:has([data-testid="quiz-tools"])) #eq-close { display: block; }

  @media (orientation: landscape) {
    #persistent-calc {
      left: 0;
      right: 50%;
      width: 50%;
      height: var(--bu-calculator-height, 380px);
    }

    #calc-bottom-margin-fill {
      right: 50%;
    }

    #persistent-eq,
    body.calc-open #persistent-eq {
      left: 50%;
      right: 0;
      bottom: 0;
      width: 50%;
      height: var(--bu-equation-sheet-height, 480px);
    }

  }

  @media (hover: none) and (pointer: coarse) {
    body.calc-open #persistent-calc { pointer-events: none; }
    body.calc-open #persistent-calc iframe,
    body.calc-open #persistent-calc #calc-close { pointer-events: auto; }
    body.calc-open.adjust-panels #persistent-calc { pointer-events: auto; }
  }

  /* settings menu (styled to match the site's own dialogs) */
  #better-uplearn-settings {
    width: 518px;
    max-width: calc(100% - 34px);
    padding: 0;
    border: 0;
    border-radius: 24px;
    box-shadow: none;
    background: rgb(28, 27, 34);
    color: rgb(251, 251, 254);
    font: 400 14px/21px "Open Sans", sans-serif;
  }
  #better-uplearn-settings::backdrop {
    background: rgba(0, 0, 0, 0.4);
    -webkit-backdrop-filter: blur(20px);
    backdrop-filter: blur(20px);
  }
  #better-uplearn-settings .bu-card {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 32px;
  }
  #better-uplearn-settings h4 {
    margin: 0 0 8px;
    font: 600 20px/27px "Open Sans", sans-serif;
  }
  #better-uplearn-settings .bu-field { display: flex; flex-direction: column; gap: 8px; }
  #better-uplearn-settings .bu-toggle {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
  #better-uplearn-settings .bu-toggle input {
    flex: 0 0 20px;
    width: 20px;
    height: 20px;
    padding: 0;
    border-radius: 4px;
    accent-color: rgb(30, 158, 174);
  }
  #better-uplearn-settings .bu-inline { display: flex; gap: 8px; align-items: center; }
  #better-uplearn-settings .bu-inline input { flex: 1; min-width: 0; }
  #better-uplearn-settings .bu-inline #bu-tb-size,
  #better-uplearn-settings .bu-inline #bu-calc-bottom-margin { flex: 0 1 120px; }
  #better-uplearn-settings label { font-weight: 600; }
  #better-uplearn-settings input {
    width: 100%;
    box-sizing: border-box;
    height: 44px;
    padding: 0 14px;
    color: rgb(251, 251, 254);
    background: rgba(251, 251, 254, 0.08);
    border: 1px solid rgba(251, 251, 254, 0.2);
    border-radius: 12px;
    outline: none;
    font: 400 14px/21px "Open Sans", sans-serif;
  }
  #better-uplearn-settings input:focus { border-color: rgb(30, 158, 174); }
  #better-uplearn-settings #bu-eq-note {
    min-height: 18px;
    margin: 0;
    font-size: 12px;
    line-height: 18px;
    opacity: 0.8;
  }
  #better-uplearn-settings .bu-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
  #better-uplearn-settings button {
    height: 44px;
    padding: 0 16px;
    border: 0;
    border-radius: 22px;
    cursor: pointer;
  }
  #better-uplearn-settings button span {
    font: 700 14px/18px "Open Sans", sans-serif;
  }
  #better-uplearn-settings .bu-primary {
    background: rgb(30, 158, 174);
    color: rgb(232, 230, 227);
  }
  #better-uplearn-settings .bu-secondary {
    background: transparent;
    color: rgb(251, 251, 254);
    box-shadow: inset 0 0 0 1px rgba(251, 251, 254, 0.3);
  }

  footer {
    display: none !important;
  }

  h4[variant="title"] {
    margin: 0;
    padding: 0;
  }

  nav > span > a, nav > span > span {
    font-size: 0.45rem;
  }

  nav > svg {
    height: 5px;
    width: 5px;
    margin: 0px 2px !important;
    margin-left: 2px !important;
  }

  div[data-testid="quiz-tools"] {
    gap: 0;
    margin: 0;
  }

  div[data-testid="quiz-tools"] > span {
    margin-right: 0.5rem;
  }

  div[data-testid="quiz"] > div {
    margin: 0;    
  }

  div[role="menu"] > span {
    margin-left: 1rem;
  }

  ${PLAYER_PROGRESS_CSS}
`;
document.head.appendChild(style);

// invert the PDF viewer only while Dark Reader is active (PDFs only)
const eqDarkStyle = document.createElement("style");
eqDarkStyle.id = "better-uplearn-eq-dark";
eqDarkStyle.textContent = `
  #persistent-eq.is-pdf iframe {
    filter: invert(0.88) hue-rotate(180deg);
  }
  :root {
    --border-colour-better-uplearn: #0F464D;
  }
  ${PLAYER_PROGRESS_CSS}
`;

function darkReaderActive() {
    const root = document.documentElement;
    return (
        root.hasAttribute("data-darkreader-mode") ||
        root.hasAttribute("data-darkreader-scheme") ||
        !!document.querySelector('meta[name="darkreader"]') ||
        !!document.querySelector("style.darkreader")
    );
}

function syncEqDark() {
    const parent = document.head || document.documentElement;
    if (darkReaderActive()) {
        if (eqDarkStyle.parentNode !== parent || eqDarkStyle.nextSibling) {
            parent.appendChild(eqDarkStyle);
        }
    } else if (eqDarkStyle.isConnected) {
        eqDarkStyle.remove();
    }
}

syncEqDark();
new MutationObserver(syncEqDark).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-darkreader-mode", "data-darkreader-scheme"],
});
new MutationObserver(syncEqDark).observe(document.head, { childList: true });


// ---------- equation sheet URL (stored in this browser) ----------

function getEqUrl() {
    try {
        return localStorage.getItem(EQ_KEY) || DEFAULT_EQ_URL;
    } catch {
        return DEFAULT_EQ_URL;
    }
}

function getToolbarSize() {
    try {
        const n = parseInt(localStorage.getItem(TB_KEY), 10);
        return Number.isInteger(n) && n >= 0 && n <= MAX_TOOLBAR ? n : DEFAULT_TOOLBAR;
    } catch {
        return DEFAULT_TOOLBAR;
    }
}

function getStoredPanelHeight(key, defaultHeight, minHeight = MIN_PANEL_HEIGHT) {
    try {
        const n = Number(localStorage.getItem(key));
        return Number.isInteger(n) &&
            n >= minHeight && n <= MAX_PANEL_HEIGHT ? n : defaultHeight;
    } catch {
        return defaultHeight;
    }
}

function getCalcHeight() {
    return getStoredPanelHeight(CALC_HEIGHT_KEY, DEFAULT_CALC_HEIGHT);
}

function getCalcBottomMargin() {
    try {
        const n = Number(localStorage.getItem(CALC_BOTTOM_MARGIN_KEY));
        return Number.isInteger(n) && n >= 0 && n <= MAX_CALC_BOTTOM_MARGIN
            ? n
            : DEFAULT_CALC_BOTTOM_MARGIN;
    } catch {
        return DEFAULT_CALC_BOTTOM_MARGIN;
    }
}

function getThreeFingerResizeEnabled() {
    try {
        return localStorage.getItem(THREE_FINGER_RESIZE_KEY) === "true";
    } catch (error) {
        console.error("Better UpLearn: couldn't read resize gesture setting.", error);
        return false;
    }
}

let threeFingerResizeEnabled = getThreeFingerResizeEnabled();

function getEqHeight() {
    return getStoredPanelHeight(EQ_HEIGHT_KEY, DEFAULT_EQ_HEIGHT);
}

function getEqHeightCalcOpen() {
    return getStoredPanelHeight(
        EQ_HEIGHT_CALC_OPEN_KEY,
        DEFAULT_EQ_HEIGHT_CALC_OPEN,
        MIN_EQ_HEIGHT_CALC_OPEN
    );
}

function applyPanelHeights() {
    const root = document.documentElement;
    root.style.setProperty("--bu-calculator-height", getCalcHeight() + "px");
    root.style.setProperty("--bu-calculator-bottom-margin", getCalcBottomMargin() + "px");
    root.style.setProperty("--bu-equation-sheet-height", getEqHeight() + "px");
    root.style.setProperty(
        "--bu-equation-sheet-height-calc-open",
        getEqHeightCalcOpen() + "px"
    );
    updatePanelScrollSpace();
}

function normaliseUrl(raw) {
    let u = raw.trim();
    if (!u) return "";
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u;
    try {
        const parsed = new URL(u);
        return /^https?:$/.test(parsed.protocol) ? parsed.href : "";
    } catch {
        return "";
    }
}

function isPdf(url) {
    try {
        return new URL(url).pathname.toLowerCase().endsWith(".pdf");
    } catch {
        return false;
    }
}

// hide the PDF viewer chrome unless the URL already carries its own hash
function eqSrc(url) {
    if (!isPdf(url)) return url;
    try {
        return new URL(url).hash ? url : url + PDF_VIEWER_PARAMS;
    } catch {
        return url;
    }
}


// ---------- panels ----------

const calc = document.createElement("div");
calc.id = "persistent-calc";
calc.innerHTML = '<button id="calc-close" type="button">✕ Close</button>' +
    '<div class="panel-adjust-overlay" aria-hidden="true">Drag to Resize</div>';
document.body.appendChild(calc);

const calcBottomMarginFill = document.createElement("div");
calcBottomMarginFill.id = "calc-bottom-margin-fill";
calcBottomMarginFill.setAttribute("aria-hidden", "true");
document.body.appendChild(calcBottomMarginFill);

const eq = document.createElement("div");
eq.id = "persistent-eq";
eq.innerHTML = '<button id="eq-close" type="button">✕ Close</button>' +
    '<div class="panel-adjust-overlay" aria-hidden="true">Drag to Resize</div>';
document.body.appendChild(eq);

const panelScrollSpacer = document.createElement("div");
panelScrollSpacer.id = "better-uplearn-panel-scroll-spacer";
panelScrollSpacer.setAttribute("aria-hidden", "true");
document.body.appendChild(panelScrollSpacer);

function updatePanelScrollSpace() {
    if (document.body.classList.contains("panels-unavailable")) {
        panelScrollSpacer.style.height = "0px";
        return;
    }

    const openPanels = [];
    if (calc.classList.contains("open") && document.body.classList.contains("calc-open")) {
        openPanels.push(calc);
    }
    if (eq.classList.contains("open") && document.body.classList.contains("eq-open")) {
        openPanels.push(eq);
    }
    if (openPanels.length === 0) {
        panelScrollSpacer.style.height = "0px";
        return;
    }

    const top = Math.min(...openPanels.map((panel) => panel.getBoundingClientRect().top));
    const panelClearance = Math.max(0, window.innerHeight - top);
    const spacerHeight = panelScrollSpacer.getBoundingClientRect().height;
    const documentBottom = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
    ) - spacerHeight;

    let contentBottom = 0;
    for (const child of document.body.children) {
        if (child === calc || child === eq || child === calcBottomMarginFill ||
            child === panelScrollSpacer || child.id === "better-uplearn-settings") continue;

        const style = getComputedStyle(child);
        if (style.display === "none" || style.visibility === "hidden" ||
            style.position === "fixed") continue;
        contentBottom = Math.max(
            contentBottom,
            child.getBoundingClientRect().bottom + window.scrollY
        );
    }

    const existingBottomSpace = Math.max(0, documentBottom - contentBottom);
    panelScrollSpacer.style.height =
        Math.max(0, Math.ceil(panelClearance - existingBottomSpace)) + "px";
}

window.addEventListener("resize", updatePanelScrollSpace);


function applyEq() {
    const url = getEqUrl();
    eq.classList.toggle("is-pdf", isPdf(url));
    eq.style.setProperty("--bu-pdf-toolbar", getToolbarSize() + "px");
    const f = eq.querySelector("iframe");
    const src = eqSrc(url);
    if (f && f.src !== src) f.src = src;
}
applyEq();
applyPanelHeights();

function setCalc(open) {
    if (open && !calc.querySelector("iframe")) {
        const f = document.createElement("iframe");
        f.src = "https://www.desmos.com/scientific";
        f.title = "Scientific Calculator";
        calc.appendChild(f);
    }
    calc.classList.toggle("open", open);
    document.body.classList.toggle("calc-open", open);
    updatePanelScrollSpace();
    calcOpenRequested = open;
    rememberOpenState(CALC_OPEN_SESSION_KEY, open);
    syncAdjustSizeButton();
}


function setEq(open) {
    if (open && !eq.querySelector("iframe")) {
        const f = document.createElement("iframe");
        f.src = eqSrc(getEqUrl());
        f.title = "Equation sheet";
        eq.appendChild(f);
    }
    eq.classList.toggle("open", open);
    document.body.classList.toggle("eq-open", open);
    updatePanelScrollSpace();
    eqOpenRequested = open;
    rememberOpenState(EQ_OPEN_SESSION_KEY, open);
    syncAdjustSizeButton();
}

let adjustPanels = false;

function setAdjustPanels(enabled) {
    adjustPanels = enabled;
    document.body.classList.toggle("adjust-panels", enabled);
    const button = document.querySelector("[data-adjust-size-btn]");
    if (button) {
        const label = button.querySelector("span");
        if (label) label.textContent = enabled ? "Stop resizing" : "Adjust size";
        button.setAttribute("aria-pressed", String(enabled));
    }
}

let threeFingerTap = null;

document.addEventListener("touchstart", (event) => {
    if (!threeFingerResizeEnabled || settings.open ||
        (!calc.classList.contains("open") && !eq.classList.contains("open"))) return;

    if (threeFingerTap) {
        if (event.touches.length > 3) threeFingerTap.cancelled = true;
        if (event.cancelable) event.preventDefault();
        event.stopPropagation();
        return;
    }
    if (event.touches.length !== 3) return;

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    const points = new Map();
    for (const touch of event.touches) {
        points.set(touch.identifier, { x: touch.clientX, y: touch.clientY });
    }
    threeFingerTap = {
        identifiers: new Set(points.keys()),
        points: points,
        ended: new Set(),
        startedAt: performance.now(),
        cancelled: false,
    };
}, { capture: true, passive: false });

document.addEventListener("touchmove", (event) => {
    if (!threeFingerTap) return;
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    for (const touch of event.changedTouches) {
        const start = threeFingerTap.points.get(touch.identifier);
        if (start && Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 18) {
            threeFingerTap.cancelled = true;
        }
    }
}, { capture: true, passive: false });

document.addEventListener("touchend", (event) => {
    if (!threeFingerTap) return;
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    for (const touch of event.changedTouches) {
        if (threeFingerTap.identifiers.has(touch.identifier)) {
            threeFingerTap.ended.add(touch.identifier);
        }
    }
    if (threeFingerTap.ended.size === threeFingerTap.identifiers.size) {
        const isTap = !threeFingerTap.cancelled &&
            performance.now() - threeFingerTap.startedAt <= 800;
        threeFingerTap = null;
        if (isTap) setAdjustPanels(!adjustPanels);
    }
}, { capture: true, passive: false });

document.addEventListener("touchcancel", () => {
    threeFingerTap = null;
}, { capture: true, passive: false });

function syncAdjustSizeButton() {
    const tools = document.querySelector('[data-testid="quiz-tools"]');
    if (!tools) return;

    let button = tools.querySelector("[data-adjust-size-btn]");
    const hasOpenPanel = calc.classList.contains("open") || eq.classList.contains("open");
    if (!hasOpenPanel) {
        if (adjustPanels) setAdjustPanels(false);
        if (button) button.remove();
        return;
    }
    if (threeFingerResizeEnabled) {
        if (button) button.remove();
        return;
    }

    if (!button) {
        const source = tools.querySelector("button");
        if (!source) return;
        button = source.cloneNode(true);
        button.setAttribute("data-adjust-size-btn", "");
        const oldSvg = button.querySelector("svg");
        if (oldSvg) oldSvg.remove();
        button.style.marginLeft = "0.5rem";
        tools.appendChild(button);
    }

    const label = button.querySelector("span");
    // if (label) label.textContent = adjustPanels ? "Stop resizing" : "Resize";
    if (label) label.textContent = "Resize";
    button.setAttribute("aria-pressed", String(adjustPanels));
    const equationButton = tools.querySelector("[data-eq-btn]");
    if (equationButton) equationButton.insertAdjacentElement("afterend", button);
    const settingsButton = tools.querySelector("[data-settings-btn]");
    if (settingsButton) tools.appendChild(settingsButton);
}

function updateMobileFullscreenButton() {
    const button = document.querySelector("[data-mobile-fullscreen-btn]");
    if (!button) return;

    const isFullscreen = document.fullscreenElement === document.documentElement;
    const text = isFullscreen ? "Exit fullscreen" : "Fullscreen";
    const label = button.querySelector("span");
    if (label) label.textContent = text;
    button.setAttribute("aria-label", text);
    button.setAttribute("aria-pressed", String(isFullscreen));
}

function syncMobileFullscreenButton(menuItems, source) {
    let button = menuItems.querySelector("[data-mobile-fullscreen-btn]");
    if (!window.matchMedia(MOBILE_QUERY).matches) {
        if (button) button.remove();
        return;
    }

    if (!button) {
        if (!source) return;
        button = document.createElement("button");
        button.setAttribute("class", source.getAttribute("class") || "");
        button.setAttribute("data-mobile-fullscreen-btn", "");
        button.setAttribute("type", "button");
        button.setAttribute("role", "menuitem");
        button.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" ' +
            'aria-hidden="true" focusable="false"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" ' +
            'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
            'stroke-linejoin="round"></path></svg>';
    }
    if (source.parentNode) source.parentNode.insertBefore(button, source);
    updateMobileFullscreenButton();
}

async function togglePageFullscreen() {
    const root = document.documentElement;
    try {
        if (document.fullscreenElement === root) {
            if (typeof document.exitFullscreen !== "function") {
                throw new Error("Fullscreen exit is not supported by this browser.");
            }
            await document.exitFullscreen();
        } else {
            if (typeof root.requestFullscreen !== "function") {
                throw new Error("Fullscreen is not supported by this browser.");
            }
            await root.requestFullscreen({ navigationUI: "hide" });
        }
    } catch (error) {
        console.error("Better UpLearn: couldn't toggle page fullscreen.", error);
    }
    updateMobileFullscreenButton();
}

function savePanelHeight(key, height) {
    try {
        localStorage.setItem(key, String(height));
    } catch (error) {
        console.error("Better UpLearn: couldn't save resized panel height.", error);
    }
}

function getEqResizeSettings() {
    const usesCalcOpenHeight = document.body.classList.contains("calc-open") &&
        !window.matchMedia("(orientation: landscape)").matches;
    return usesCalcOpenHeight
        ? {
            key: EQ_HEIGHT_CALC_OPEN_KEY,
            cssVariable: "--bu-equation-sheet-height-calc-open",
            minHeight: MIN_EQ_HEIGHT_CALC_OPEN,
        }
        : {
            key: EQ_HEIGHT_KEY,
            cssVariable: "--bu-equation-sheet-height",
            minHeight: MIN_PANEL_HEIGHT,
        };
}

function enablePanelResizing(panel, getSettings) {
    panel.addEventListener("pointerdown", (event) => {
        if (!adjustPanels || event.button !== 0 ||
            (event.target instanceof Element && event.target.closest("button"))) return;

        event.preventDefault();
        event.stopPropagation();
        const { key, cssVariable, minHeight } = getSettings();
        const startY = event.clientY;
        const startHeight = panel.getBoundingClientRect().height;
        let finished = false;

        const resize = (moveEvent) => {
            if (moveEvent.pointerId !== event.pointerId) return;
            const height = Math.min(MAX_PANEL_HEIGHT, Math.max(
                minHeight,
                Math.round(startHeight + startY - moveEvent.clientY)
            ));
            document.documentElement.style.setProperty(cssVariable, height + "px");
            updatePanelScrollSpace();
        };
        const finish = (endEvent) => {
            if (finished || endEvent.pointerId !== event.pointerId) return;
            finished = true;
            panel.removeEventListener("pointermove", resize);
            panel.removeEventListener("pointerup", finish);
            panel.removeEventListener("pointercancel", finish);
            panel.removeEventListener("lostpointercapture", finish);
            if (panel.hasPointerCapture(event.pointerId)) {
                panel.releasePointerCapture(event.pointerId);
            }
            savePanelHeight(key, Math.round(panel.getBoundingClientRect().height));
        };

        panel.setPointerCapture(event.pointerId);
        panel.addEventListener("pointermove", resize);
        panel.addEventListener("pointerup", finish);
        panel.addEventListener("pointercancel", finish);
        panel.addEventListener("lostpointercapture", finish);
    });
}

enablePanelResizing(calc, () => ({
    key: CALC_HEIGHT_KEY,
    cssVariable: "--bu-calculator-height",
    minHeight: MIN_PANEL_HEIGHT,
}));
enablePanelResizing(eq, getEqResizeSettings);


// ---------- settings menu ----------

const settings = document.createElement("dialog");
settings.id = "better-uplearn-settings";
settings.setAttribute("tabindex", "-1");
settings.setAttribute("aria-labelledby", "bu-settings-title");
settings.innerHTML = `
  <div class="bu-card">
    <h4 id="bu-settings-title">Settings</h4>
    <div class="bu-field">
      <label for="bu-eq-url">Equation sheet URL</label>
      <div class="bu-inline">
        <input id="bu-eq-url" type="text" spellcheck="false" autocomplete="off">
        <button type="button" class="bu-secondary" id="bu-eq-reset"><span>Reset</span></button>
      </div>
    </div>
    <div class="bu-field">
      <label for="bu-tb-size">hide PDF top</label>
      <div class="bu-inline">
        <input id="bu-tb-size" type="number" min="0" max="300" step="1" inputmode="numeric" autocomplete="off">
        <button type="button" class="bu-secondary" id="bu-tb-reset"><span>Reset</span></button>
      </div>
    </div>
    <div class="bu-field">
      <label for="bu-calc-bottom-margin">Calculator bottom margin (px)</label>
      <div class="bu-inline">
        <input id="bu-calc-bottom-margin" type="number" min="0" max="1000" step="1" inputmode="numeric" autocomplete="off">
        <button type="button" class="bu-secondary" id="bu-calc-bottom-margin-reset"><span>Reset</span></button>
      </div>
    </div>
    <div class="bu-field bu-toggle">
      <label for="bu-three-finger-resize">Use three-finger tap to toggle resizing</label>
      <input id="bu-three-finger-resize" type="checkbox">
    </div>
    <p id="bu-eq-note"></p>
    <div class="bu-row">
      <button type="button" class="bu-secondary" id="bu-settings-close"><span>Close</span></button>
      <button type="button" class="bu-primary" id="bu-eq-save"><span>Save</span></button>
    </div>
  </div>`;
document.body.appendChild(settings);

const eqInput = settings.querySelector("#bu-eq-url");
const tbInput = settings.querySelector("#bu-tb-size");
const calcBottomMarginInput = settings.querySelector("#bu-calc-bottom-margin");
const threeFingerResizeInput = settings.querySelector("#bu-three-finger-resize");
const eqNote = settings.querySelector("#bu-eq-note");

function setNote(text) { eqNote.textContent = text; }

function setSettings(open) {
    if (open) {
        eqInput.value = getEqUrl();
        tbInput.value = getToolbarSize();
        calcBottomMarginInput.value = getCalcBottomMargin();
        threeFingerResizeInput.checked = threeFingerResizeEnabled;
        setNote("");
        if (!settings.open) settings.showModal();
        settings.focus({ preventScroll: true });
    } else if (settings.open) {
        settings.close();
    }
}

function saveSettings() {
    const url = normaliseUrl(eqInput.value);
    if (!url) { setNote("Enter a valid http(s) URL."); return; }

    const raw = tbInput.value.trim();
    const size = Number(raw);
    if (raw === "" || !Number.isInteger(size) || size < 0 || size > MAX_TOOLBAR) {
        setNote("Toolbar size must be a whole number from 0 to " + MAX_TOOLBAR + ".");
        return;
    }

    const marginRaw = calcBottomMarginInput.value.trim();
    const margin = Number(marginRaw);
    if (marginRaw === "" || !Number.isInteger(margin) ||
        margin < 0 || margin > MAX_CALC_BOTTOM_MARGIN) {
        setNote("Calculator bottom margin must be a whole number from 0 to " +
            MAX_CALC_BOTTOM_MARGIN + ".");
        return;
    }

    try {
        localStorage.setItem(EQ_KEY, url);
        localStorage.setItem(TB_KEY, String(size));
        localStorage.setItem(CALC_BOTTOM_MARGIN_KEY, String(margin));
        localStorage.setItem(THREE_FINGER_RESIZE_KEY, String(threeFingerResizeInput.checked));
    } catch {
        setNote("Couldn't save to browser storage.");
        return;
    }
    eqInput.value = url;
    threeFingerResizeEnabled = threeFingerResizeInput.checked;
    applyEq();
    applyPanelHeights();
    syncAdjustSizeButton();
    setNote(isPdf(url) ? "Saved." : "Saved. Toolbar size only applies to PDFs.");
    setSettings(false)
}

function resetEqUrl() {
    try { localStorage.removeItem(EQ_KEY); } catch {}
    eqInput.value = DEFAULT_EQ_URL;
    applyEq();
    setNote("URL reset to default.");
}

function resetToolbar() {
    try { localStorage.removeItem(TB_KEY); } catch {}
    tbInput.value = DEFAULT_TOOLBAR;
    applyEq();
    setNote("Toolbar size reset to default.");
}

function resetCalcBottomMargin() {
    try { localStorage.removeItem(CALC_BOTTOM_MARGIN_KEY); } catch {}
    calcBottomMarginInput.value = DEFAULT_CALC_BOTTOM_MARGIN;
    applyPanelHeights();
    setNote("Calculator bottom margin reset to default.");
}

settings.querySelector("#bu-eq-save").addEventListener("click", saveSettings);
settings.querySelector("#bu-eq-reset").addEventListener("click", resetEqUrl);
settings.querySelector("#bu-tb-reset").addEventListener("click", resetToolbar);
settings.querySelector("#bu-calc-bottom-margin-reset").addEventListener("click", resetCalcBottomMargin);
settings.querySelector("#bu-settings-close").addEventListener("click", () => setSettings(false));
settings.addEventListener("mousedown", (e) => {
    if (e.target === settings) setSettings(false);
});
settings.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });

// stop the site's own keyboard shortcuts firing while typing here
["keydown", "keyup", "keypress"].forEach((type) => {
    settings.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === "keydown" && e.key === "Enter" &&
            (e.target === eqInput || e.target === tbInput ||
             e.target === calcBottomMarginInput ||
             e.target === threeFingerResizeInput)) saveSettings();
    });
});


// ---------- tools bar ----------

document.addEventListener("click", (e) => {
    if (e.target.closest("#calc-close")) { setCalc(false); return; }
    if (e.target.closest("#eq-close")) { setEq(false); return; }
    if (e.target.closest("[data-mobile-fullscreen-btn]")) {
        e.preventDefault();
        e.stopPropagation();
        togglePageFullscreen();
        return;
    }
    const btn = e.target.closest('[data-testid="quiz-tools"] button');
    if (!btn) return;
    e.stopPropagation();
    e.preventDefault();
    if (btn.hasAttribute("data-eq-btn")) setEq(!eq.classList.contains("open"));
    else if (btn.hasAttribute("data-adjust-size-btn")) {
        setAdjustPanels(!adjustPanels);
    }
    else if (btn.hasAttribute("data-settings-btn")) setSettings(true);
    else setCalc(!calc.classList.contains("open"));
}, true);


function schedulePatch() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
        scheduled = false;
        patch();
    });
}

function getNearEndPlaybackRate(remainingSeconds) {
    if (remainingSeconds <= 1) return 1;
    if (remainingSeconds <= 2) return 2;
    if (remainingSeconds <= 3) return 3;
    if (remainingSeconds <= 5) return 5;
    if (remainingSeconds <= 10) return 10;
    return null;
}

function restorePreferredVideoRate(video, state) {
    if (state.appliedRate === null) return;
    state.appliedRate = null;
    if (video.playbackRate !== state.preferredRate) {
        video.playbackRate = state.preferredRate;
    }
}

function updateNearEndPlaybackRate(video, state) {
    if (state.ended) return;

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;

    const playbackRate = video.playbackRate;
    if (state.appliedRate !== null && playbackRate !== state.appliedRate) {
        state.preferredRate = playbackRate;
        state.appliedRate = null;
    } else if (state.appliedRate === null) {
        state.preferredRate = playbackRate;
    }

    const remainingSeconds = duration - video.currentTime;
    if (remainingSeconds > 10) {
        restorePreferredVideoRate(video, state);
        return;
    }

    const nearEndRate = getNearEndPlaybackRate(remainingSeconds);
    if (nearEndRate === null) return;

    // Taper only downward near the end; never speed up the user's selection.
    const targetRate = Math.min(state.preferredRate, nearEndRate);
    if (targetRate < video.playbackRate) {
        state.appliedRate = targetRate;
        video.playbackRate = targetRate;
    }
}

function monitorVideoEndRamp(video) {
    if (videoEndRampStates.has(video)) return;

    const state = {
        preferredRate: video.playbackRate,
        appliedRate: null,
        ended: false,
    };
    videoEndRampStates.set(video, state);

    const updateRate = () => updateNearEndPlaybackRate(video, state);
    video.addEventListener("timeupdate", updateRate);
    video.addEventListener("ratechange", updateRate);
    video.addEventListener("loadedmetadata", () => {
        state.ended = false;
        updateRate();
    });
    video.addEventListener("play", () => {
        state.ended = false;
        updateRate();
    });
    video.addEventListener("emptied", () => {
        state.ended = false;
        restorePreferredVideoRate(video, state);
    });
    video.addEventListener("ended", () => {
        state.ended = true;
        restorePreferredVideoRate(video, state);
    });

    updateRate();
}

function patch() {
    const tools = document.querySelector('[data-testid="quiz-tools"]');
    const src = tools && tools.querySelector(
        'button:not([data-eq-btn]):not([data-settings-btn]):not([data-adjust-size-btn])'
    );
    const hasToolbarButtons = !!src;
    document.body.classList.toggle("panels-unavailable", !hasToolbarButtons);
    updatePanelScrollSpace();
    if (!hasToolbarButtons && adjustPanels) setAdjustPanels(false);
    if (tools) {
        if (src) {
            if (calcOpenRequested !== calc.classList.contains("open") ||
                calcOpenRequested !== document.body.classList.contains("calc-open")) {
                setCalc(calcOpenRequested);
            }
            if (eqOpenRequested !== eq.classList.contains("open") ||
                eqOpenRequested !== document.body.classList.contains("eq-open")) {
                setEq(eqOpenRequested);
            }
            if (!tools.querySelector("[data-eq-btn]")) {
                const b = src.cloneNode(true);
                b.setAttribute("data-eq-btn", "");
                const label = b.querySelector("span");
                if (label) label.textContent = "Equation sheet";
                b.style.marginLeft = "0.5rem";
                tools.appendChild(b);
            }
            if (!tools.querySelector("[data-settings-btn]")) {
                const b = src.cloneNode(true);
                b.setAttribute("data-settings-btn", "");
                const label = b.querySelector("span");
                if (label) label.remove()
                const oldSvg = b.querySelector("svg");
                if (oldSvg) oldSvg.remove();
                const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                icon.setAttribute("viewBox", "0 0 24 24");
                icon.setAttribute("width", "18");
                icon.setAttribute("height", "18");
                icon.setAttribute("aria-hidden", "true");
                icon.setAttribute("focusable", "false");
                icon.innerHTML = '<circle cx="12" cy="12" r="3.5" fill="none" ' +
                    'stroke="currentColor" stroke-width="1.8"></circle>' +
                    '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.4 15a1.65 1.65 0 0 0-1.51-1H2.8a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06A2 2 0 1 1 6.84 4.3l.06.06A1.65 1.65 0 0 0 8.72 4.7h.09A1.65 1.65 0 0 0 10.3 3.2V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.04 9c.27.61.88 1.01 1.55 1.01h.09a2 2 0 1 1 0 4h-.09A1.65 1.65 0 0 0 19.4 15z" ' +
                    'fill="none" stroke="currentColor" stroke-width="1.8" ' +
                    'stroke-linecap="round" stroke-linejoin="round"></path>';
                b.insertBefore(icon, b.querySelector("span"));
                b.style.marginLeft = "0.5rem";
                tools.appendChild(b);
            }
            syncAdjustSizeButton();
        }
    }

    const menuItems = document.querySelector('[role="menu"]');
    if (menuItems) {
        const src = menuItems.querySelector('[role="menu"] > [aria-label="menu"]');
        if (src) {
            syncMobileFullscreenButton(menuItems, src);
        }
    }

    document.querySelectorAll("media-playback-rate-button").forEach((btn) => {
        if (btn.getAttribute("rates") !== RATES) btn.setAttribute("rates", RATES);
    });

    document.querySelectorAll("video").forEach(monitorVideoEndRamp);

    document
        .querySelectorAll('[data-testid="fullscreen-wrapper"]')
        .forEach((el) => {
            if (el.getAttribute("data-fullscreen") !== "false") {
                el.setAttribute("data-fullscreen", "false");
            }
        });

    document
        .querySelectorAll('.intercom-lightweight-app')
        .forEach((el) => el.remove());

    if (window.location.pathname.startsWith("/assignments")) {
        document
            .querySelectorAll(".mastery-circle-progress")
            .forEach((el) => {
                const text = el.querySelector(":scope > svg")?.getAttribute("aria-valuetext");
                if (!text) return;

                const existing = el.querySelector(":scope > p[data-better-uplearn-mastery]");
                if (existing) {
                    if (existing.textContent !== text) existing.textContent = text;
                    return;
                }

                const p = document.createElement("p");
                p.dataset.betterUplearnMastery = "";
                p.textContent = text;
                el.appendChild(p);
            });
    }

    // document
    //     .querySelectorAll('footer')
    //     .forEach((footer) => {
    //     if (footer.innerHTML !== '') {
    //         footer.innerHTML = '';
    //     }
    //     });

    if (document.fullscreenElement &&
        document.fullscreenElement !== document.documentElement) {
        document.exitFullscreen();
    }
}

new MutationObserver(schedulePatch).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["rates", "data-fullscreen", "aria-valuetext"],
});

document.addEventListener("fullscreenchange", () => {
    updateMobileFullscreenButton();
    schedulePatch();
});
patch();