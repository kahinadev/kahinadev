// ===============================================
// GALLERY : every project, sorted by category
// The category is kept in the address : projets.html#site-internet
// ===============================================

(() => {
    const gallery = document.querySelector(".ka-gallery");
    const root = document.documentElement;
    const filters = [...gallery.querySelectorAll(".ka-gallery__filter")];
    const items = [...gallery.querySelectorAll(".ka-gallery__item")];
    const list = gallery.querySelector(".ka-gallery__list");
    const empty = gallery.querySelector(".ka-gallery__empty");
    const say = gallery.querySelector("[aria-live]");
    const isStill = () => root.dataset.effects === "off";
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const belongs = (item, category) => category === "tous" || item.dataset.categories.split(" ").includes(category);

    filters.forEach((filter) => {
        filter.querySelector("b").textContent = items.filter((item) => belongs(item, filter.value)).length;
    });

    // ---------- Scroll: the right column is a little slower, pictures slide in their frame ----------

    let waiting = false;
    const update = () => {
        waiting = false;
        document.body.classList.toggle("has-scrolled-content", window.scrollY > 20);
        if (isStill()) return;
        const height = window.innerHeight;
        const isWide = window.innerWidth >= 768;
        items.forEach((item) => {
            if (item.hidden) return;
            const box = item.getBoundingClientRect();
            if (box.bottom < -300 || box.top > height + 300) return;
            const offset = clamp((box.top + box.height / 2 - height / 2) / height, -1.2, 1.2);
            const card = item.firstElementChild;
            card.style.transform = isWide && item.classList.contains("is-right") ? `translate3d(0, ${(offset * 70).toFixed(1)}px, 0)` : "";
            card.querySelector("img").style.transform = `translate3d(0, ${(offset * -5).toFixed(2)}%, 0)`;
        });
    };
    const request = () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(update);
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    new MutationObserver(request).observe(root, { attributes: true, attributeFilter: ["data-effects"] });

    // ---------- Arrival ----------

    const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        watcher.unobserve(entry.target);
    }), { rootMargin: "0px 0px -8% 0px" });
    if (!isStill()) gallery.classList.add("is-moving");
    items.forEach((item) => watcher.observe(item));

    // ---------- Categories ----------

    const show = (category, isFirst) => {
        const chosen = filters.find((filter) => filter.value === category) || filters[0];
        const from = new Map(items.filter((item) => !item.hidden).map((item) => [item, item.getBoundingClientRect()]));
        filters.forEach((filter) => filter.setAttribute("aria-pressed", filter === chosen));

        const visible = items.filter((item) => {
            item.hidden = !belongs(item, chosen.value);
            return !item.hidden;
        });
        visible.forEach((item, index) => item.classList.toggle("is-right", index % 2 === 1));
        list.hidden = !visible.length;
        empty.hidden = visible.length > 0;
        update();
        if (isFirst) return;

        const [one, none] = root.lang === "en" ? ["project", "No project yet"] : ["projet", "Aucun projet pour le moment"];
        say.textContent = visible.length ? `${visible.length} ${one}${visible.length > 1 ? "s" : ""}` : none;
        if (isStill()) return;
        // The cards that stay slide to their new place, the others appear
        const options = { duration: 650, easing: "cubic-bezier(0.3, 0.7, 0.15, 1)" };
        visible.forEach((item) => {
            const old = from.get(item);
            const box = item.getBoundingClientRect();
            if (old) item.animate([{ translate: `${old.left - box.left}px ${old.top - box.top}px` }, { translate: "0 0" }], options);
            else item.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], options);
        });
    };

    filters.forEach((filter) => filter.addEventListener("click", () => {
        show(filter.value);
        try { history.replaceState(null, "", filter.value === "tous" ? location.pathname + location.search : `#${filter.value}`); } catch (error) { /* the filter works without the address */ }
    }));
    window.addEventListener("hashchange", () => show(location.hash.slice(1)));
    show(location.hash.slice(1), true);
})();
