// בדיקת חוקי האבטחה מול האמולטור:  npm run test:rules
// בודק מה מותר לגולש, למשתמש Google שלא ברשימה, ולעורך מורשה.
import assert from "node:assert/strict";

const PROJECT = "demo-gabay";
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.ok(host, "מריצים דרך npm run test:rules");
const base = `http://${host}/v1/projects/${PROJECT}/databases/(default)/documents`;

// האמולטור מקבל טוקן לא חתום; "owner" עוקף את החוקים
function token(email, verified = true) {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${part({ alg: "none", typ: "JWT" })}.${part({
    iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: email, user_id: email,
    iat: now, exp: now + 3600, auth_time: now, email, email_verified: verified,
    firebase: { sign_in_provider: "google.com", identities: {} },
  })}.`;
}
const users = {
  owner: "owner",
  guest: null,
  stranger: token("stranger@example.com"),
  editor: token("Editor@Example.com"), // אותיות גדולות: החוקים משווים באותיות קטנות
  unverified: token("editor@example.com", false),
};

async function call(user, method, path, fields) {
  const res = await fetch(`${base}/${path}`, {
    method,
    headers: { "content-type": "application/json", ...(users[user] && { authorization: `Bearer ${users[user]}` }) },
    body: fields && JSON.stringify({ fields }),
  });
  return res.status;
}
const text = (value) => ({ stringValue: value });

await fetch(`http://${host}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
await call("owner", "PATCH", "editors/editor@example.com", { name: text("עורך") });
await call("owner", "PATCH", "site/content", { phone: text("1") });
await call("owner", "PATCH", "media/m1", { data: text("data:image/webp;base64,AA") });
await call("owner", "PATCH", "testimonials/t1", { name: text("א") });
await call("owner", "PATCH", "history/h1", { phone: text("0") });

const OK = 200;
const NO = 403;
const image = { data: text("data:image/webp;base64,AA") };
const cases = [
  // [מי, פעולה, נתיב, שדות, תוצאה צפויה]
  ["guest", "GET", "site", null, OK],
  ["guest", "GET", "testimonials", null, OK],
  ["guest", "GET", "media/m1", null, OK],
  ["guest", "GET", "history", null, NO],
  ["guest", "GET", "editors", null, NO],
  ["guest", "GET", "editors/editor@example.com", null, NO],
  ["guest", "PATCH", "site/content", { phone: text("2") }, NO],
  ["guest", "PATCH", "testimonials/t1", { name: text("ב") }, NO],
  ["guest", "POST", "media", image, NO],
  ["stranger", "PATCH", "site/content", { phone: text("2") }, NO],
  ["stranger", "DELETE", "testimonials/t1", null, NO],
  ["stranger", "POST", "media", image, NO],
  ["stranger", "GET", "history", null, NO],
  ["stranger", "GET", "editors/editor@example.com", null, NO],
  ["stranger", "PATCH", "editors/stranger@example.com", { name: text("אני") }, NO],
  ["unverified", "PATCH", "site/content", { phone: text("2") }, NO],
  ["editor", "GET", "editors/editor@example.com", null, OK],
  ["editor", "GET", "editors", null, NO],
  ["editor", "PATCH", "editors/friend@example.com", { name: text("חבר") }, NO],
  ["editor", "PATCH", "site/content", { phone: text("2") }, OK],
  ["editor", "PATCH", "site/other", { phone: text("2") }, NO],
  ["editor", "DELETE", "site/content", null, NO],
  ["editor", "PATCH", "testimonials/t1", { name: text("ב") }, OK],
  ["editor", "DELETE", "testimonials/t1", null, OK],
  ["editor", "POST", "media", image, OK],
  ["editor", "POST", "media", { data: text("x".repeat(900_001)) }, NO],
  ["editor", "POST", "media", { ...image, extra: text("x") }, NO],
  ["editor", "PATCH", "media/m1", image, NO],
  ["editor", "DELETE", "media/m1", null, NO],
  ["editor", "GET", "history", null, OK],
  ["editor", "POST", "history", { phone: text("1") }, OK],
  ["editor", "DELETE", "history/h1", null, NO],
  ["editor", "PATCH", "secrets/a", { a: text("1") }, NO],
];

let failed = 0;
for (const [user, method, path, fields, expected] of cases) {
  const status = await call(user, method, path, fields);
  const passed = status === expected;
  if (!passed) failed++;
  console.log(`${passed ? "✓" : "✗"} ${user} ${method} ${path} → ${status}${passed ? "" : ` (צפוי ${expected})`}`);
}
console.log(failed ? `\n${failed} בדיקות נכשלו.` : `\nכל ${cases.length} הבדיקות עברו.`);
process.exit(failed ? 1 : 0);
