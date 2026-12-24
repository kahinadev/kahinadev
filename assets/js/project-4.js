// ===============================================
// PROJECT PAGE
// ===============================================

(() => {
    const root = document.documentElement;
    const isStill = () => root.dataset.effects === "off";
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const ease = (value) => value * value * (3 - 2 * value);
    const SWAP = 0.85; // same move as the story page

    // Follows a value with a little inertia, then calls "paint"
    const follow = (paint, speed = 130) => {
        let goal = 0, value = -1, running = false, last = 0;
        const step = (time) => {
            const delta = Math.min(64, time - last || 16);
            last = time;
            value = value < 0 || Math.abs(goal - value) < 0.0008 ? goal : value + (goal - value) * (1 - Math.exp(-delta / speed));
            paint(value);
            running = value !== goal;
            if (running) requestAnimationFrame(step);
        };
        return (next) => {
            goal = next;
            if (!running) { running = true; requestAnimationFrame(step); }
        };
    };

    // ---------- Opening ----------
    const cover = document.querySelector(".ka-cover");
    const grow = follow((value) => cover.style.setProperty("--grow", ease(value).toFixed(4)));

    // Phones and tablets: the picture starts just under the tags
    const head = cover.querySelector(".ka-cover__head");
    const place = () => cover.style.setProperty("--below", `${head.offsetTop + head.offsetHeight}px`);
    new ResizeObserver(place).observe(head);
    window.addEventListener("resize", place);

    // ---------- Flyer: turns a little with the mouse ----------
    const flyer = document.querySelector(".ka-chapter--object .ka-chapter__scene");
    window.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" || isStill()) return;
        flyer.style.setProperty("--tilt-x", `${((event.clientX / window.innerWidth - 0.75) * 22).toFixed(1)}deg`);
        flyer.style.setProperty("--tilt-y", `${((0.5 - event.clientY / window.innerHeight) * 12).toFixed(1)}deg`);
    });

    // ---------- Choices: a camera inside the picture ----------
    const focus = document.querySelector(".ka-focus");
    const before = focus.previousElementSibling.firstElementChild;
    const frame = focus.querySelector(".ka-focus__frame");
    const picture = frame.querySelector(".ka-focus__world") || frame.querySelector("img");
    const layers = [...frame.querySelectorAll("[data-layer]")]; // the page shown on the computer changes with the step
    const pairs = [...frame.querySelectorAll(".ka-compare__pair")]; // before and after, or a single picture with a camera
    const content = focus.querySelector(".ka-focus__content");
    const steps = [...focus.querySelectorAll(".ka-focus__step")];
    const bars = [...focus.querySelectorAll(".ka-focus__progress i")];
    const views = steps.map((step) => (step.dataset.focus || "").split(",").map(Number)); // centre x, centre y, width seen
    const [WIDTH, HEIGHT] = (frame.dataset.size || "2018,1513").split(",").map(Number);
    const START = 0.95, STEP = pairs.length ? 1.6 : 1.05, MOVE = 0.45;

    const measure = () => focus.style.setProperty("--words", `${content.offsetHeight}px`);
    new ResizeObserver(measure).observe(content);

    const camera = (value) => {
        if (pairs.length) return;
        const index = Math.min(views.length - 1, Math.floor(value));
        const next = views[Math.min(views.length - 1, index + 1)];
        const part = ease(clamp(value - index));
        layers.forEach((layer) => { layer.style.opacity = clamp((value - layer.dataset.layer + 0.65) / 0.3).toFixed(3); });
        const w = frame.clientWidth, h = frame.clientHeight;
        const fit = (size) => Math.max(w / size, h / (size * 0.95), w / WIDTH, h / HEIGHT);
        // Steps back a little while it travels
        const size = views[index][2] + (next[2] - views[index][2]) * part + Math.sin(part * Math.PI) * 260;
        const scale = fit(size);
        const x = views[index][0] + (next[0] - views[index][0]) * part;
        const y = views[index][1] + (next[1] - views[index][1]) * part;
        const left = Math.min(0, Math.max(w - WIDTH * scale, w / 2 - x * scale));
        const top = Math.min(0, Math.max(h - HEIGHT * scale, h / 2 - y * scale));
        picture.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) scale(${scale.toFixed(4)})`;
    };
    const travel = follow(camera, 170);

    // The new version covers the old one, from right to left
    const wipes = pairs.map((pair) => follow((value) => {
        const part = ease(value);
        pair.style.setProperty("--wipe", part.toFixed(4));
        if (pair.classList.contains("is-current")) frame.style.setProperty("--wipe", part.toFixed(4));
    }, 110));
    const enter = follow((value) => {
        focus.style.setProperty("--in", ease(clamp((value - 0.26) / 0.74)).toFixed(4));
        before.style.setProperty("--out", ease(clamp(value / 0.56)).toFixed(4));
    });

    let waiting = false;
    const update = () => {
        waiting = false;
        document.body.classList.toggle("has-scrolled-content", isStill() ? cover.getBoundingClientRect().top < -20 : focus.getBoundingClientRect().bottom < window.innerHeight - 4);
        if (isStill()) return;
        const screen = window.innerHeight;
        grow(clamp(-cover.getBoundingClientRect().top / screen / 1.1));

        const done = -focus.getBoundingClientRect().top / screen;
        enter(clamp(done / SWAP));
        let place = 0;
        steps.forEach((step, index) => {
            const from = START + index * STEP - (index ? MOVE / 2 : 0); // the camera leaves for this step
            if (index) place += clamp((done - from + MOVE / 2) / MOVE);
            const comes = index ? ease(clamp((done - from) / (MOVE / 2))) : 1;
            const nextFrom = START + (index + 1) * STEP - MOVE / 2;
            const leaves = index < steps.length - 1 ? ease(clamp((done - nextFrom + MOVE / 2) / (MOVE / 2))) : 0;
            step.style.setProperty("--show", (comes * (1 - leaves)).toFixed(3));
            step.style.setProperty("--rise", `${((1 - comes) * 22 - leaves * 22).toFixed(1)}px`);
            bars[index].classList.toggle("is-on", index === 0 || done > from);
            if (!pairs.length) return;
            pairs[index].style.setProperty("--show", (index ? ease(clamp((done - from + MOVE / 2) / MOVE)) : 1).toFixed(3));
            pairs[index].classList.toggle("is-current", (index === 0 || done >= from) && (index === steps.length - 1 || done < nextFrom));
            wipes[index](clamp((done - START - index * STEP - 0.2) / 0.8));
        });
        travel(place);
    };
    const request = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", () => { measure(); request(); camera(0); });
    new MutationObserver(request).observe(root, { attributes: true, attributeFilter: ["data-effects"] });
    camera(0);
    update();

    // ---------- Results: the numbers count when they appear ----------
    const count = (element) => {
        const total = Number(element.dataset.count);
        const start = performance.now(), duration = 1400;
        const tick = (now) => {
            const part = clamp((now - start) / duration);
            element.textContent = Math.round(total * (1 - Math.pow(1 - part, 3)));
            if (part < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        watcher.unobserve(entry.target);
        if (!isStill()) count(entry.target);
    }), { threshold: 0.5 });
    document.querySelectorAll("[data-count]").forEach((element) => watcher.observe(element));
})();
