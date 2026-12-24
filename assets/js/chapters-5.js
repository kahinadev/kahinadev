// ===============================================
// STORY PAGE: CHAPTERS
// Same move for each one: the previous scene slides out, this one slides in,
// then its paragraphs light up one after the other, and the card closes the step.
// ===============================================

(() => {
    const root = document.documentElement;
    const isStill = () => root.dataset.effects === "off";
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const ease = (value) => value * value * (3 - 2 * value);

    // In screens of scroll
    const SWAP = 0.85, START = 0.7, READ = 0.85, HOLD = 0.2, CHANGE = 0.35, CARD = 0.55, REST = 0.4, LEAVE = 1, SOFT = 4;
    const narrow = window.matchMedia("(max-width: 1023px), (orientation: portrait)");

    // One span per word. Screen readers get the plain sentences.
    const split = (text) => {
        const keys = text.dataset.keys.split(",");
        const source = text.textContent.trim();
        const reader = document.createElement("b");
        reader.className = "sr";
        reader.textContent = source;
        text.textContent = "";
        text.append(reader);
        return source.split(" ").map((word) => {
            const span = document.createElement("span");
            span.setAttribute("aria-hidden", "true");
            span.textContent = word;
            const key = keys.indexOf(word.toLowerCase().replace(/[.,]/g, ""));
            if (key > -1) { span.className = "is-key"; keys.splice(key, 1); }
            text.append(span, " ");
            return span;
        });
    };

    // Off the screen, the breathing stops: nothing works for nothing
    const sleeper = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-away", !entry.isIntersecting)));
    document.querySelectorAll(".ka-chapter__scene, .ka-skills__scene").forEach((scene) => sleeper.observe(scene));

    const chapters = [...document.querySelectorAll(".ka-chapter")];
    chapters.forEach((chapter, place) => {
        const before = chapter.previousElementSibling.firstElementChild; // the scene that leaves
        const texts = [...chapter.querySelectorAll(".ka-chapter__text")].map((element) => ({ element, words: split(element) }));
        const card = chapter.querySelector(".ka-chapter__card");
        const rows = [...card.children];
        const cardAt = START + texts.length * (READ + HOLD + CHANGE); // when the card lights up
        const isLast = !chapter.nextElementSibling;
        chapter.style.height = `calc(${Math.round((1 + cardAt + CARD + REST + (isLast ? 0 : LEAVE)) * 100)} * var(--svh, 1svh))`;

        // A step comes from below and leaves upwards
        const show = (element, comes, leaves) => {
            element.style.setProperty("--show", (comes * (1 - leaves)).toFixed(3));
            element.style.setProperty("--rise", `${((1 - comes) * 22 - leaves * 22).toFixed(1)}px`);
        };

        // Phones and tablets: she takes the height left under the words
        const content = chapter.querySelector(".ka-chapter__content");
        const measure = () => chapter.style.setProperty("--words", `${content.offsetTop + content.offsetHeight}px`);
        new ResizeObserver(measure).observe(content);
        window.addEventListener("resize", measure);

        let goal = 0, swap = -1, gliding = false, last = 0;
        const glide = (time) => {
            const step = Math.min(64, time - last || 16);
            last = time;
            swap = swap < 0 || Math.abs(goal - swap) < 0.0015 ? goal : swap + (goal - swap) * (1 - Math.exp(-step / 130));
            chapter.style.setProperty("--in", ease(clamp((swap - 0.26) / 0.74)).toFixed(4));
            before.style.setProperty("--out", ease(clamp(swap / 0.56)).toFixed(4));
            gliding = swap !== goal;
            if (gliding) requestAnimationFrame(glide);
        };

        let waiting = false;
        const update = () => {
            waiting = false;
            if (isStill()) return;
            const done = -chapter.getBoundingClientRect().top / window.innerHeight;
            goal = clamp(done / SWAP);
            if (!gliding) { gliding = true; requestAnimationFrame(glide); }
            texts.forEach(({ element, words }, step) => {
                const from = START + step * (READ + HOLD + CHANGE);
                const comes = step ? clamp((done - from + CHANGE / 2) / (CHANGE / 2)) : 1;
                const stays = step === texts.length - 1 && !narrow.matches; // large screens: the last one stays above the card
                const leaves = stays ? 0 : clamp((done - from - READ - HOLD) / (CHANGE / 2));
                show(element, ease(comes), ease(leaves));
                const position = clamp((done - from) / READ) * (words.length + SOFT);
                words.forEach((word, index) => { word.style.opacity = (0.2 + 0.8 * clamp((position - index) / SOFT)).toFixed(2); });
            });
            show(card, narrow.matches ? ease(clamp((done - cardAt + CHANGE / 2) / (CHANGE / 2))) : 1, 0);
            rows.forEach((row, index) => row.style.setProperty("--lit", (0.2 + 0.8 * clamp(((done - cardAt) / CARD) * rows.length - index)).toFixed(2)));
        };
        const request = () => {
            if (waiting) return;
            waiting = true;
            requestAnimationFrame(update);
        };

        window.addEventListener("scroll", request, { passive: true });
        window.addEventListener("resize", request);
        new MutationObserver(request).observe(root, { attributes: true, attributeFilter: ["data-effects"] });
        update();
    });

    // ---------- The end: back on her bench, the two sentences come together, then she signs ----------
    const finale = document.querySelector(".ka-finale");
    if (!finale) return; // project pages
    const before = finale.previousElementSibling.firstElementChild;
    const content = finale.querySelector(".ka-finale__content");
    const measure = () => finale.style.setProperty("--words", `${content.offsetTop + content.offsetHeight}px`);
    new ResizeObserver(measure).observe(content);
    window.addEventListener("resize", measure);

    let goal = 0, swap = -1, gliding = false, last = 0, waiting = false;
    const glide = (time) => {
        const step = Math.min(64, time - last || 16);
        last = time;
        swap = swap < 0 || Math.abs(goal - swap) < 0.0015 ? goal : swap + (goal - swap) * (1 - Math.exp(-step / 130));
        finale.style.setProperty("--in", ease(clamp((swap - 0.26) / 0.74)).toFixed(4));
        before.style.setProperty("--out", ease(clamp(swap / 0.56)).toFixed(4));
        if (swap > 0.96) finale.classList.add("is-signed"); // written once, it stays
        gliding = swap !== goal;
        if (gliding) requestAnimationFrame(glide);
    };
    const update = () => {
        waiting = false;
        if (isStill()) { finale.classList.add("is-signed"); return; }
        goal = clamp(-finale.getBoundingClientRect().top / window.innerHeight / SWAP);
        if (!gliding) { gliding = true; requestAnimationFrame(glide); }
    };
    const request = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    new MutationObserver(request).observe(root, { attributes: true, attributeFilter: ["data-effects"] });
    update();
})();
