// ===============================================
// UNMASK
// The avatar lowers her mask when the button is hovered or focused.
// Without a mouse: a tap on her does it, and the button does it before opening the page.
// ===============================================

(() => {
    const avatar = document.querySelector(".ka-about__avatar");
    const button = document.querySelector("#unmask");
    if (!avatar || !button) return;

    const DURATION = 620;
    const PATCH = { x: 405, y: 330, width: 660, height: 865, columns: 3, count: 9 };
    const image = avatar.querySelector("img");
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const frames = new Image();
    let isReady = false;
    let target = 0;    // 0: mask on, 1: mask lowered
    let progress = 0;
    let shown = -1;
    let raf = 0;
    let lastTime = 0;

    const draw = () => {
        const eased = progress * progress * (3 - 2 * progress);
        const index = Math.round(eased * PATCH.count);
        if (index === shown) return;
        shown = index;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0);
        if (!index) return;
        const cell = index - 1;
        const { x, y, width, height, columns } = PATCH;
        const inset = 5; // skips the very edge of each frame, where the compression mixes two of them
        const w = width - 2 * inset;
        const h = height - 2 * inset;
        context.clearRect(x + inset, y + inset, w, h);
        context.drawImage(frames, (cell % columns) * width + inset, Math.floor(cell / columns) * height + inset, w, h, x + inset, y + inset, w, h);
    };

    const play = (time) => {
        const step = Math.min(50, time - lastTime) / DURATION;
        lastTime = time;
        progress = target ? Math.min(1, progress + step) : Math.max(0, progress - step);
        draw();
        if (progress !== target) raf = requestAnimationFrame(play);
    };

    const setMask = (isLowered) => {
        target = isLowered ? 1 : 0;
        if (!isReady) return;
        cancelAnimationFrame(raf);
        if (document.documentElement.dataset.effects === "off") {
            progress = target;
            draw();
            return;
        }
        lastTime = performance.now();
        raf = requestAnimationFrame(play);
    };

    button.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") setMask(true); });
    button.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") setMask(false); });
    button.addEventListener("focus", () => { if (button.matches(":focus-visible")) setMask(true); });
    button.addEventListener("blur", () => setMask(false));

    // Touch
    avatar.addEventListener("click", () => setMask(!target));
    button.addEventListener("click", (event) => {
        const isStill = document.documentElement.dataset.effects === "off";
        if (canHover.matches || !isReady || isStill || progress === 1) return;
        event.preventDefault();
        setMask(true);
        setTimeout(() => { window.location.href = button.href; }, DURATION + 350);
    });
    window.addEventListener("pageshow", (event) => { if (event.persisted) setMask(false); });

    const load = () => {
        frames.src = (image.currentSrc || image.src).replace("unmask-base", "unmask-steps");
        return Promise.all([image.decode(), frames.decode()]);
    };

    // Only when she gets close to the screen: nothing is downloaded for people who stay on the hero
    const loaded = new Promise((done) => {
        const watcher = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            watcher.disconnect();
            image.loading = "eager";
            done();
        }, { rootMargin: "-3% 0px" });
        watcher.observe(document.querySelector(".ka-about"));
    });
    loaded.then(load).then(() => {
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.setAttribute("aria-hidden", "true");
        image.after(canvas);
        isReady = true;
        draw();
        avatar.classList.add("is-ready");
        if (target) setMask(true);
    }).catch(() => {}); // the still image stays if a file is missing
})();
