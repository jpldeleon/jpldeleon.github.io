
const MAX_BODY_SIZE = 16 * 1024;

const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin",
});

function json(data, status, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigins = (env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const allowed = allowedOrigins.includes(origin);
    const headers = allowed ? corsHeaders(origin) : {};

    if (request.method === "OPTIONS") {
      if (!allowed) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return json({ ok: false, error: "method_not_allowed" }, 405);
    }

    if (!allowed) {
      return json({ ok: false, error: "origin" }, 403);
    }

    if (!(request.headers.get("Content-Type") || "")
      .toLowerCase().includes("application/json")) {
      return json({ ok: false, error: "content_type" }, 415, headers);
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > MAX_BODY_SIZE) {
      return json({ ok: false, error: "too_large" }, 413, headers);
    }

    const bodyText = await request.text();

    if (new TextEncoder().encode(bodyText).length > MAX_BODY_SIZE) {
      return json({ ok: false, error: "too_large" }, 413, headers);
    }

    let data;
    try {
      data = JSON.parse(bodyText);
    } catch {
      return json({ ok: false, error: "invalid_json" }, 400, headers);
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return json({ ok: false, error: "invalid_json" }, 400, headers);
    }

    // Honeypot: silently accept bot submissions without sending email.
    if (clean(data.website)) {
      return json({ ok: true }, 200, headers);
    }

    const name = clean(data.name);
    const email = clean(data.email);
    const message = clean(data.message);

    const fields = {};

    if (!name || name.length > 80) {
      fields.name = "Please enter a name (maximum 80 characters).";
    }

    if (!email || email.length > 254 || !validEmail(email)) {
      fields.email = "Please enter a valid email address.";
    }

    if (message.length < 10 || message.length > 4000) {
      fields.message = "Message must be between 10 and 4000 characters.";
    }

    if (Object.keys(fields).length) {
      return json({
        ok: false,
        error: "validation",
        fields,
      }, 400, headers);
    }

    if (!env.RESEND_API_KEY || !env.TO_EMAIL || !env.FROM_EMAIL) {
      return json({ ok: false, error: "not_configured" }, 500, headers);
    }

    // Optional Cloudflare rate-limit binding.
    if (env.RATE_LIMITER) {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.RATE_LIMITER.limit({ key: ip });

      if (!success) {
        return json({ ok: false, error: "rate_limited" }, 429, headers);
      }
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

    const emailPayload = {
      from: env.FROM_EMAIL,
      to: [env.TO_EMAIL],
      reply_to: email,
      subject: `Portfolio message from ${name.replace(/[\r\n]/g, " ")}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      html: `
        <h2>New portfolio message</h2>
        <p><strong>Name:</strong> ${safeName}</p>
        <p><strong>Email:</strong> ${safeEmail}</p>
        <p><strong>Message:</strong><br>${safeMessage}</p>
      `,
    };

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(emailPayload),
      });

      if (!response.ok) {
        return json({ ok: false, error: "delivery_failed" }, 502, headers);
      }

      return json({ ok: true }, 200, headers);
    } catch {
      return json({ ok: false, error: "delivery_failed" }, 502, headers);
    }
  },
};
