export default async (request) => {
  const cors = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  };
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ success: false, error: "method_not_allowed" }), { status: 405, headers: cors });
  }
  const apiUrl = process.env.BENBER_API_URL;
  const apiKey = process.env.BENBER_API_KEY;
  if (!apiUrl || !apiKey) {
    return new Response(JSON.stringify({ success: false, error: "server_configuration_missing", message: "חסרה הגדרת שרת ב-Netlify" }), { status: 500, headers: cors });
  }
  let body;
  try { body = await request.json(); }
  catch { return new Response(JSON.stringify({ success: false, error: "invalid_json" }), { status: 400, headers: cors }); }
  if (!["availability", "book"].includes(body.action)) {
    return new Response(JSON.stringify({ success: false, error: "unknown_action" }), { status: 400, headers: cors });
  }
  try {
    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, token: apiKey })
    });
    const text = await upstream.text();
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error("תשובת Google Apps Script אינה תקינה"); }
    return new Response(JSON.stringify(data), { status: upstream.ok ? 200 : upstream.status, headers: cors });
  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: "upstream_error", message: error.message || "שגיאה בחיבור ליומן" }), { status: 502, headers: cors });
  }
};
