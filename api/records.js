import { neon } from "@neondatabase/serverless";
import crypto from "crypto";

const sql = neon(process.env.DATABASE_URL);
const SECRET = process.env.SESSION_SECRET || "change-me";

async function ensureTable() {
  await sql`CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY,
    collection TEXT NOT NULL,
    value JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS records_collection_idx ON records(collection)`;
}
function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}
function verifyPw(stored, attempt) {
  if (!stored) return false;
  if (stored.startsWith("scrypt:")) {
    const [, salt, hash] = stored.split(":");
    const calc = crypto.scryptSync(attempt, salt, 64).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(calc));
  }
  if (stored.startsWith("sha256:")) {
    return stored === "sha256:" + crypto.createHash("sha256").update(attempt).digest("hex");
  }
  return stored === attempt;
}
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function verifyToken(token) {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expect = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  if (sig !== expect) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString());
  if (payload.exp < Date.now()) return null;
  return payload;
}
function getSession(req) {
  const cookie = req.headers.cookie || "";
  const m = cookie.match(/hb_session=([^;]+)/);
  return verifyToken(m ? decodeURIComponent(m[1]) : null);
}
function setCookie(res, token) {
  res.setHeader("Set-Cookie", `hb_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${7*24*3600}`);
}
async function getUsers() {
  const rows = await sql`SELECT id, value FROM records WHERE collection='users' ORDER BY created_at`;
  return rows;
}
async function seedAdmin() {
  const users = await getUsers();
  if (users.length === 0) {
    const admin = { key:"master-u1", name:"Zunair", username:"zunair",
      password: hashPw("12345678"), mustChangePassword:false,
      role:"Admin", branch:"Head Office", status:"Active" };
    await sql`INSERT INTO records(id, collection, value) VALUES(${"user-master-u1"}, 'users', ${JSON.stringify(admin)}::jsonb)
      ON CONFLICT(id) DO NOTHING`;
  }
}
function publicUser(u) { const { password, ...rest } = u; return { ...rest, password: "" }; }
async function prepareValue(collection, value, existingId) {
  if (collection !== "users") return value;
  const v = { ...value };
  if (v.password && !v.password.startsWith("scrypt:")) {
    // plaintext temp/new password from admin -> hash server-side
    // sha256: from old client build also re-hashed as-is is wrong, treat only non-sha as plaintext
    if (!v.password.startsWith("sha256:")) v.password = hashPw(v.password);
  }
  if (!v.password && existingId) {
    const rows = await sql`SELECT value FROM records WHERE id=${existingId}`;
    if (rows[0]) v.password = rows[0].value.password;
  }
  return v;
}

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
    await ensureTable();
    await seedAdmin();
    const { action, args = {} } = req.body || {};

    if (action === "auth.login") {
      const rows = await getUsers();
      const row = rows.find(r => (r.value.username||"").toLowerCase() === String(args.username||"").trim().toLowerCase());
      if (!row || row.value.status !== "Active" || !verifyPw(row.value.password, String(args.password||""))) {
        return res.status(401).json({ error: "Invalid username or password." });
      }
      const u = row.value;
      setCookie(res, sign({ username: u.username, role: u.role, exp: Date.now()+7*24*3600*1000 }));
      return res.json({ user: publicUser(u) });
    }
    if (action === "auth.logout") {
      res.setHeader("Set-Cookie", "hb_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
      return res.json({ ok: true });
    }

    const session = getSession(req);
    if (!session) return res.status(401).json({ error: "Not signed in" });

    if (action === "auth.me") {
      const rows = await getUsers();
      const row = rows.find(r => r.value.username === session.username);
      if (!row) return res.status(401).json({ error: "Not signed in" });
      return res.json({ user: publicUser(row.value) });
    }
    if (action === "auth.changePassword") {
      const rows = await getUsers();
      const row = rows.find(r => r.value.username === session.username);
      if (!row) return res.status(401).json({ error: "Not signed in" });
      if (!verifyPw(row.value.password, String(args.current||"")))
        return res.status(400).json({ error: "Current password is incorrect." });
      if (String(args.next||"").length < 6)
        return res.status(400).json({ error: "New password must be at least 6 characters." });
      if (args.next === args.current)
        return res.status(400).json({ error: "New password cannot be the same as the temporary/current password." });
      const updated = { ...row.value, password: hashPw(String(args.next)), mustChangePassword: false };
      await sql`UPDATE records SET value=${JSON.stringify(updated)}::jsonb WHERE id=${row.id}`;
      return res.json({ user: publicUser(updated) });
    }

    const collection = String(args.collection || "items");
    // only admin may write users; forced-change users may only change password
    const meRows = await getUsers();
    const me = meRows.find(r => r.value.username === session.username)?.value;
    if (me?.mustChangePassword) return res.status(403).json({ error: "Password change required" });
    if (collection === "users" && action !== "records.list" && me?.role !== "Admin")
      return res.status(403).json({ error: "Admin only" });

    if (action === "records.list") {
      const rows = await sql`SELECT id, value FROM records WHERE collection=${collection} ORDER BY created_at LIMIT 1000`;
      const records = rows.map(r => ({ id: r.id, value: collection === "users" ? publicUser(r.value) : r.value }));
      return res.json({ records });
    }
    if (action === "records.create") {
      const id = `${collection}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
      const value = await prepareValue(collection, args.value, null);
      await sql`INSERT INTO records(id, collection, value) VALUES(${id}, ${collection}, ${JSON.stringify(value)}::jsonb)`;
      return res.json({ id });
    }
    if (action === "records.replace") {
      const value = await prepareValue(collection, args.value, String(args.id));
      await sql`INSERT INTO records(id, collection, value) VALUES(${String(args.id)}, ${collection}, ${JSON.stringify(value)}::jsonb)
        ON CONFLICT(id) DO UPDATE SET value=EXCLUDED.value`;
      return res.json({ id: args.id });
    }
    return res.status(400).json({ error: `Unknown action ${action}` });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: String(e.message || e) });
  }
}
