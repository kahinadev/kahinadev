// ===============================================
// AVATAR
// One shared state (asleep, waking, awake) for every avatar of the site.
//
// <div class="ka-avatar" data-avatar data-avatar-expression="neutral">
//     <img class="ka-avatar__base" ...>
// </div>
//
// Turn the effects off with <html data-effects="off">
// While a loader covers the page, set <html data-loading="true">
// ===============================================

(() => {
    const config = window.KaAvatarConfig;
    const root = document.documentElement;
    const STORAGE_KEY = "ka-avatar-awake";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isStill = () => reducedMotion.matches || root.dataset.effects === "off";

    // ---------- Shared state ----------

    const storage = {
        read() { try { return sessionStorage.getItem(STORAGE_KEY) === "true"; } catch (error) { return false; } },
        write() { try { sessionStorage.setItem(STORAGE_KEY, "true"); } catch (error) { /* private mode */ } },
        clear() { try { sessionStorage.removeItem(STORAGE_KEY); } catch (error) { /* private mode */ } }
    };

    // Reloading the page puts the avatar back to sleep. Moving between pages does not.
    const navigation = performance.getEntriesByType("navigation")[0];
    if ((navigation && navigation.type === "reload") || root.dataset.avatarPersist === "false") storage.clear();

    const state = {
        phase: storage.read() ? "awake" : "asleep",
        listeners: new Set(),

        set(phase) {
            if (phase === this.phase) return;
            this.phase = phase;
            if (phase === "awake" && root.dataset.avatarPersist !== "false") storage.write();
            this.listeners.forEach((listener) => listener(phase));
        },

        wake() {
            if (this.phase !== "asleep") return;
            this.set("waking");
            setTimeout(() => this.set("awake"), isStill() ? 0 : config.timings.wake);
        }
    };

    // ---------- Component ----------

    const loadImage = (file, base) => {
        const image = new Image();
        const isAvif = (base.currentSrc || "").endsWith(".avif"); // same format as the picture the browser chose
        image.src = config.path + (isAvif ? file.replace(".webp", ".avif") : file);
        return image.decode().then(() => image);
    };

    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    // Sleepy opening: up to half open, a short hesitation, then fully open
    const wakeCurve = (t) => {
        if (t < 0.45) return 0.5 * easeInOut(t / 0.45);
        if (t < 0.55) return 0.5;
        return 0.5 + 0.5 * easeInOut((t - 0.55) / 0.45);
    };

    function createAvatar(avatar) {
        const files = config.expressions[avatar.dataset.avatarExpression] || config.expressions.neutral;
        const { eyes, canvas: size, timings } = config;

        const scene = document.createElement("div");
        scene.className = "ka-avatar__scene";
        const base = avatar.querySelector(".ka-avatar__base");
        const halo = document.createElement("span");
        halo.className = "ka-avatar__halo";
        const body = document.createElement("div");
        body.className = "ka-avatar__body";

        const canvas = document.createElement("canvas");
        canvas.className = "ka-avatar__eyes";
        canvas.width = eyes.width;
        canvas.height = eyes.height;
        canvas.style.left = `${(eyes.x / size.width) * 100}%`;
        canvas.style.top = `${(eyes.y / size.height) * 100}%`;
        canvas.style.width = `${(eyes.width / size.width) * 100}%`;
        canvas.style.height = `${(eyes.height / size.height) * 100}%`;
        const context = canvas.getContext("2d");

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "ka-avatar__trigger";

        body.append(base.closest("picture") || base, canvas); // the picture keeps its lighter versions
        scene.append(body);
        avatar.append(halo, scene, trigger);

        let strip = null;
        let openness = 0;
        let frame = 0;
        let blinkTimer = null;
        let isVisible = true;
        let wakeRequested = false;
        let arrival = root.dataset.loading === "true" ? null : performance.now();

        avatar.style.setProperty("--avatar-wake", `${timings.wake}ms`);

        // 0 = closed, 1 = open. Two neighbour frames are mixed, so the eyelid never jumps.
        const draw = (value) => {
            openness = value;
            if (!strip) return;
            const position = value * (eyes.frames - 1);
            const first = Math.floor(position);
            const mix = position - first;
            const paint = (index) => context.drawImage(
                strip, 0, index * eyes.height, eyes.width, eyes.height, 0, 0, eyes.width, eyes.height
            );

            context.globalAlpha = 1;
            context.clearRect(0, 0, eyes.width, eyes.height);
            paint(first);
            if (mix > 0.01) {
                context.globalAlpha = mix;
                paint(first + 1);
            }
        };

        const animate = (duration, getValue) => {
            cancelAnimationFrame(frame);
            const start = performance.now();
            const step = (now) => {
                const progress = Math.min(1, Math.max(0, (now - start) / duration));
                draw(getValue(progress));
                if (progress < 1) frame = requestAnimationFrame(step);
            };
            frame = requestAnimationFrame(step);
        };

        // Fast closing, very short pause, slower opening
        const blink = () => animate(timings.blink, (progress) => {
            if (progress < 0.35) return 1 - easeInOut(progress / 0.35);
            if (progress < 0.45) return 0;
            return easeInOut((progress - 0.45) / 0.55);
        });

        const scheduleBlink = () => {
            clearTimeout(blinkTimer);
            if (state.phase !== "awake" || !isVisible || document.hidden || isStill()) return;
            const [min, max] = timings.blinkEvery;
            blinkTimer = setTimeout(() => {
                blink();
                scheduleBlink();
            }, min + Math.random() * (max - min));
        };

        const update = (phase) => {
            avatar.dataset.avatarState = phase;
            trigger.setAttribute("aria-pressed", String(phase !== "asleep"));
            trigger.setAttribute("aria-label", phase === "asleep" ? (root.lang === "en" ? "Wake the avatar" : "Réveiller l'avatar") : (root.lang === "en" ? "Avatar awake" : "Avatar éveillé"));

            if (phase === "waking") {
                if (isStill()) draw(1);
                else animate(timings.wake, wakeCurve);
            }
            if (phase === "awake") {
                if (openness === 0) draw(1);
                scheduleBlink();
            }
        };

        const refresh = () => {
            avatar.classList.toggle("is-still", isStill());
            avatar.classList.toggle("is-paused", !isVisible || document.hidden);
            if (isStill() && state.phase !== "asleep") {
                cancelAnimationFrame(frame);
                draw(1);
            }
            scheduleBlink();
        };

        const requestWake = () => {
            wakeRequested = true;
            if (strip) state.wake();
        };

        // Mouse: a real movement over her, once she has been seen asleep.
        // Touch: tap. Keyboard: Enter or Space (native button click).
        trigger.addEventListener("pointermove", (event) => {
            if (event.pointerType !== "mouse" || (event.movementX === 0 && event.movementY === 0)) return;
            if (arrival !== null && performance.now() - arrival > timings.minSleep) requestWake();
        });
        trigger.addEventListener("click", () => {
            if (state.phase === "awake") { if (!isStill()) blink(); } // awake: she answers with a blink
            else requestWake();
        });

        new IntersectionObserver(([entry]) => {
            isVisible = entry.isIntersecting;
            refresh();
        }).observe(avatar);
        new MutationObserver(() => {
            if (root.dataset.loading === "true") arrival = null;
            else if (arrival === null) arrival = performance.now();
            refresh();
        }).observe(root, { attributes: true, attributeFilter: ["data-effects", "data-loading"] });
        document.addEventListener("visibilitychange", refresh);
        reducedMotion.addEventListener("change", refresh);
        state.listeners.add(update);

        // Everything is decoded before the first interaction, so nothing flashes
        base.decode().catch(() => {}).then(() => Promise.all([loadImage(files.eyes, base), loadImage(files.neon, base)])).then(([eyesStrip, neon]) => {
            strip = eyesStrip;
            neon.className = "ka-avatar__neon";
            neon.alt = "";
            body.append(neon);
            draw(state.phase === "asleep" ? 0 : 1);
            if (wakeRequested) state.wake();
        });

        update(state.phase);
        refresh();
    }

    document.querySelectorAll("[data-avatar]").forEach(createAvatar);

    window.KaAvatar = { state, create: createAvatar };
})();
