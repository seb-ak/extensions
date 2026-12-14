const RATES = "1 2 3 5 10 15 16";
let scheduled = false;

const style = document.createElement("style");
style.textContent = `
  :root {
    --border-colour-better-uplearn: #C6EFF4;
  }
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
    height: 480px;
    display: none;
    flex-direction: column;
    border-top: 1px solid var(--border-colour-better-uplearn);
    background: #1b1b1b;
    z-index: 1000;
    overflow: hidden !important;
  }
  #persistent-eq.open { display: flex; }
  #persistent-eq iframe {
    flex: 1;
    width: 100%;
    border: 0;
    margin-top: -32px;
    height: calc(100% + 32px);
  }
  
  /* calculator open: sheet sits above it and is shorter */
  body.calc-open #persistent-eq { bottom: 380px; height: 100px; }

  #persistent-calc {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 380px;
    display: none;
    flex-direction: column;
    border-top: 1px solid var(--border-colour-better-uplearn);
    background: #1b1b1b;
    z-index: 1000;
  }
  #persistent-calc.open { display: flex; }
  #persistent-calc iframe { flex: 1; width: 100%; border: 0; }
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
      height: 380px;
    }
    #persistent-eq,
    body.calc-open #persistent-eq {
      left: 50%;
      right: 0;
      bottom: 0;
      width: 50%;
      height: 380px;
    }
  
    /* only one stack of height needed now, whether one or both are open */
    body.calc-open, body.eq-open,
    body.calc-open.eq-open { padding-bottom: 400px; }
  }

`;
document.head.appendChild(style);

// invert the PDF viewer only while Dark Reader is active
const eqDarkStyle = document.createElement("style");
eqDarkStyle.id = "better-uplearn-eq-dark";
eqDarkStyle.textContent = `
  #persistent-eq iframe {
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





const calc = document.createElement("div");
calc.id = "persistent-calc";
calc.innerHTML = '<button id="calc-close" type="button" style="z-index:1001;">✕ Close</button>';
document.body.appendChild(calc);

const EQ_URL = "https://pmt.physicsandmathstutor.com/download/Physics/A-level/Past-Papers/AQA/Data%20Sheet.pdf#toolbar=0&navpanes=0&view=FitW";
const eq = document.createElement("div");
eq.id = "persistent-eq";
eq.innerHTML = '<button id="eq-close" type="button" style="z-index:1001;">✕ Close</button>';
document.body.appendChild(eq);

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

function setCalc(open) {
    if (open && !calc.querySelector("iframe")) {
        const f = document.createElement("iframe");
        f.src = "https://www.desmos.com/scientific";
        f.title = "Scientific Calculator";
        calc.appendChild(f);
    }
    calc.classList.toggle("open", open);
    document.body.classList.toggle("calc-open", open);
}
function setEq(open) {
    if (open && !eq.querySelector("iframe")) {
        const f = document.createElement("iframe");
        f.src = EQ_URL;
        f.title = "Equation sheet";
        eq.appendChild(f);
    }
    eq.classList.toggle("open", open);
    document.body.classList.toggle("eq-open", open);
}

document.addEventListener("click", (e) => {
    if (e.target.closest("#calc-close")) { setCalc(false); return; }
    if (e.target.closest("#eq-close")) { setEq(false); return; }
    const btn = e.target.closest('[data-testid="quiz-tools"] button');
    if (!btn) return;
    e.stopPropagation();
    e.preventDefault();
    if (btn.hasAttribute("data-eq-btn")) setEq(!eq.classList.contains("open"));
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

function patch() {
    const tools = document.querySelector('[data-testid="quiz-tools"]');
    if (tools && !tools.querySelector("[data-eq-btn]")) {
        const src = tools.querySelector("button");
        if (src) {
            const b = src.cloneNode(true);
            b.setAttribute("data-eq-btn", "");
            const label = b.querySelector("span");
            if (label) label.textContent = "Equation sheet";
            b.style.marginLeft = "0.5rem";
            tools.appendChild(b);
        }
    }
    
    // const tools = document.querySelector('[data-testid="quiz-tools"]');
    // const footerEl = document.querySelector("footer");
    // if (tools && footerEl && tools.nextElementSibling !== footerEl) {
    //     footerEl.parentElement.insertBefore(tools, footerEl);
    // }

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
