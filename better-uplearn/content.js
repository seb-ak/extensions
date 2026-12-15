const RATES = "1 2 3 5 10 15 16";
const DEFAULT_EQ_URL = "https://pmt.physicsandmathstutor.com/download/Physics/A-level/Past-Papers/AQA/Data%20Sheet.pdf";
const PDF_VIEWER_PARAMS = "#toolbar=0&navpanes=0&view=FitW";
const EQ_KEY = "better-uplearn-eq-url";
const TB_KEY = "better-uplearn-pdf-toolbar";
const CALC_HEIGHT_KEY = "better-uplearn-calculator-height";
const EQ_HEIGHT_KEY = "better-uplearn-equation-sheet-height";
const DEFAULT_TOOLBAR = 64;
const MAX_TOOLBAR = 300;
const DEFAULT_CALC_HEIGHT = 380;
const DEFAULT_EQ_HEIGHT = 480;
const MIN_PANEL_HEIGHT = 100;
const MAX_PANEL_HEIGHT = 1000;
let scheduled = false;

const style = document.createElement("style");
style.textContent = `
  :root {
    --border-colour-better-uplearn: #C6EFF4;
    --bu-calculator-height: 380px;
    --bu-equation-sheet-height: 480px;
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
    display: none;
    flex-direction: column;
    border-top: 1px solid var(--border-colour-better-uplearn);
    background: #1b1b1b;
    z-index: 1000;
    overflow: hidden !important;
    overscroll-behavior: contain;
    touch-action: none;
  }
  #persistent-eq.open { display: flex; }
  #persistent-eq iframe {
    flex: 1;
    width: 100%;
    border: 0;
    overscroll-behavior: contain;
    touch-action: none;
  }
  /* only PDFs have a viewer toolbar to push out of view */
  #persistent-eq.is-pdf iframe {
    margin-top: calc(-1 * var(--bu-pdf-toolbar, 64px));
    height: calc(100% + var(--bu-pdf-toolbar, 64px));
  }

  /* calculator open: sheet sits above it and is shorter */
  body.calc-open #persistent-eq {
    bottom: var(--bu-calculator-height, 380px);
    height: 100px;
  }

  #persistent-calc {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: var(--bu-calculator-height, 380px);
    display: none;
    flex-direction: column;
    border-top: 1px solid var(--border-colour-better-uplearn);
    background: #1b1b1b;
    z-index: 1000;
    overscroll-behavior: contain;
    touch-action: none;
  }
  #persistent-calc.open { display: flex; }
  #persistent-calc iframe {
    flex: 1;
    width: 100%;
    border: 0;
    overscroll-behavior: contain;
    touch-action: none;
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

  body.calc-open, body.eq-open { padding-bottom: 400px; }
  body.calc-open.eq-open { padding-bottom: 700px; }


  @media (orientation: landscape) {
    #persistent-calc {
      left: 0;
      right: 50%;
      width: 50%;
      height: var(--bu-calculator-height, 380px);
    }
    #persistent-eq,
    body.calc-open #persistent-eq {
      left: 50%;
      right: 0;
      bottom: 0;
      width: 50%;
      height: var(--bu-equation-sheet-height, 480px);
    }

    /* only one stack of height needed now, whether one or both are open */
    body.calc-open, body.eq-open,
    body.calc-open.eq-open { padding-bottom: 400px; }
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
  #better-uplearn-settings .bu-inline { display: flex; gap: 8px; align-items: center; }
  #better-uplearn-settings .bu-inline input { flex: 1; min-width: 0; }
  #better-uplearn-settings .bu-inline #bu-tb-size,
  #better-uplearn-settings .bu-inline #bu-calc-height,
  #better-uplearn-settings .bu-inline #bu-eq-height { flex: 0 1 120px; }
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
        if (!eqDarkStyle.isConnected) parent.appendChild(eqDarkStyle);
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

function getStoredPanelHeight(key, defaultHeight) {
    try {
        const n = Number(localStorage.getItem(key));
        return Number.isInteger(n) &&
            n >= MIN_PANEL_HEIGHT && n <= MAX_PANEL_HEIGHT ? n : defaultHeight;
    } catch {
        return defaultHeight;
    }
}

function getCalcHeight() {
    return getStoredPanelHeight(CALC_HEIGHT_KEY, DEFAULT_CALC_HEIGHT);
}

function getEqHeight() {
    return getStoredPanelHeight(EQ_HEIGHT_KEY, DEFAULT_EQ_HEIGHT);
}

function applyPanelHeights() {
    const root = document.documentElement;
    root.style.setProperty("--bu-calculator-height", getCalcHeight() + "px");
    root.style.setProperty("--bu-equation-sheet-height", getEqHeight() + "px");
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
calc.innerHTML = '<button id="calc-close" type="button" style="z-index:1001;">✕ Close</button>';
document.body.appendChild(calc);

const eq = document.createElement("div");
eq.id = "persistent-eq";
eq.innerHTML = '<button id="eq-close" type="button" style="z-index:1001;">✕ Close</button>';
document.body.appendChild(eq);

function stopPanelTouchScroll(e) {
    e.preventDefault();
}

function guardPanelTouchScroll(panel) {
    panel.addEventListener("touchmove", stopPanelTouchScroll, {
        capture: true,
        passive: false,
    });
    const iframe = panel.querySelector("iframe");
    if (iframe) {
        iframe.addEventListener("touchmove", stopPanelTouchScroll, {
            capture: true,
            passive: false,
        });
    }
}

guardPanelTouchScroll(calc);
guardPanelTouchScroll(eq);

let lastDetectedTouchStart = null;
let pageTouchScrollAllowed = false;
let scrollAllowTimer = null;
let lastAllowedPageScroll = {
    x: window.scrollX,
    y: window.scrollY,
};

function restoreLastAllowedPageScroll() {
    if (window.scrollX === lastAllowedPageScroll.x &&
        window.scrollY === lastAllowedPageScroll.y) return;
    window.scrollTo(lastAllowedPageScroll.x, lastAllowedPageScroll.y);
}

function detectTouchStart(e) {
    if (e.pointerType && e.pointerType !== "touch") return;
    const target = e.target;
    const source = calc.contains(target)
        ? "calculator"
        : eq.contains(target)
            ? "equation sheet"
            : "main page";
    const now = performance.now();
    if (lastDetectedTouchStart &&
        lastDetectedTouchStart.source === source &&
        now - lastDetectedTouchStart.time < 50) return;
    lastDetectedTouchStart = { source, time: now };
    pageTouchScrollAllowed = source === "main page";
    if (pageTouchScrollAllowed) {
        lastAllowedPageScroll = { x: window.scrollX, y: window.scrollY };
    }
    console.info("[Better UpLearn] touch started on", source, target);
}

function expirePageTouchScroll() {
    clearTimeout(scrollAllowTimer);
    scrollAllowTimer = setTimeout(() => {
        pageTouchScrollAllowed = false;
    }, 250);
}

window.addEventListener("pointerdown", detectTouchStart, {
    capture: true,
    passive: true,
});
window.addEventListener("touchstart", detectTouchStart, {
    capture: true,
    passive: true,
});
window.addEventListener("touchend", () => {
    if (pageTouchScrollAllowed) expirePageTouchScroll();
}, { capture: true, passive: true });
window.addEventListener("touchcancel", () => {
    if (pageTouchScrollAllowed) expirePageTouchScroll();
}, { capture: true, passive: true });
window.addEventListener("wheel", () => {
    pageTouchScrollAllowed = true;
    lastAllowedPageScroll = { x: window.scrollX, y: window.scrollY };
    requestAnimationFrame(() => {
        pageTouchScrollAllowed = false;
    });
}, { capture: true, passive: true });

window.addEventListener("scroll", () => {
    if (pageTouchScrollAllowed) {
        lastAllowedPageScroll = { x: window.scrollX, y: window.scrollY };
        expirePageTouchScroll();
    } else {
        restoreLastAllowedPageScroll();
    }
}, { passive: true });

function preservePageScroll() {
    const position = { x: window.scrollX, y: window.scrollY };
    requestAnimationFrame(() => window.scrollTo(position.x, position.y));
}


function releaseEq() {
    const f = eq.querySelector("iframe");
    if (!f) return;
    f.style.pointerEvents = "none";
    setTimeout(() => { f.style.pointerEvents = ""; }, 60);
}

// releasing anywhere outside the sheet ends the drag inside it
["mouseup", "pointerup", "pointercancel", "touchend", "touchcancel"].forEach((type) => {
    document.addEventListener(type, (e) => {
        if (!eq.contains(e.target)) releaseEq();
    }, true);
});

// leaving the sheet mid-drag also ends it
eq.addEventListener("mouseleave", releaseEq);
eq.addEventListener("pointerleave", releaseEq);

function applyEq() {
    const url = getEqUrl();
    eq.classList.toggle("is-pdf", isPdf(url));
    eq.style.setProperty("--bu-pdf-toolbar", getToolbarSize() + "px");
    const f = eq.querySelector("iframe");
    if (f) f.src = eqSrc(url);
}
applyEq();
applyPanelHeights();

function setCalc(open) {
    if (open) preservePageScroll();
    if (open && !calc.querySelector("iframe")) {
        const f = document.createElement("iframe");
        f.src = "https://www.desmos.com/scientific";
        f.title = "Scientific Calculator";
        calc.appendChild(f);
        guardPanelTouchScroll(calc);
    }
    calc.classList.toggle("open", open);
    document.body.classList.toggle("calc-open", open);
}
function setEq(open) {
    if (open) preservePageScroll();
    if (open && !eq.querySelector("iframe")) {
        const f = document.createElement("iframe");
        f.src = eqSrc(getEqUrl());
        f.title = "Equation sheet";
        eq.appendChild(f);
        guardPanelTouchScroll(eq);
    }
    eq.classList.toggle("open", open);
    document.body.classList.toggle("eq-open", open);
}


// ---------- settings menu ----------

const settings = document.createElement("dialog");
settings.id = "better-uplearn-settings";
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
      <label for="bu-calc-height">Calculator height (px)</label>
      <div class="bu-inline">
        <input id="bu-calc-height" type="number" min="100" max="1000" step="1" inputmode="numeric" autocomplete="off">
        <button type="button" class="bu-secondary" id="bu-calc-height-reset"><span>Reset</span></button>
      </div>
    </div>
    <div class="bu-field">
      <label for="bu-eq-height">Equation sheet height (px)</label>
      <div class="bu-inline">
        <input id="bu-eq-height" type="number" min="100" max="1000" step="1" inputmode="numeric" autocomplete="off">
        <button type="button" class="bu-secondary" id="bu-eq-height-reset"><span>Reset</span></button>
      </div>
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
const calcHeightInput = settings.querySelector("#bu-calc-height");
const eqHeightInput = settings.querySelector("#bu-eq-height");
const eqNote = settings.querySelector("#bu-eq-note");

function setNote(text) { eqNote.textContent = text; }

function setSettings(open) {
    if (open) {
        eqInput.value = getEqUrl();
        tbInput.value = getToolbarSize();
        calcHeightInput.value = getCalcHeight();
        eqHeightInput.value = getEqHeight();
        setNote("");
        if (!settings.open) settings.showModal();
        eqInput.focus({ preventScroll: true });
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

    const calcRaw = calcHeightInput.value.trim();
    const calcHeight = Number(calcRaw);
    if (calcRaw === "" || !Number.isInteger(calcHeight) ||
        calcHeight < MIN_PANEL_HEIGHT || calcHeight > MAX_PANEL_HEIGHT) {
        setNote("Calculator height must be a whole number from " +
            MIN_PANEL_HEIGHT + " to " + MAX_PANEL_HEIGHT + ".");
        return;
    }

    const eqRaw = eqHeightInput.value.trim();
    const eqHeight = Number(eqRaw);
    if (eqRaw === "" || !Number.isInteger(eqHeight) ||
        eqHeight < MIN_PANEL_HEIGHT || eqHeight > MAX_PANEL_HEIGHT) {
        setNote("Equation sheet height must be a whole number from " +
            MIN_PANEL_HEIGHT + " to " + MAX_PANEL_HEIGHT + ".");
        return;
    }

    try {
        localStorage.setItem(EQ_KEY, url);
        localStorage.setItem(TB_KEY, String(size));
        localStorage.setItem(CALC_HEIGHT_KEY, String(calcHeight));
        localStorage.setItem(EQ_HEIGHT_KEY, String(eqHeight));
    } catch {
        setNote("Couldn't save to browser storage.");
        return;
    }
    eqInput.value = url;
    applyEq();
    applyPanelHeights();
    setNote(isPdf(url) ? "Saved." : "Saved. Toolbar size only applies to PDFs.");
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

function resetCalcHeight() {
    try { localStorage.removeItem(CALC_HEIGHT_KEY); } catch {}
    calcHeightInput.value = DEFAULT_CALC_HEIGHT;
    applyPanelHeights();
    setNote("Calculator height reset to default.");
}

function resetEqHeight() {
    try { localStorage.removeItem(EQ_HEIGHT_KEY); } catch {}
    eqHeightInput.value = DEFAULT_EQ_HEIGHT;
    applyPanelHeights();
    setNote("Equation sheet height reset to default.");
}

settings.querySelector("#bu-eq-save").addEventListener("click", saveSettings);
settings.querySelector("#bu-eq-reset").addEventListener("click", resetEqUrl);
settings.querySelector("#bu-tb-reset").addEventListener("click", resetToolbar);
settings.querySelector("#bu-calc-height-reset").addEventListener("click", resetCalcHeight);
settings.querySelector("#bu-eq-height-reset").addEventListener("click", resetEqHeight);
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
             e.target === calcHeightInput || e.target === eqHeightInput)) saveSettings();
    });
});


// ---------- tools bar ----------

document.addEventListener("click", (e) => {
    if (e.target.closest("#calc-close")) { setCalc(false); return; }
    if (e.target.closest("#eq-close")) { setEq(false); return; }
    const btn = e.target.closest('[data-testid="quiz-tools"] button');
    if (!btn) return;
    e.stopPropagation();
    e.preventDefault();
    if (btn.hasAttribute("data-eq-btn")) setEq(!eq.classList.contains("open"));
    else if (btn.hasAttribute("data-settings-btn")) setSettings(true);
    else setCalc(!calc.classList.contains("open"));
}, true);

const GEAR_SVG_INNER =
    '<circle cx="12" cy="12" r="3"></circle>' +
    '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>';


function schedulePatch() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
        scheduled = false;
        patch();
    });
}

function patch() {
    const tools = document.querySelector('[data-testid="quiz-tools"]');
    if (tools) {
        const src = tools.querySelector("button");
        if (src) {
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
                if (label) label.textContent = "Settings";
                const oldSvg = b.querySelector("svg");
                if (oldSvg) {
                    const gear = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                    gear.setAttribute("class", oldSvg.getAttribute("class") || "");
                    gear.setAttribute("viewBox", "0 0 24 24");
                    gear.setAttribute("width", oldSvg.getAttribute("width") || "20");
                    gear.setAttribute("height", oldSvg.getAttribute("height") || "20");
                    gear.setAttribute("fill", "none");
                    gear.setAttribute("stroke", "currentColor");
                    gear.setAttribute("stroke-width", "2");
                    gear.setAttribute("stroke-linecap", "round");
                    gear.setAttribute("stroke-linejoin", "round");
                    gear.innerHTML = GEAR_SVG_INNER;
                    oldSvg.replaceWith(gear);
                }
                b.style.marginLeft = "0.5rem";
                tools.appendChild(b);
            }
        }
    }

    document.querySelectorAll("media-playback-rate-button").forEach((btn) => {
        if (btn.getAttribute("rates") !== RATES) btn.setAttribute("rates", RATES);
    });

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

    document
        .querySelectorAll('footer')
        .forEach((footer) => {
        if (footer.innerHTML !== '') {
            footer.innerHTML = '';
        }
        });

    if (document.fullscreenElement) document.exitFullscreen();
}

new MutationObserver(schedulePatch).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["rates", "data-fullscreen", "aria-valuetext"],
});

document.addEventListener("fullscreenchange", schedulePatch);
patch();