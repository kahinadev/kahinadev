// ===============================================
// PROJECTS
// ===============================================

(() => {
    const projects = document.querySelector(".ka-projects");
    if (!projects) return;

    const root = document.documentElement;
    const screen = projects.querySelector(".ka-projects__screen");
    const track = projects.querySelector(".ka-projects__track");
    const items = [...track.children].map((element) => ({
        element,
        card: element.querySelector(".ka-projects__card"),
        frame: element.querySelector(".ka-projects__frame"),
        outline: element.querySelector(".ka-projects__outline"),
        image: element.querySelector("img"),
        center: 0,
    }));
    const PACE = 1.3; // scroll needed for each pixel travelled by the cards
    const isStill = () => root.dataset.effects === "off";
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    let travel = 0;
    let waiting = false;

    // ---------- Outline ----------

    const drawOutline = ({ frame, outline }) => {
        const w = frame.offsetWidth;
        const h = frame.offsetHeight;
        const c = parseFloat(getComputedStyle(projects).getPropertyValue("--cut"));
        outline.setAttribute("viewBox", `0 0 ${w} ${h}`);
        outline.innerHTML = `<path d="M${c} 0H${w}V${h - c}L${w - c} ${h}H0V${c}Z"/>`;
    };

    // ---------- Scroll ----------

    const update = () => {
        waiting = false;
        const box = projects.getBoundingClientRect();
        document.body.classList.toggle("has-fixed-projects", !isStill() && box.top <= 60 && box.bottom >= window.innerHeight - 40);
        if (isStill()) return;

        const width = root.clientWidth;
        const x = clamp(-box.top / PACE, 0, travel);

        track.style.transform = `translate3d(${-x}px, 0, 0)`;
        items.forEach((item) => {
            const offset = clamp((item.center - x - width / 2) / width, -1.2, 1.2);
            item.element.style.transform = `perspective(1400px) rotateY(${(-offset * 12).toFixed(2)}deg)`;
            if (item.image) item.image.style.transform = `translate3d(${(-offset * 7).toFixed(2)}%, 0, 0)`;
        });
    };

    const measure = () => {
        const isFixed = !isStill();
        projects.classList.toggle("is-fixed", isFixed);
        items.forEach((item) => {
            item.center = item.element.offsetLeft - track.offsetLeft + item.element.offsetWidth / 2;
            if (!isFixed) {
                item.element.style.transform = "";
                if (item.image) item.image.style.transform = "";
            }
            drawOutline(item);
        });
        track.style.transform = "";
        travel = isFixed ? Math.max(0, track.offsetWidth - root.clientWidth) : 0;
        // On a phone, the button to every project sits below the cards, in the padding of the section
        const below = parseFloat(getComputedStyle(projects).paddingBottom) || 0;
        projects.style.height = isFixed ? `${screen.offsetHeight + travel * PACE + below}px` : "";
        update();
    };

    window.addEventListener("scroll", () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("ka-text-scale", measure);
    new MutationObserver(measure).observe(root, { attributes: true, attributeFilter: ["data-effects"] });

    // ---------- Mouse and finger ----------

    let pointer = null;
    let moved = 0;
    let speed = 0;
    let lastX = 0;
    let lastTime = 0;
    let glide = 0;

    const slide = (distance) => window.scrollTo({
        top: clamp(window.scrollY + distance * PACE, projects.offsetTop, projects.offsetTop + travel * PACE),
        behavior: "instant",
    });

    screen.addEventListener("pointerdown", (event) => {
        cancelAnimationFrame(glide);
        const top = projects.getBoundingClientRect().top;
        const isInView = top < window.innerHeight * 0.4 && top > -travel * PACE - window.innerHeight * 0.4;
        if (isStill() || event.button || !isInView) return;
        pointer = event.pointerId;
        moved = 0;
        speed = 0;
        lastX = event.clientX;
        lastTime = event.timeStamp;
    });

    window.addEventListener("pointermove", (event) => {
        if (event.pointerId !== pointer) return;
        const distance = lastX - event.clientX;
        moved += Math.abs(distance);
        if (moved < 6) return;
        screen.classList.add("is-dragging");
        slide(distance);
        speed = 0.7 * speed + 0.3 * (distance / Math.max(1, event.timeStamp - lastTime));
        lastX = event.clientX;
        lastTime = event.timeStamp;
    });

    // The cards keep gliding a little after the release
    const release = (event) => {
        if (event.pointerId !== pointer) return;
        pointer = null;
        screen.classList.remove("is-dragging");
        if (moved < 6 || event.type === "pointercancel") return;
        let pace = speed * 16;
        const step = () => {
            pace *= 0.94;
            slide(pace);
            if (Math.abs(pace) > 0.5) glide = requestAnimationFrame(step);
        };
        step();
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("wheel", () => cancelAnimationFrame(glide), { passive: true });

    // Trackpad: a sideways gesture works too
    screen.addEventListener("wheel", (event) => {
        if (isStill() || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        event.preventDefault();
        slide(event.deltaX);
    }, { passive: false });

    // Dragging a card must not open it
    screen.addEventListener("dragstart", (event) => event.preventDefault());
    screen.addEventListener("click", (event) => {
        if (moved < 6) return;
        event.preventDefault();
        moved = 0;
    }, true);

    items.forEach((item) => {
        item.element.addEventListener("focusin", (event) => {
            if (event.target.matches(":focus-visible") && !isStill()) window.scrollTo({ top: projects.offsetTop + PACE * clamp(item.center - root.clientWidth / 2, 0, travel), behavior: "instant" });
        });
    });

    measure();
    window.addEventListener("load", measure);
    if (document.fonts) document.fonts.ready.then(measure);
})();
