const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });

const getBrandSiteUrl = () => {
  const candidates = String(process.env.CLIENT_URL || "http://localhost:3000")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);
  const preferred =
    candidates.find((item) => {
      try {
        return new URL(item).hostname.startsWith("www.");
      } catch {
        return false;
      }
    }) || candidates[0];
  return (preferred || "http://localhost:3000").replace(/\/+$/, "");
};

const passwordResetConfirmationTemplate = ({ name }) => {
  const safeName = escapeHtml(name || "Customer");
  const brandSiteUrl = getBrandSiteUrl();
  const brandLogoUrl = `${brandSiteUrl}/brand/elenzo-logo.png`;
  const loginUrl = `${brandSiteUrl}/login`;

  return {
    subject: "Your ELENZO Password Has Been Updated",

    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Password Reset Confirmation</title>
        </head>
        <body style="margin:0; padding:24px 12px; background-color:#eff6ff; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif; color:#101828;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px; margin:0 auto; background-color:#ffffff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden;">
            <tr>
              <td style="background:linear-gradient(125deg,#082b70 0%,#0755e9 100%); padding:28px 24px; text-align:center;">
                <div style="display:inline-block; background:#ffffff; border-radius:12px; padding:10px 20px;">
                  <img src="${brandLogoUrl}" alt="ELENZO" width="160" style="display:block; max-width:160px; width:100%; height:auto; border:0;" />
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 28px;">
                <p style="margin:0 0 8px; font-size:12px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:#0755e9;">
                  Security Confirmation
                </p>
                <h1 style="margin:0 0 16px; font-size:22px; line-height:1.3; font-weight:700; color:#101828;">
                  Password updated, ${safeName}
                </h1>
                <p style="margin:0 0 24px; font-size:15px; line-height:1.65; color:#475467;">
                  Your ELENZO account password was successfully changed and all previous active sessions have been signed out for your security.
                </p>
                <div style="text-align:center; margin:28px 0;">
                  <a
                    href="${escapeHtml(loginUrl)}"
                    style="display:inline-block; background-color:#0755e9; color:#ffffff; padding:14px 30px; text-decoration:none; border-radius:10px; font-size:15px; font-weight:700;"
                  >
                    Sign In to ELENZO
                  </a>
                </div>
                <p style="margin:0; font-size:13px; line-height:1.6; color:#64748b;">
                  If you did not make this change, please contact ELENZO support immediately at support@elenzo.in.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px; text-align:center; background-color:#f8fafc; border-top:1px solid #e2e8f0;">
                <p style="margin:0; font-size:12px; color:#64748b;">
                  © ${new Date().getFullYear()} ELENZO · Gadgets &amp; Electronics. All rights reserved.
                </p>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,

    text: `Hello ${name || "Customer"},

Your ELENZO account password was successfully updated and all previous sessions have been signed out.

You can sign in with your new password at:
${loginUrl}

If you did not make this change, contact support@elenzo.in immediately.

ELENZO`,
  };
};

export default passwordResetConfirmationTemplate;
