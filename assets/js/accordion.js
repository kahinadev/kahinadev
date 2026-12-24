// ===============================================
// SERVICES
// The section stays fixed and the scroll opens the services one by one.
// Hover, click, touch and keyboard still work.
// ===============================================

(() => {
    const services = document.querySelector(".ka-services");
    const about = document.querySelector(".ka-about");
    if (!services) return;

    const root = document.documentElement;
    const screen = services.querySelector(".ka-services__screen");
    const panels = [...services.querySelectorAll(".ka-accordion__panel")];
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");
    const isWide = window.matchMedia("(min-width: 1024px)");
    const accordion = services.querySelector(".ka-accordion");
    let isFixed = false;
    let step = -1;
    let lastScroll = 0;
    let hoverTimer = null;
    let waiting = false;

    const openPanel = (panel) => panels.forEach((item) => {
        const isOpen = item === panel;
        item.classList.toggle("is-active", isOpen);
        item.querySelector(".ka-accordion__trigger").setAttribute("aria-expanded", isOpen);
        item.querySelector(".ka-accordion__body").inert = !isOpen;
    });

    const travel = () => services.offsetHeight - window.innerHeight;

    const update = () => {
        waiting = false;
        const isStill = root.dataset.effects === "off";
        const top = services.getBoundingClientRect().top;
        const covered = !isStill && top <= 1;

        services.classList.toggle("is-pinned", covered);
        if (about) {
            const last = about.querySelector(".ka-about__screen");
            const hidden = Math.max(0, last.offsetHeight - top);
            last.style.setProperty("--hidden", `${hidden.toFixed(1)}px`);
            last.classList.toggle("is-leaving", hidden > 0);
            about.classList.toggle("is-covered", covered);
        }
        document.body.classList.toggle("has-scrolled-content", top < (isFixed ? -travel() : 0) - 20);

        if (isFixed) {
            const progress = Math.min(0.999, Math.max(0, -top / travel()));
            const next = Math.floor(progress * panels.length);
            if (next !== step) {
                step = next;
                openPanel(panels[step]);
            }
        }
    };

    // Fixed only when everything fits on the screen, so nothing can be cut off
    const measure = () => {
        services.classList.remove("is-fixed");
        accordion.style.minHeight = "";
        const inners = panels.map((panel) => panel.querySelector(".ka-accordion__inner"));
        const overflow = Math.max(...inners.map((inner) => inner.scrollHeight - inner.clientHeight));
        let fits;

        if (isWide.matches) {
            if (overflow > 1) accordion.style.minHeight = `${accordion.offsetHeight + overflow + 30}px`;
            fits = overflow <= 1 && screen.scrollHeight <= window.innerHeight + 1;
        } else {
            // Height with the longest service open, whatever is open now
            const bodies = panels.reduce((sum, panel) => sum + panel.querySelector(".ka-accordion__body").offsetHeight, 0);
            const style = getComputedStyle(screen);
            const needed = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
                + accordion.getBoundingClientRect().bottom - screen.firstElementChild.getBoundingClientRect().top
                - bodies + Math.max(...inners.map((inner) => inner.scrollHeight));
            fits = needed <= window.innerHeight;
        }

        isFixed = root.dataset.effects !== "off" && fits;
        services.classList.toggle("is-fixed", isFixed);
        step = -1;
        update();
    };

    const request = () => {
        lastScroll = performance.now();
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    };

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("ka-text-scale", measure);
    new MutationObserver(measure).observe(root, { attributes: true, attributeFilter: ["data-effects"] });

    panels.forEach((panel, index) => {
        // Click: also moves the scroll to that service, so both stay in step
        panel.querySelector(".ka-accordion__trigger").addEventListener("click", () => {
            clearTimeout(hoverTimer);
            openPanel(panel);
            if (!isFixed) return;
            step = index;
            window.scrollTo({ top: services.offsetTop + travel() * ((index + 0.5) / panels.length), behavior: "instant" });
        });

        // Only a real mouse movement opens a tab, never the tabs sliding under a still mouse
        panel.addEventListener("pointermove", (event) => {
            if (!canHover.matches || event.pointerType !== "mouse" || panel.classList.contains("is-active")) return;
            if (performance.now() - lastScroll < 350) return;
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(() => openPanel(panel), 110);
        });
        panel.addEventListener("pointerleave", () => clearTimeout(hoverTimer));
    });

    openPanel(panels[0]);
    measure();
    if (document.fonts) document.fonts.ready.then(measure);
})();
