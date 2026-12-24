// ===============================================
// MENU : the marker follows the mouse and the keyboard, then goes back to the current page
// ===============================================

(() => {
    const menu = document.querySelector(".ka-menu");
    const links = [...menu.querySelectorAll(".ka-menu__link")];
    const marker = menu.querySelector(".ka-menu__marker");
    const current = links.find((link) => link.hasAttribute("aria-current")) || links[0];
    const isHome = Boolean(document.querySelector(".ka-hero"));

    const mark = (link) => {
        links.forEach((other) => other.classList.toggle("is-marked", other === link));
        marker.style.setProperty("--top", `${link.offsetTop}px`);
        marker.style.setProperty("--height", `${link.offsetHeight}px`);
    };
    const rest = () => mark(links.find((link) => link === document.activeElement) || current);

    links.forEach((link) => {
        link.addEventListener("pointerenter", () => mark(link));
        link.addEventListener("pointerleave", rest);
        link.addEventListener("focus", () => mark(link));
        link.addEventListener("blur", rest);
    });
    new ResizeObserver(rest).observe(menu.querySelector(".ka-menu__nav"));
    window.addEventListener("ka-text-scale", rest);
    if (document.fonts) document.fonts.ready.then(rest);
    rest();

    // Home: back to the top when we are already there, without the loader when we come from another page
    document.querySelectorAll("[data-home]").forEach((link) => link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (isHome) {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: "instant" });
            return;
        }
        try { sessionStorage.setItem("ka-inside", "yes"); } catch (error) { /* the loader simply plays */ }
    }));
})();

// ===============================================
// SKIP LINK : the first thing reached with the Tab key
// ===============================================

(() => {
    const link = document.querySelector(".ka-skip");
    const target = document.querySelector(link.hash);
    link.addEventListener("click", (event) => {
        event.preventDefault();
        const loader = document.getElementById("skip");
        if (loader && document.documentElement.dataset.loading) loader.click();
        const isStill = document.documentElement.dataset.effects === "off";
        const top = target.getBoundingClientRect().top + window.scrollY;
        // Fixed sections: far enough for their content to be there
        const more = isStill || !Number(link.dataset.offset) ? -110 : link.dataset.offset * window.innerHeight;
        window.scrollTo({ top: top + more, behavior: "instant" });
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
    });
})();
