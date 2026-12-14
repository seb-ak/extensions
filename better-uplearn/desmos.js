/* ---------- dark mode colours (only applied when Dark Reader is active) ---------- */

const DARK_CSS = `
html:root body .dcg-calc-basic-main-wrapper,
html:root body .dcg-calc-basic-main,
html:root body .dcg-basic-keypad-area,
html:root body .dcg-basic-keypad-container,
html:root body .dcg-basic-keypad,
html:root body .dcg-keypad-control-bar,
html:root body .dcg-basic-list-container,
html:root body .dcg-scientific-container {
    background-color: #1b1b1b !important;
    background-image: none !important;
}

html:root body .dcg-keypad-btn.dcg-btn-light-on-gray {
    background-color: #2b2b2b !important;
    background-image: none !important;
    color: #e8e6e3 !important;
}
html:root body .dcg-keypad-btn.dcg-btn-dark-on-gray {
    background-color: #202020 !important;
    background-image: none !important;
    color: #e8e6e3 !important;
}
html:root body .dcg-keypad-btn.dcg-btn-blue {
    background-color: #2f72dc !important;
    background-image: none !important;
}

html:root body .dcg-keypad-btn *,
html:root body .dcg-keypad-btn .dcg-mq-root-block,
html:root body .dcg-keypad-btn var,
html:root body .dcg-keypad-btn .dcg-mq-operator-name,
html:root body .dcg-keypad-control-btn {
    color: #e8e6e3 !important;
}

html:root body .dcg-keypad-btn svg path {
    fill: #e8e6e3 !important;
}

html:root body .dcg-keypad-btn .dcg-mq-fraction,
html:root body .dcg-keypad-btn .dcg-mq-numerator,
html:root body .dcg-keypad-btn .dcg-mq-sqrt-stem {
    border-color: #e8e6e3 !important;
}

/* dark hairline between buttons (same selector as the layout rule so it wins) */
html:root body .dcg-keypad-btn-container > .dcg-keypad-btn {
    border-color: #1b1b1b !important;
}
`;

const darkStyle = document.createElement("style");
darkStyle.id = "better-uplearn-desmos-dark";
darkStyle.textContent = DARK_CSS;

function darkReaderActive() {
    const root = document.documentElement;
    return (
        root.hasAttribute("data-darkreader-mode") ||
        root.hasAttribute("data-darkreader-scheme") ||
        !!document.querySelector('meta[name="darkreader"]') ||
        !!document.querySelector("style.darkreader")
    );
}

function syncDarkStyles() {
    const parent = document.head || document.documentElement;
    if (darkReaderActive()) {
        // (re)appending keeps the tag after Dark Reader's own styles
        if (darkStyle.parentNode !== parent || darkStyle.nextSibling) {
            parent.appendChild(darkStyle);
        }
    } else if (darkStyle.isConnected) {
        darkStyle.remove();
    }
}

syncDarkStyles();
document.addEventListener("DOMContentLoaded", syncDarkStyles);
window.addEventListener("load", syncDarkStyles);

// Dark Reader can be toggled at any time, so watch for it
new MutationObserver(syncDarkStyles).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-darkreader-mode", "data-darkreader-scheme"],
    childList: true,
});
new MutationObserver(syncDarkStyles).observe(document.head || document.documentElement, {
    childList: true,
});

/* ---------- layout (always applied): no gaps between buttons ---------- */

const LAYOUT_CSS = `
html:root body .dcg-keypad-btn-container {
    position: relative !important;
    padding: 0 !important;
    margin: 0 !important;
}
html:root body .dcg-keypad-row {
    gap: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
}
html:root body .dcg-keypad-btn-container > .dcg-keypad-btn {
    position: absolute !important;
    inset: 0 !important;
    width: 100% !important;
    height: 100% !important;
    margin: 0 !important;
    border-radius: 0 !important;
    box-sizing: border-box !important;
    border: 1px solid rgba(128, 128, 128, 0.25) !important;
}
`;

const layoutStyle = document.createElement("style");
layoutStyle.id = "better-uplearn-desmos-layout";
layoutStyle.textContent = LAYOUT_CSS;

function injectLayout() {
    if (!layoutStyle.isConnected) {
        (document.head || document.documentElement).appendChild(layoutStyle);
    }
}
injectLayout();
document.addEventListener("DOMContentLoaded", injectLayout);

/* ---------- ×10^ button (replaces the a/b fraction key) ---------- */

const X10_SEQUENCE = ["multiplication", "1", "0", "a^b"]; // ×  1  0  ^
let x10Running = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tapKey(key, pointerType) {
    const el = document.querySelector(
        `.dcg-keypad-btn[data-keypad-key="${key}"]:not([data-x10])`
    );
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;

    if (pointerType === "touch" && typeof Touch !== "undefined") {
        try {
            const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
            const base = { bubbles: true, cancelable: true, view: window };
            el.dispatchEvent(new TouchEvent("touchstart", {
                ...base, touches: [t], targetTouches: [t], changedTouches: [t],
            }));
            await sleep(0);
            el.dispatchEvent(new TouchEvent("touchend", {
                ...base, touches: [], targetTouches: [], changedTouches: [t],
            }));
            await sleep(0);
            return;
        } catch (err) { /* fall through to mouse events */ }
    }

    const opts = {
        bubbles: true, cancelable: true, view: window,
        clientX: x, clientY: y,
        pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0,
    };
    el.dispatchEvent(new PointerEvent("pointerdown", opts));
    el.dispatchEvent(new MouseEvent("mousedown", opts));
    await sleep(0);
    el.dispatchEvent(new PointerEvent("pointerup", opts));
    el.dispatchEvent(new MouseEvent("mouseup", opts));
    el.dispatchEvent(new MouseEvent("click", opts));
    await sleep(0);
}

["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click"].forEach((type) => {
    document.addEventListener(type, async (e) => {
        if (!e.isTrusted) return;                      // ignore our own synthetic events
        if (!e.target.closest?.("[data-x10]")) return;
        e.stopImmediatePropagation();                  // keep Desmos from running the a/b key
        if (type === "mousedown") e.preventDefault();  // keep focus; never cancel touch events
        if (type === "pointerup" && !x10Running) {     // fires for mouse, touch and pen
            x10Running = true;
            for (const k of X10_SEQUENCE) await tapKey(k, e.pointerType);
            x10Running = false;
        }
    }, true);
});

function patchX10Button() {
    const btn = document.querySelector('.dcg-keypad-btn[data-keypad-key="a/b"]');
    if (!btn || btn.hasAttribute("data-x10")) return;
    btn.setAttribute("data-x10", "");
    btn.setAttribute("aria-label", "Times ten to the power");
    const content = btn.querySelector(".dcg-keypad-btn-content");
    if (content) content.innerHTML = '<span style="font-size:15px">×10<sup>b</sup></span>';
}

// Desmos re-renders the keypad (e.g. when you switch tabs), so re-apply the change
new MutationObserver(patchX10Button).observe(document.documentElement, {
    childList: true,
    subtree: true,
});
document.addEventListener("DOMContentLoaded", patchX10Button);