const RATES = "1 2 3 5 10 15 16";
let scheduled = false;

const style = document.createElement("style");
style.textContent = `
  .mastery-circle-progress > svg {
    background: transparent !important;
  }
  .mastery-circle-progress > svg circle:first-of-type {
    opacity: 0.2 !important;
  }
  .mastery-circle-progress > p[data-better-uplearn-mastery] {
    pointer-events: none;
    font-weight: 800;
    line-height: 1;
    padding-left: 0.2rem;
    padding-bottom: 0.1rem;
  }
`;
document.head.appendChild(style);

function schedulePatch() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
        scheduled = false;
        patch();
    });
}

function patch() {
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
            if (footer.innerHTML !== '<br><br>') {
                footer.innerHTML = '<br><br>';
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
