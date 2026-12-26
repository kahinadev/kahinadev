// ===============================================
// STORY PAGE
// ===============================================

(() => {
    const isStill = () => document.documentElement.dataset.effects === "off";
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const ease = (value) => value * value * (3 - 2 * value);

    // ---------- Breathing: only the bust moves, the bench and the feet stay still ----------
    const figure = document.querySelector(".ka-opening__figure");
    const picture = figure.querySelector("img");
    const canvas = document.createElement("canvas");
    const pen = canvas.getContext("2d");
    const SHOULDERS = 440, HIPS = 790, BREATH = 6, PERIOD = 4800; // measured on the 1024 x 1536 picture

    let size = 1, drawn = -1; // the picture is smaller on a phone
    const breathe = (now) => {
        const lift = isStill() ? 0 : BREATH * (0.5 - 0.5 * Math.cos((now / PERIOD) * 2 * Math.PI));
        if (Math.abs(lift - drawn) < 0.12) return; // nothing visible to redraw
        drawn = lift;
        const part = (top, height, y, tall) => pen.drawImage(picture, 0, top * size, 1024 * size, height * size, 0, y * size, 1024 * size, tall * size);
        pen.clearRect(0, 0, canvas.width, canvas.height);
        part(HIPS, 1536 - HIPS, HIPS, 1536 - HIPS);
        part(SHOULDERS, HIPS - SHOULDERS, SHOULDERS - lift, HIPS - SHOULDERS + lift);
        part(0, SHOULDERS, -lift, SHOULDERS);
    };

    let visible = true;
    // Same rhythm as the dots in the background: one drawing for both, 30 times per second
    document.addEventListener("ka-beat", (event) => { if (size && canvas.isConnected && visible) breathe(event.detail); });
    new MutationObserver(() => { if (isStill() && canvas.isConnected) breathe(0); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-effects"] });
    picture.decode().then(() => {
        size = picture.naturalWidth / 1024;
        canvas.width = picture.naturalWidth;
        canvas.height = picture.naturalHeight;
        breathe(0);
        figure.append(canvas);
        figure.classList.add("is-ready");
    }).catch(() => {}); // the plain picture stays
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(figure);

    // ---------- Opening: she leaves the middle, then her words light up ----------
    const opening = document.querySelector(".ka-opening");
    const text = opening.querySelector(".ka-opening__text");
    const keys = text.dataset.keys.split(",");
    const source = text.textContent.trim();
    const reader = document.createElement("b"); // screen readers get the plain sentences
    reader.className = "sr";
    reader.textContent = source;
    text.textContent = "";
    text.append(reader);
    const words = source.split(" ").map((word) => {
        const span = document.createElement("span");
        span.setAttribute("aria-hidden", "true");
        span.textContent = word;
        if (keys.includes(word.toLowerCase().replace(/[.,]/g, ""))) span.className = "is-key";
        text.append(span, " ");
        return span;
    });

    const MOVE = [0.04, 0.34], LIGHT = [0.3, 0.86], SOFT = 4;
    const part = ([from, to], progress) => clamp((progress - from) / (to - from));
    let waiting = false;

    const update = () => {
        waiting = false;
        if (isStill()) return;
        const progress = clamp(-opening.getBoundingClientRect().top / (opening.offsetHeight - 2 * window.innerHeight));
        opening.style.setProperty("--move", ease(part(MOVE, progress)).toFixed(4));
        const shown = part([MOVE[0] + 0.14, LIGHT[0] + 0.04], progress); // first the sentence appears, dimmed
        const position = part(LIGHT, progress) * (words.length + SOFT);
        words.forEach((word, index) => {
            word.style.opacity = (shown * (0.2 + 0.8 * clamp((position - index) / SOFT))).toFixed(2);
        });
    };
    const request = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    };

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    new MutationObserver(request).observe(document.documentElement, { attributes: true, attributeFilter: ["data-effects"] });
    update();
})();

// ---------- Skills: they light up one by one, the panel shows the current one ----------
(() => {
    const skills = document.querySelector(".ka-skills");
    const opening = document.querySelector(".ka-opening__screen");
    const area = skills.querySelector(".ka-skills__area");
    const now = skills.querySelector(".ka-skills__now");
    const meter = skills.querySelector(".ka-skills__meter");
    const groups = [...skills.querySelectorAll(".ka-skills__group")];
    const tags = [...skills.querySelectorAll(".ka-skills__tag")];
    const root = document.documentElement;
    const isStill = () => root.dataset.effects === "off";
    const clamp = (value) => Math.min(1, Math.max(0, value));

    const ease = (value) => value * value * (3 - 2 * value);

    const SWAP = 0.85;  // screens of scroll to change the pose
    const START = 0.95;  // the first skill lights up
    const END = 1.35;   // rest at the end, everything lit, then one screen to leave
    const bars = tags.map(() => meter.appendChild(document.createElement("i")));
    let current = -1, held = -1, shown = null, timer = 0;

    // The name decodes on the glass of the panel
    const write = (index) => {
        if (index === shown) return;
        shown = index;
        const name = tags[index].textContent;
        const job = tags[index].closest(".ka-skills__group").querySelector("h3");
        area.textContent = job.textContent;
        if (job.dataset.short && area.offsetWidth > area.parentElement.clientWidth * 0.74) area.textContent = job.dataset.short; // small panel
        now.style.setProperty("--fit", Math.min(26, 190 / name.length).toFixed(1));
        clearInterval(timer);
        if (isStill()) { now.textContent = name; return; }
        let frame = 0;
        timer = setInterval(() => {
            frame += 1;
            now.textContent = [...name].map((letter, k) => (letter === " " || k < (frame / 8) * name.length ? letter : name[Math.floor(Math.random() * name.length)].trim() || letter)).join("");
            if (frame >= 8) clearInterval(timer);
        }, 32);
    };

    const light = (index) => {
        if (index === current) return;
        current = index;
        const group = tags[index].closest(".ka-skills__group");
        tags.forEach((tag, k) => {
            tag.classList.toggle("is-lit", k <= index);
            tag.classList.toggle("is-now", k === index && !isStill());
            bars[k].classList.toggle("is-lit", k <= index);
        });
        groups.forEach((item) => {
            item.classList.toggle("is-on", groups.indexOf(item) <= groups.indexOf(group));
            item.classList.toggle("is-now", item === group);
        });
        if (held < 0) write(index);
    };

    // Mouse: a lit skill comes back on the panel
    tags.forEach((tag, k) => {
        tag.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse" && k <= current) { held = k; write(k); } });
        tag.addEventListener("pointerleave", () => { if (held >= 0) { held = -1; write(current); } });
    });

    // The change of pose follows the scroll with a little inertia
    let goal = 0, swap = -1, gliding = false, before = 0;
    const glide = (time) => {
        const step = Math.min(64, time - before || 16);
        before = time;
        swap = swap < 0 || Math.abs(goal - swap) < 0.0015 ? goal : swap + (goal - swap) * (1 - Math.exp(-step / 130));
        skills.style.setProperty("--in", ease(clamp((swap - 0.26) / 0.74)).toFixed(4));   // she comes back
        opening.style.setProperty("--out", ease(clamp(swap / 0.56)).toFixed(4));          // she leaves
        gliding = swap !== goal;
        if (gliding) requestAnimationFrame(glide);
    };

    let waiting = false;
    const update = () => {
        waiting = false;
        if (isStill()) {
            current = -1;
            light(tags.length - 1);
            return;
        }
        const screen = window.innerHeight;
        const done = -skills.getBoundingClientRect().top / screen;
        goal = clamp(done / SWAP);
        if (!gliding) { gliding = true; requestAnimationFrame(glide); }
        const length = skills.offsetHeight / screen - 1 - START - END;
        light(Math.min(tags.length - 1, Math.floor(clamp((done - START) / length) * tags.length)));
    };
    const request = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    };

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    new MutationObserver(() => { current = -1; request(); }).observe(root, { attributes: true, attributeFilter: ["data-effects"] });
    update();
})();
