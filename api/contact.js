// Receives the message of the contact form and sends it by email with Resend.
// The address and the key stay in the Vercel settings (CONTACT_EMAIL, RESEND_API_KEY) : never here.

const design = require("./_mail.js");

const LIMITS = { name: 80, email: 160, message: 4000 };
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;
const PERIOD = 10 * 60 * 1000;
const visits = new Map(); // a few messages per visitor, not more

const isTooFast = (ip) => {
    const now = Date.now();
    const recent = (visits.get(ip) || []).filter((date) => now - date < PERIOD);
    recent.push(now);
    if (visits.size > 500) visits.clear();
    visits.set(ip, recent);
    return recent.length > 5;
};

module.exports = async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const answer = (status, error) => res.status(status).json(error ? { ok: false, error } : { ok: true });

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return answer(405, "method");
    }

    // Only from the website itself
    let origin = "";
    try { origin = new URL(req.headers.origin).host; } catch (error) { /* no origin */ }
    if (origin !== req.headers.host || !String(req.headers["content-type"]).includes("application/json")) return answer(403, "origin");

    let body = null;
    try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; } catch (error) { /* not JSON */ }
    if (!body || typeof body !== "object") return answer(400, "fields");

    if (body.website) return answer(200); // hidden field : only robots fill it

    const read = (key) => (typeof body[key] === "string" ? body[key].trim() : "");
    const name = read("name").replace(/\s+/g, " ");
    const email = read("email");
    const message = read("message");
    if (!name || !message || !EMAIL.test(email) || name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) return answer(400, "fields");

    if (isTooFast(String(req.headers["x-real-ip"] || "unknown"))) return answer(429, "limit");

    const { RESEND_API_KEY, CONTACT_EMAIL } = process.env;
    if (!RESEND_API_KEY || !CONTACT_EMAIL) return answer(503, "settings");

    try {
        const sent = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${RESEND_API_KEY.trim()}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                from: "KahinaDev <onboarding@resend.dev>",
                to: [CONTACT_EMAIL.trim()],
                reply_to: email,
                subject: `Portfolio : message de ${name}`,
                html: design({ name, email, message, english: body.lang === "en" }),
                text: `${message}\n\n${name}\n${email}\n\nEnvoyé depuis kahinadev.com. Pour répondre, cliquez simplement sur « Répondre ».`,
            }),
            signal: AbortSignal.timeout(8000),
        });
        if (sent.ok) return answer(200);
        console.error("Resend", sent.status, (await sent.json().catch(() => ({}))).name);
    } catch (error) {
        console.error("Resend", error.name);
    }
    return answer(502, "sending");
};
