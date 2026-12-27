// ===============================================
// LETTER
// The contact form opens on the page, the message leaves by email
// ===============================================

(() => {
    const openers = document.querySelectorAll("[data-letter]");
    if (!openers.length || !window.HTMLDialogElement) return;

    const root = document.documentElement;
    const english = root.lang === "en";
    const TEXT = english
        ? { first: "Your", last: "message", close: "Close", required: "All fields are required.", name: "Your name", email: "Your email", message: "Your message", send: "Send", sending: "Sending", privacy: "Your details are only used to reply to you.", more: "Read more", noName: "Your name is missing.", noEmail: "Check your email address.", noMessage: "Your message is empty.", limit: "Too many messages in a row. Try again in ten minutes.", error: "Your message could not be sent. Try again in a moment, or write to me on LinkedIn.", thanksFirst: "Message", thanksLast: "sent", thanks: "Thank you! I will reply to you by email." }
        : { first: "Votre", last: "message", close: "Fermer", required: "Tous les champs sont obligatoires.", name: "Votre nom", email: "Votre mail", message: "Votre message", send: "Envoyer", sending: "Envoi en cours", privacy: "Vos informations servent seulement à vous répondre.", more: "En savoir plus", noName: "Il manque votre nom.", noEmail: "Vérifiez votre adresse mail.", noMessage: "Votre message est vide.", limit: "Trop de messages à la suite. Réessayez dans dix minutes.", error: "Votre message n'est pas parti. Réessayez dans un instant, ou écrivez-moi sur LinkedIn.", thanksFirst: "Message", thanksLast: "envoyé", thanks: "Merci ! Je vous réponds par mail." };

    const field = (name, label, tag, more) => `<p class="ka-letter__field"><label for="letter-${name}">${label}</label><${tag} class="ka-letter__input" id="letter-${name}" name="${name}" required aria-describedby="letter-${name}-error" ${more}>${tag === "textarea" ? "</textarea>" : ""}<span class="ka-letter__error" id="letter-${name}-error"></span></p>`;
    const title = (first, last) => `{&nbsp;${first} <span class="hl">${last}&nbsp;}</span>`;

    const dialog = document.createElement("dialog");
    dialog.className = "ka-letter";
    dialog.setAttribute("aria-labelledby", "letter-title");
    dialog.innerHTML = `<div class="ka-letter__box edge">
        <button class="ka-letter__close" type="button" aria-label="${TEXT.close}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
        <div class="ka-letter__inner"><h2 class="ka-letter__title" id="letter-title" tabindex="-1">${title(TEXT.first, TEXT.last)}</h2>
        <form class="ka-letter__form" novalidate>
            <p class="ka-letter__required">${TEXT.required}</p>
            ${field("name", TEXT.name, "input", 'type="text" autocomplete="name" maxlength="80"')}
            ${field("email", TEXT.email, "input", 'type="email" autocomplete="email" inputmode="email" maxlength="160"')}
            ${field("message", TEXT.message, "textarea", 'rows="5" maxlength="4000"')}
            <p class="ka-letter__trap" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></p>
            <p class="ka-letter__status" role="status"></p>
            <div class="ka-letter__end"><p>${TEXT.privacy} <a href="mentions-legales.html#donnees">${TEXT.more}</a></p><button class="ka-button edge" type="submit"><span class="sc">${TEXT.send}</span></button></div>
        </form>
        <div class="ka-letter__thanks" hidden><p>${TEXT.thanks}</p><button class="ka-button edge" type="button"><span class="sc">${TEXT.close}</span></button></div></div>
    </div>`;
    document.body.append(dialog);

    const form = dialog.querySelector("form");
    const heading = dialog.querySelector("h2");
    const thanks = dialog.querySelector(".ka-letter__thanks");
    const status = dialog.querySelector(".ka-letter__status");
    const button = form.querySelector("[type=submit]");
    const inputs = [...form.querySelectorAll(".ka-letter__input")];
    const messages = { name: TEXT.noName, email: TEXT.noEmail, message: TEXT.noMessage };
    let isSending = false;

    // ---------- Window ----------

    const open = () => {
        if (!thanks.hidden) { // a message has already left : empty form
            form.reset();
            form.hidden = false;
            thanks.hidden = true;
            heading.innerHTML = title(TEXT.first, TEXT.last);
        }
        status.textContent = "";
        dialog.showModal();
        inputs[0].focus();
    };
    openers.forEach((opener) => opener.addEventListener("click", open));
    dialog.querySelector(".ka-letter__close").addEventListener("click", () => dialog.close());
    form.querySelector("a").addEventListener("click", () => dialog.close());
    thanks.querySelector("button").addEventListener("click", () => dialog.close());

    // A click next to the window closes it, and the page does not move behind
    let isOutside = false;
    dialog.addEventListener("pointerdown", (event) => { isOutside = event.target === dialog; });
    dialog.addEventListener("click", (event) => { if (event.target === dialog && isOutside) dialog.close(); });
    ["wheel", "touchmove"].forEach((type) => dialog.addEventListener(type, (event) => { if (event.target === dialog) event.preventDefault(); }, { passive: false }));

    // ---------- Fields ----------

    const check = (input) => {
        const isRight = input.value.trim() && (input.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim()));
        document.getElementById(`${input.id}-error`).textContent = isRight ? "" : messages[input.name];
        isRight ? input.removeAttribute("aria-invalid") : input.setAttribute("aria-invalid", "true");
        return isRight;
    };
    inputs.forEach((input) => input.addEventListener("input", () => { if (input.hasAttribute("aria-invalid")) check(input); }));

    // ---------- Sending ----------

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (isSending) return;
        const wrong = inputs.filter((input) => !check(input));
        if (wrong.length) { wrong[0].focus(); return; }

        isSending = true;
        button.setAttribute("aria-disabled", "true");
        status.classList.remove("is-error");
        status.textContent = TEXT.sending;
        let error = TEXT.error;
        try {
            const response = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), lang: root.lang }),
            });
            const result = await response.json();
            if (result.ok) error = "";
            else if (result.error === "limit") error = TEXT.limit;
            else if (result.error === "fields") error = TEXT.noEmail;
        } catch (failure) { /* no network */ }
        isSending = false;
        button.removeAttribute("aria-disabled");
        status.textContent = error;
        status.classList.toggle("is-error", Boolean(error));
        if (error) return;

        form.hidden = true;
        thanks.hidden = false;
        heading.innerHTML = title(TEXT.thanksFirst, TEXT.thanksLast);
        heading.focus();
    });
})();
