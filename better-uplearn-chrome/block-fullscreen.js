const deny = () =>
    Promise.reject(new DOMException("Fullscreen is disabled", "NotAllowedError"));

for (const name of [
    "requestFullscreen",
    "webkitRequestFullscreen",
    "mozRequestFullScreen",
]) {
    if (name in Element.prototype) {
        Object.defineProperty(Element.prototype, name, {
            value: deny,
            configurable: true,
            writable: true,
        });
    }
}

Object.defineProperty(Document.prototype, "fullscreenEnabled", {
    get: () => false,
    configurable: true,
});