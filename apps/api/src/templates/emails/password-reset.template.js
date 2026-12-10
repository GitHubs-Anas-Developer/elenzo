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

const passwordResetTemplate = ({ name, resetUrl }) => {
  const safeName = escapeHtml(name || "Customer");
  const safeUrl = escapeHtml(resetUrl);
  const brandSiteUrl = getBrandSiteUrl();
  const brandLogoUrl = `${brandSiteUrl}/brand/elenzo-logo.png`;

  return {
    subject: "Reset Your ELENZO Password",

    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Reset Your ELENZO Password</title>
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
                  Password Security
                </p>
                <h1 style="margin:0 0 16px; font-size:22px; line-height:1.3; font-weight:700; color:#101828;">
                  Hello ${safeName},
                </h1>
                <p style="margin:0 0 24px; font-size:15px; line-height:1.65; color:#475467;">
                  We received a request to reset the password for your ELENZO account. Click the button below to choose a new password.
                </p>
                <div style="text-align:center; margin:28px 0;">
                  <a
                    href="${safeUrl}"
                    style="display:inline-block; background-color:#0755e9; color:#ffffff; padding:14px 30px; text-decoration:none; border-radius:10px; font-size:15px; font-weight:700;"
                  >
                    Reset Password
                  </a>
                </div>
                <p style="margin:0 0 10px; font-size:13px; line-height:1.6; color:#64748b;">
                  For your security, this link expires in <strong>15 minutes</strong> and can only be used once.
                </p>
                <p style="margin:0; font-size:13px; line-height:1.6; color:#64748b;">
                  If you did not request a password reset, you can safely ignore this email.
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

We received a request to reset your ELENZO password.

Reset your password using this link:
${resetUrl}

This link expires in 15 minutes and can only be used once.

If you didn't request this, ignore this email.

ELENZO`,
  };
};

export default passwordResetTemplate;
