// The design of the email : tables and inline styles, the only things every mailbox understands

const SITE = "https://www.kahinadev.com";
const { VERCEL_ENV, VERCEL_GIT_COMMIT_REF } = process.env;
// Test versions are private : their picture comes from the public repository
const IMAGE = VERCEL_ENV === "preview" && VERCEL_GIT_COMMIT_REF
    ? `https://raw.githubusercontent.com/kahinadev/kahinadev/${VERCEL_GIT_COMMIT_REF}/assets/img/mail/nouveau-message.jpg`
    : `${SITE}/assets/img/mail/nouveau-message.jpg`;

const FONT = "font-family:'Exo 2',Verdana,Arial,sans-serif;";
const clean = (text) => text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

const label = (text) => `<p style="margin:0 0 6px;${FONT}font-size:13px;line-height:18px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#D9674A;">${text}</p>`;

module.exports = ({ name, email, message, english }) => {
    const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date());
    const reply = `mailto:${encodeURIComponent(email).replace("%40", "@")}?subject=${encodeURIComponent(english ? "Re: your message on KahinaDev" : "Re : votre message sur KahinaDev")}`;
    return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>Nouveau message</title></head>
<body style="margin:0;padding:0;background-color:#080808;" bgcolor="#080808">
<div style="display:none;max-height:0;overflow:hidden;">${clean(message.slice(0, 120))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#080808" style="background-color:#080808;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0F0D14" style="max-width:600px;background-color:#0F0D14;border:1px solid #4B3566;">
<tr><td><img src="${IMAGE}" width="600" alt="KahinaDev : nouveau message" style="display:block;width:100%;height:auto;border:0;${FONT}font-size:24px;line-height:60px;font-weight:bold;text-align:center;color:#F0EEFF;"></td></tr>
<tr><td style="padding:32px 28px 0;">${label("De la part de")}<p style="margin:0;${FONT}font-size:26px;line-height:32px;font-weight:bold;color:#BF83FC;">${clean(name)}</p><p style="margin:4px 0 0;${FONT}font-size:16px;line-height:24px;"><a href="${clean(reply)}" style="color:#F0EEFF;text-decoration:underline;">${clean(email)}</a></p></td></tr>
<tr><td style="padding:28px 28px 0;">${label("Son message")}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#1A1622" style="padding:20px;background-color:#1A1622;border-left:3px solid #BF83FC;${FONT}font-size:17px;line-height:27px;color:#F0EEFF;word-break:break-word;">${clean(message).replace(/\r?\n/g, "<br>")}</td></tr></table></td></tr>
<tr><td style="padding:28px 28px 34px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#BF83FC" style="background-color:#BF83FC;"><a href="${clean(reply)}" style="display:inline-block;padding:15px 28px;${FONT}font-size:14px;line-height:18px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#080808;text-decoration:none;">Répondre</a></td></tr></table></td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #33283F;${FONT}font-size:13px;line-height:20px;color:#B5AFC6;">Reçu le ${date}<br>Depuis la version ${english ? "anglaise" : "française"} de <a href="${SITE}" style="color:#BF83FC;">kahinadev.com</a></td></tr>
</table>
</td></tr></table>
</body>
</html>`;
};
