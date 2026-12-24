/* Google Analytics : counts the visits, only when the visitor agrees.
   The answer is kept for 6 months, and can be changed from the footer */
{
    const ID = "G-MBNQHYEXHX";
    const KEY = "ka-consent";
    const SIX_MONTHS = 1000 * 60 * 60 * 24 * 182;
    const root = document.documentElement;
    const english = root.lang === "en";
    const TEXT = english
        ? { label: "Cookies", title: "Can I count your visit?", text: "I use Google Analytics only to count the visits. It never starts without your consent.", more: "Read more", no: "Decline", yes: "Accept" }
        : { label: "Cookies", title: "Je peux compter votre visite ?", text: "Google Analytics me sert seulement à compter les visites. Il ne démarre jamais sans votre accord.", more: "En savoir plus", no: "Refuser", yes: "Accepter" };

    const read = () => {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY));
            return saved && Date.now() - saved.date < SIX_MONTHS ? saved.answer : null;
        } catch (error) { return null; }
    };
    const save = (answer) => { try { localStorage.setItem(KEY, JSON.stringify({ answer, date: Date.now() })); } catch (error) { /* private mode */ } };

    // The real website only : tests and previews never change the statistics
    const online = /(^|\.)kahinadev\.com$/.test(location.hostname);
    let started = false;

    const start = () => {
        window["ga-disable-" + ID] = false;
        if (started || !online) return;
        started = true;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());
        window.gtag("config", ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
        const script = document.createElement("script");
        script.async = true;
        script.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
        document.head.append(script);
    };

    // Refused : nothing more is sent, and the cookies already there are deleted
    const stop = () => {
        window["ga-disable-" + ID] = true;
        document.cookie.split(";").map((cookie) => cookie.split("=")[0].trim()).filter((name) => name.startsWith("_ga")).forEach((name) => {
            ["", "; domain=" + location.hostname, "; domain=." + location.hostname.replace(/^www\./, "")].forEach((domain) => {
                document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + domain;
            });
        });
    };

    let banner = null;
    let opener = null;

    const answer = (yes) => {
        save(yes ? "yes" : "no");
        yes ? start() : stop();
        banner.remove();
        banner = null;
        if (opener) opener.focus({ preventScroll: true });
        opener = null;
    };

    const show = () => {
        if (banner) return;
        banner = document.createElement("section");
        banner.className = "ka-consent edge";
        banner.setAttribute("aria-label", TEXT.label);
        banner.innerHTML = `<div class="ka-consent__inner"><div><p class="ka-consent__title">${TEXT.title}</p><p>${TEXT.text} <a href="mentions-legales.html#donnees">${TEXT.more}</a></p></div><div class="ka-consent__choice"><button class="ka-button edge" type="button">${TEXT.no}</button><button class="ka-button edge" type="button">${TEXT.yes}</button></div></div>`;
        const [no, yes] = banner.querySelectorAll("button");
        [no, yes].forEach((button) => { button.innerHTML = `<span>${button.textContent}</span>`; });
        no.addEventListener("click", () => answer(false));
        yes.addEventListener("click", () => answer(true));
        document.body.prepend(banner);
    };

    document.querySelectorAll(".ka-footer__cookies").forEach((button) => button.addEventListener("click", () => {
        opener = button;
        show();
        banner.querySelector("button").focus();
    }));

    const saved = read();
    if (saved === "yes") start();
    else if (saved !== "no") {
        // On the home page, the question waits for the end of the loader
        const ready = () => root.dataset.loading !== "true";
        if (ready()) show();
        else new MutationObserver((list, observer) => { if (ready()) { observer.disconnect(); show(); } }).observe(root, { attributes: true, attributeFilter: ["data-loading"] });
    }
}
