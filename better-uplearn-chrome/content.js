const RATES = "1 2 5 10 16";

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

    if (document.fullscreenElement) document.exitFullscreen();
}

new MutationObserver(patch).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["rates", "data-fullscreen"],
});

document.addEventListener("fullscreenchange", patch);
patch();