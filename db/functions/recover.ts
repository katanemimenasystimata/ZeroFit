import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
// Δημόσιο (verify_jwt=false): όποιος ξέχασε τα στοιχεία του δεν μπορεί να είναι συνδεδεμένος.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const txt = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

async function notifyAdmins(body: string) {
  const { data: c } = await admin.from("app_cfg").select("k,v").in("k", ["vapid_pub", "vapid_priv"]);
  const get = (k: string) => c?.find((r: any) => r.k === k)?.v;
  webpush.setVapidDetails("https://zero-fit.vercel.app", get("vapid_pub")!, get("vapid_priv")!);
  const { data: a } = await admin.from("admins").select("user_id");
  const { data: subs } = await admin.from("push_subs").select("endpoint,sub").in("user_id", (a || []).map((r: any) => r.user_id));
  let sent = 0;
  for (const s of subs || []) {
    try { await webpush.sendNotification(s.sub, JSON.stringify({ title: "🔑 Ξέχασε τα στοιχεία του", body, tag: "recover-" + Date.now() }), { TTL: 86400, urgency: "high" }); sent++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint); else console.log("push fail", e?.statusCode, String(e?.body || e).slice(0, 200)); }
  }
  return sent;
}

async function request(req: Request, b: any) {
  const kind = String(b.kind), who = txt(b.who, 60), contact = txt(b.contact, 80), username = kind === "password" ? txt(b.username, 20) : "";
  if (!["password", "username", "both"].includes(kind) || who.length < 2 || contact.length < 3 || (kind === "password" && username.length < 2)) return j({ error: "bad_input" }, 400);
  const ip_hash = await sha("zf-ip:" + (req.headers.get("x-forwarded-for") || "").split(",")[0].trim());
  const hour = new Date(Date.now() - 3600e3).toISOString();
  const { data: recent, error: re } = await admin.from("recovery_requests").select("ip_hash").gte("created_at", hour);
  if (re) throw re;
  if (recent.length >= 15 || recent.filter((r: any) => r.ip_hash === ip_hash).length >= 3) return j({ error: "too_many" }, 429);
  await admin.from("recovery_requests").delete().lt("created_at", new Date(Date.now() - 30 * 864e5).toISOString());
  const { error } = await admin.from("recovery_requests").insert({ kind, who, contact, username: username || null, ip_hash });
  if (error) throw error;
  const what = kind === "password" ? `κωδικό (@${username})` : kind === "username" ? "όνομα χρήστη" : "όνομα και κωδικό";
  try { console.log("admin push", await notifyAdmins(`${who}: ${what}. Άνοιξε τον Πίνακα διαχειριστή.`)); } catch (e) { console.log("notify", String(e)); }
  return j({ ok: true });
}

async function reset(b: any) {
  const token = String(b.token || ""), password = b.password;
  if (typeof password !== "string" || password.length < 6 || password.length > 72) return j({ error: "bad_password" }, 400);
  if (!/^[0-9a-f]{64}$/.test(token)) return j({ error: "bad_token" }, 400);
  const h = await sha(token), now = new Date().toISOString();
  // Το update το «πιάνει» μία φορά, ακόμα κι αν πατηθεί δύο φορές μαζί.
  const { data: t, error } = await admin.from("reset_tokens").update({ used_at: now }).eq("token_hash", h).is("used_at", null).gt("expires_at", now).select("user_id").maybeSingle();
  if (error) throw error;
  if (!t) return j({ error: "bad_token" }, 400);
  const { data: u, error: ue } = await admin.auth.admin.updateUserById(t.user_id, { password });
  if (ue) { await admin.from("reset_tokens").update({ used_at: null }).eq("token_hash", h); return j({ error: "failed" }, 500); }
  return j({ ok: true, email: u.user.email, username: u.user.user_metadata?.username || "" });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === "request") return await request(req, b);
    if (b.action === "reset") return await reset(b);
    return j({ error: "bad_request" }, 400);
  } catch (e) { console.log("recover", String((e as any)?.message || e)); return j({ error: "server" }, 500); }
});
