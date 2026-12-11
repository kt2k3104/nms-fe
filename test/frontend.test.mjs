import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const loadDependency = createRequire(import.meta.url);
const ts = loadDependency("typescript");
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function load(file) {
  const filename = path.resolve(__dirname, "..", file);

  const result = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    reportDiagnostics: true,
  });

  assert.equal(
    result.diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error)
      .length,
    0,
  );

  const mod = new Module(filename);

  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  mod._compile(result.outputText, filename);

  return mod.exports;
}

const fmt = load("lib/format.ts");
let server, api, oldUrl;

before(async () => {
  server = http.createServer((req, res) => {
    const finish = (status, data) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    };

    if (req.url === "/api/v1/health")
      return finish(200, { status: "ok", version: "0.2.0" });

    if (req.url === "/api/v1/auth/login") {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const v = JSON.parse(body);
        return v.email === "admin@example.com" && v.password === "test-password"
          ? finish(200, {
              success: true,
              data: {
                access_token: "test-token",
                user: { id: 1, role: "admin" },
              },
            })
          : finish(401, { message: "Invalid credentials" });
      });
      return;
    }

    if (req.headers.authorization !== "Bearer test-token")
      return finish(401, { message: "Unauthorized" });

    if (req.url === "/api/v1/devices/router-01") {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () =>
        finish(200, {
          method: req.method,
          body: JSON.parse(body || "{}"),
          authorization: req.headers.authorization,
        }),
      );
      return;
    }

    if (req.url === "/api/v1/invalid")
      return finish(400, { message: ["invalid name", "invalid port"] });
    return finish(404, { message: "Not found" });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  oldUrl = process.env.NEXT_PUBLIC_API_URL;
  process.env.NEXT_PUBLIC_API_URL = `http://127.0.0.1:${server.address().port}/api/v1/`;
  api = load("lib/api.ts");
});

after(async () => {
  if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = oldUrl;

  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("format null separately from real zero", () => {
  assert.equal(fmt.fmt(null, "%"), "—");
  assert.equal(fmt.fmt(0, "%"), "0%");
  assert.equal(fmt.fmt(NaN), "—");
});

test("format throughput and keep missing values", () => {
  assert.equal(fmt.bps(1e6), "1 Mbps");
  assert.equal(fmt.bps(0), "0 bps");
  assert.equal(fmt.bps(null), "—");
});

test("sum available interface rates, not zero when all absent", () => {
  assert.equal(fmt.traffic([null, undefined]), null);
  assert.equal(fmt.traffic([0, null]), 0);
  assert.equal(fmt.traffic([100, null, 200]), 300);
});

test("hide stale and paused telemetry", () => {
  const latest = { data: { cpu_pct: 42 } };
  for (const status of ["UNKNOWN", "DISABLED"])
    assert.equal(fmt.current({ status, latest }), null);
  assert.equal(fmt.current({ status: "ONLINE", latest }).cpu_pct, 42);
});

test("alert descriptions and administrative closure reason", () => {
  assert.match(fmt.alertLabel("INTERFACE_DOWN:3"), /3/);
  assert.equal(fmt.reasonLabel("configuration_changed"), "Đổi cấu hình");
});

test("build query and safely encode paths", () => {
  assert.equal(
    api.query({
      status: "all",
      device_id: "",
      limit: 25,
      offset: 0,
      include_archived: true,
    }),
    "?status=all&limit=25&offset=0&include_archived=true",
  );
  assert.equal(api.idPath("a/b"), "a%2Fb");
});

test("health request and trailing slash normalization", async () => {
  assert.equal((await api.request("/health")).version, "0.2.0");
});

test("login and JWT protected mutation through actual HTTP server", async () => {
  const result = await api.login("admin@example.com", "test-password");
  const r = await api.request("/devices/router-01", result.data.access_token, {
    method: "PATCH",
    body: JSON.stringify({ enabled: false }),
  });
  assert.deepEqual(r.body, { enabled: false });
  assert.equal(r.method, "PATCH");
  assert.equal(r.authorization, "Bearer test-token");
});

test("401 and 400 errors preserve Backend messages", async () => {
  await assert.rejects(
    api.request("/devices/router-01"),
    (e) => e.status === 401 && e.message === "Unauthorized",
  );
  await assert.rejects(
    api.request("/invalid", "test-token"),
    (e) => e.status === 400 && e.message === "invalid name · invalid port",
  );
});

test("missing API URL fails explicitly", async () => {
  const prev = process.env.NEXT_PUBLIC_API_URL;
  delete process.env.NEXT_PUBLIC_API_URL;
  try {
    const empty = load("lib/api.ts");
    await assert.rejects(empty.request("/health"), /NEXT_PUBLIC_API_URL/);
  } finally {
    process.env.NEXT_PUBLIC_API_URL = prev;
  }
});
