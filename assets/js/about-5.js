// ===============================================
// ABOUT (home preview)
// ===============================================

(() => {
    const hero = document.querySelector(".ka-hero");
    const about = document.querySelector(".ka-about");
    if (!hero || !about) return;

    const text = about.querySelector(".ka-about__text");
    const cta = about.querySelector(".ka-about__cta");
    const isStill = () => document.documentElement.dataset.effects === "off";
    const clamp = (value) => Math.min(1, Math.max(0, value));

    // One span per word. Screen readers still get the plain sentences.
    const keys = (text.dataset.keys || "").split(",");
    const source = text.textContent.trim().replace(/[ \n]+/g, " ");
    text.innerHTML = `<b class="sr">${source}</b>`;
    text.querySelector("b").textContent = source;
    let introduced = false;
    const words = source.split(" ").map((word) => {
        const span = document.createElement("span");
        span.setAttribute("aria-hidden", "true");
        span.textContent = word;
        const key = keys.indexOf(word.toLowerCase().replace(/[.,:\u00a0]/g, ""));
        if (key > -1) {
            span.className = "is-key";
            keys.splice(key, 1); // only the first time the word appears
        }
        text.append(span, " ");
        if (!introduced && word.endsWith(".")) { text.append(document.createElement("br")); introduced = true; } // her name and her job stay together
        return span;
    });

    const LAST_WORD = 0.8;  // part of the scroll where the last word is lit
    const SOFT = 4;         // words lighting up at the same time
    const PER_WORD = 6.3;   // scroll per word, in % of the screen height
    const READING = ((words.length + SOFT) * PER_WORD) / 100; // in screens
    const narrow = window.matchMedia("(max-width: 1023px), (orientation: portrait)");
    const tablet = window.matchMedia("(min-width: 768px) and (max-width: 1023px)");
    const avatar = about.querySelector(".ka-about__avatar");
    let waiting = false;

    // Phones and tablets: one more screen, where she takes the place of the words
    const resize = () => {
        about.style.height = `calc(${Math.round(200 + READING * 100 + (narrow.matches ? 110 : 0))} * var(--svh, 1svh))`;
        about.style.setProperty("--text-height", `${text.scrollHeight}px`);
    };
    resize();
    document.fonts.ready.then(resize);
    window.addEventListener("resize", resize);
    window.addEventListener("ka-text-scale", resize);

    const update = () => {
        waiting = false;
        if (isStill()) {
            hero.classList.remove("is-covered");
            return;
        }
        const top = about.getBoundingClientRect().top;
        const screen = window.innerHeight;
        const progress = clamp(-top / (READING * screen));
        const end = narrow.matches ? clamp((-top / screen - READING * 0.84) / 0.55) : 0;
        const position = (progress / LAST_WORD) * (words.length + SOFT);

        const hidden = Math.max(0, hero.offsetHeight - top);
        hero.style.setProperty("--hidden", `${hidden.toFixed(1)}px`);
        hero.classList.toggle("is-leaving", hidden > 0);
        hero.style.setProperty("--cover", clamp(1 - top / screen).toFixed(3));
        hero.classList.toggle("is-covered", top <= 1);
        about.style.setProperty("--arrive", clamp(((tablet.matches ? 0.45 : 0) - top / screen) / 0.45).toFixed(3)); // the avatar comes back once the hero is gone, sooner on a tablet
        about.classList.toggle("is-pinned", top <= 1);
        words.forEach((word, index) => {
            word.style.opacity = (0.2 + 0.8 * clamp((position - index) / SOFT)).toFixed(2);
        });
        about.style.setProperty("--end", (end * end * (3 - 2 * end)).toFixed(4));
        if (narrow.matches) about.style.setProperty("--seen", clamp((avatar.clientHeight - 60) / 90).toFixed(3)); // no room: the words come first
        cta.classList.toggle("is-on", narrow.matches ? end > 0.5 : progress > LAST_WORD + 0.02);
    };

    const request = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    };

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    new MutationObserver(request).observe(document.documentElement, { attributes: true, attributeFilter: ["data-effects"] });

    // Keyboard: reaching the button shows the end of the text
    cta.addEventListener("focusin", () => {
        if (!isStill()) window.scrollTo(0, about.offsetTop + about.offsetHeight - 2 * window.innerHeight);
    });

    // The hero is sticky, so its links scroll to the very top
    document.querySelectorAll('a[href="#introduction"]').forEach((link) => link.addEventListener("click", (event) => {
        event.preventDefault();
        window.scrollTo(0, 0);
    }));

    update();
})();
