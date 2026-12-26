// ===============================================
// PERSONA
// Salah's avatar changes his pose, then his hairstyle, as the visitor scrolls
// ===============================================

(() => {
    const persona = document.querySelector(".ka-persona");
    if (!persona) return;

    const isStill = () => document.documentElement.dataset.effects === "off";
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const ease = (value) => value * value * (3 - 2 * value);
    const poses = [...persona.querySelectorAll(".ka-persona__pose")];
    const steps = [...persona.querySelectorAll(".ka-focus__step")];
    const bars = [...persona.querySelectorAll(".ka-focus__progress i")];
    const content = persona.querySelector(".ka-persona__content");
    const first = steps.map((step, index) => poses.findIndex((pose) => Number(pose.dataset.step) === index)); // first pose of each text

    const measure = () => persona.style.setProperty("--words", `${content.offsetHeight}px`);
    new ResizeObserver(measure).observe(content);
    measure();

    let waiting = false;
    const update = () => {
        waiting = false;
        if (isStill()) {
            poses.forEach((pose, index) => { pose.style.opacity = index ? 0 : 1; });
            return;
        }
        const done = clamp(-persona.getBoundingClientRect().top / (persona.offsetHeight - window.innerHeight));
        const place = done * poses.length; // 0 to 1: first pose, 1 to 2: second pose...
        poses.forEach((pose, index) => {
            const comes = index ? ease(clamp((place - index) / 0.16)) : 1;
            const leaves = index < poses.length - 1 ? ease(clamp((place - index - 1.08) / 0.14)) : 0; // stays a moment under the next one
            pose.style.opacity = (comes * (1 - leaves)).toFixed(3);
        });
        steps.forEach((step, index) => {
            const comes = index ? ease(clamp((place - first[index] - 0.06) / 0.16)) : 1;
            const leaves = index < steps.length - 1 ? ease(clamp((place - first[index + 1] + 0.1) / 0.16)) : 0;
            step.style.setProperty("--show", (comes * (1 - leaves)).toFixed(3));
            step.style.setProperty("--rise", `${((1 - comes) * 22 - leaves * 22).toFixed(1)}px`);
            bars[index].classList.toggle("is-on", place >= first[index]);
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
