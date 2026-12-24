// ===============================================
// SCREEN HEIGHT
// Some phone browsers cover the bottom of the page with their bar and still count it in svh.
// A hidden fixed block gives the height that is really visible.
// Runs first, before the sections read their size.
// ===============================================

(() => {
    const root = document.documentElement;
    if (!window.matchMedia("(hover: none)").matches) return;

    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;bottom:0;left:0;width:0;visibility:hidden;pointer-events:none";
    probe.setAttribute("aria-hidden", "true");
    document.body.append(probe);

    let width = 0, height = 0;
    const measure = () => {
        const visible = Math.min(probe.clientHeight, window.innerHeight, window.visualViewport && window.visualViewport.scale === 1 ? window.visualViewport.height : Infinity);
        if (window.innerWidth !== width) { width = window.innerWidth; height = 0; } // phone turned
        if (!visible || (height && visible >= height)) return; // keeps the smallest, so nothing jumps when the bar hides
        height = visible;
        root.style.setProperty("--svh", `${height / 100}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", measure);
})();
