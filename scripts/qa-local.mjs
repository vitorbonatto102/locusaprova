// Local QA only. The Postgres database and the simulated Auth accounts are disposable.
import { spawn } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { PGlite } from "../tmp/qa-runtime/node_modules/@electric-sql/pglite/dist/index.js";
import { PGLiteSocketServer } from "../tmp/qa-runtime/node_modules/@electric-sql/pglite-socket/dist/index.js";

const database = await PGlite.create();
const migrations = JSON.parse(await readFile(new URL("../drizzle-postgres/meta/_journal.json", import.meta.url), "utf8"));
for (const { tag } of migrations.entries) {
  await database.exec(await readFile(new URL(`../drizzle-postgres/${tag}.sql`, import.meta.url), "utf8"));
}
const socket = new PGLiteSocketServer({ db: database, host: "127.0.0.1", port: 15439, maxConnections: 8 });
await socket.start();

const accounts = new Map();
const tokens = new Map();
const key = "local-qa-key";
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function session(account) {
  const { user } = account;
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, email: user.email, exp, role: "authenticated", aud: "authenticated", nonce: randomUUID() })}`;
  const access_token = `${body}.${createHmac("sha256", key).update(body).digest("base64url")}`;
  tokens.set(access_token, user);
  return { access_token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: randomUUID(), user };
}

const auth = createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", request.headers["access-control-request-headers"] ?? "authorization, content-type, apikey");
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.setHeader("Content-Type", "application/json");
  const send = (status, data) => { response.writeHead(status); response.end(JSON.stringify(data)); };
  if (request.method === "OPTIONS") return send(200, {});
  const url = new URL(request.url, "http://127.0.0.1");
  const token = request.headers.authorization?.replace(/^Bearer /, "");
  if (url.pathname === "/auth/v1/user") return tokens.has(token) ? send(200, tokens.get(token)) : send(401, { msg: "Sessão inválida" });
  if (url.pathname === "/auth/v1/logout") { tokens.delete(token); return send(200, {}); }
  if (url.pathname === "/auth/v1/signup" || url.pathname === "/auth/v1/token") {
    let body = "";
    for await (const chunk of request) body += chunk;
    const { email, password } = JSON.parse(body);
    if (url.pathname.endsWith("signup")) {
      if (accounts.has(email)) return send(422, { msg: "Conta existente" });
      const user = { id: randomUUID(), email, aud: "authenticated", role: "authenticated", created_at: new Date().toISOString(), app_metadata: {}, user_metadata: {} };
      accounts.set(email, { user, password });
    }
    const account = accounts.get(email);
    return account?.password === password ? send(200, session(account)) : send(400, { msg: "Credenciais inválidas" });
  }
  send(404, { msg: "Rota de Auth fora do cenário local" });
});
await new Promise((resolve) => auth.listen(15440, "127.0.0.1", resolve));
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "5181"], {
  stdio: "inherit",
  env: {
    ...process.env,
    DATABASE_URL: "postgres://qa:qa@127.0.0.1:15439/postgres",
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:15440",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  },
});
app.on("exit", () => process.exit());
process.on("SIGINT", () => app.kill());
