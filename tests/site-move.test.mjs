/**
 * The move to a new address, against a real `next start` with a throwaway file store.
 * Build first: npm run build && node --test tests/site-move.test.mjs
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { fakeBrowser } from "./browser-code.mjs";

const { moveHash, readMoveHash } = await import("@/lib/move-hash");
const { lookAround, takeAlong, stopHere } = await import("@/lib/leave-old-site");
const { syncDevice, subscribe } = await import("@/lib/push/client");
const { siteMoveStore, checking } = await import("@/lib/site-move");

const NEW = "new.sohba.test";
const OLD = "old.sohba.test";
const root = path.resolve(import.meta.dirname, "..");
const cronSecret = "test-cron-secret-123";
const adminPassword = "test-admin-password";

function vapidKeys() {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return { publicKey: ecdh.getPublicKey("base64url"), privateKey: ecdh.getPrivateKey("base64url") };
}
const vapid = vapidKeys();

async function startServer(port, mode) {
  const dir = mkdtempSync(path.join(tmpdir(), "sohba-move-"));
  const log = path.join(dir, "sent.log");
  writeFileSync(log, "");
  const child = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NODE_OPTIONS: `--require ${path.join(root, "tests/push-service-stub.cjs")}`,
      PUSH_STUB_LOG: log,
      PUSH_DATA_DIR: dir,
      PUSH_SCHEDULER: "off",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      VAPID_PUBLIC_KEY: vapid.publicKey,
      VAPID_PRIVATE_KEY: vapid.privateKey,
      VAPID_SUBJECT: "https://new.sohba.test",
      CRON_SECRET: cronSecret,
      NOTIFY_ADMIN_PASSWORD: adminPassword,
      SITE_URL: `https://${NEW}`,
      OLD_SITE_HOSTS: OLD,
      SITE_MOVE: mode,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));

  /** `browser` is a cookie jar per address, as in a real browser. */
  const send = (host, method, url, { body, browser, headers = {} } = {}) =>
    new Promise((resolve, reject) => {
      const cookie = browser?.[host] ? Object.entries(browser[host]).map(([k, v]) => `${k}=${v}`).join("; ") : undefined;
      const payload = body === undefined ? "" : JSON.stringify(body);
      const request = http.request(
        {
          port,
          method,
          path: url,
          headers: {
            Host: host,
            "X-Forwarded-For": randomUUID(), // the rate limits are per visitor
            ...(cookie ? { Cookie: cookie } : {}),
            ...(method === "GET" ? {} : { Origin: `https://${host}`, "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) }),
            ...headers,
          },
        },
        (response) => {
          let text = "";
          response.setEncoding("utf8");
          response.on("data", (chunk) => (text += chunk));
          response.on("end", () => {
            for (const line of response.headers["set-cookie"] ?? []) {
              const [pair] = line.split(";");
              const at = pair.indexOf("=");
              if (browser) (browser[host] ??= {})[pair.slice(0, at)] = pair.slice(at + 1);
            }
            const json = () => JSON.parse(text);
            resolve({ status: response.statusCode, headers: response.headers, text, json });
          });
        },
      );
      request.on("error", reject);
      request.end(payload);
    });

  for (let i = 0; ; i += 1) {
    const ready = await send(NEW, "GET", "/api/push/key").catch(() => null);
    if (ready?.status === 200) break;
    if (i > 100) throw new Error(`server did not start:\n${output}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  const file = path.join(dir, "push-store.json");
  return {
    send,
    devices: () => {
      try {
        return JSON.parse(readFileSync(file, "utf8")).devices;
      } catch {
        return [];
      }
    },
    edit: (change) => {
      const data = JSON.parse(readFileSync(file, "utf8"));
      change(data);
      writeFileSync(file, JSON.stringify(data));
    },
    sent: () => readFileSync(log, "utf8").split("\n").filter(Boolean),
    reset: () => {
      rmSync(file, { force: true });
      writeFileSync(log, "");
    },
    stop: () => {
      child.kill();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** What a browser gets from pushManager.subscribe(). */
function subscription(kind = "ok") {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${kind}-${randomUUID()}`,
    keys: { p256dh: ecdh.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") },
  };
}

const page = { "Sec-Fetch-Dest": "document" };

describe("SITE_MOVE=gentle", () => {
  let server;
  let browser;
  const register = (host, sub, extra = {}) =>
    server.send(host, "POST", "/api/push/device", { browser, body: { subscription: sub, ...extra } });
  const ticket = (sub) => server.send(OLD, "POST", "/api/move/ticket", { browser, body: { endpoint: sub.endpoint } });

  before(async () => {
    server = await startServer(4311, "gentle");
  });
  after(() => server?.stop());
  beforeEach(() => {
    server.reset();
    browser = {};
  });

  test("the server redirects no page: only the browser knows who has reminders", async () => {
    for (const url of ["/", "/majlis/monday"]) assert.equal((await server.send(OLD, "GET", url, { headers: page })).status, 200);
  });

  test("only the old address reports a move", async () => {
    assert.deepEqual((await server.send(OLD, "POST", "/api/move", { body: {} })).json(), { ok: true, to: `https://${NEW}`, moved: false });
    assert.equal((await server.send(NEW, "POST", "/api/move", { body: {} })).json().to, null);
    assert.equal((await server.send("other.test", "POST", "/api/move", { body: {} })).json().to, null);
  });

  test("a switch keeps her choices and ends with exactly one device", async () => {
    const oldSub = subscription();
    const newSub = subscription();
    await register(OLD, oldSub, { majlis: ["monday", "thursday"], welcome: true });
    const { token, majlis } = (await ticket(oldSub)).json();
    assert.deepEqual(majlis, ["monday", "thursday"]);
    assert.equal(server.devices().length, 1, "asking for a token changes nothing");

    const result = (await register(NEW, newSub, { majlis, welcome: true, moveToken: token })).json();
    assert.equal(result.welcome, "moved");
    const devices = server.devices();
    assert.equal(devices.length, 1);
    assert.equal(devices[0].endpoint, newSub.endpoint);
    assert.equal(devices[0].site, NEW);
    assert.deepEqual(devices[0].majlis, ["monday", "thursday"]);
    assert.equal(server.sent().length, 2, "one welcome on the old address, one message on the new");
  });

  test("a switch works when she already had reminders on the new address", async () => {
    const oldSub = subscription();
    const newSub = subscription();
    await register(OLD, oldSub, { welcome: true });
    await register(NEW, newSub, { welcome: true });
    assert.equal(server.devices().length, 2);
    const { token } = (await ticket(oldSub)).json();
    assert.equal((await register(NEW, newSub, { moveToken: token })).json().welcome, "moved");
    assert.deepEqual(server.devices().map((device) => device.endpoint), [newSub.endpoint]);
  });

  for (const [kind, outcome] of [["down", "failed"], ["dead", "gone"]]) {
    test(`the old device stays when the new one can't be reached (${outcome}), and the token works again`, async () => {
      const oldSub = subscription();
      await register(OLD, oldSub, { welcome: true });
      const { token } = (await ticket(oldSub)).json();
      assert.equal((await register(NEW, subscription(kind), { welcome: true, moveToken: token })).json().welcome, outcome);
      assert.ok(server.devices().some((device) => device.endpoint === oldSub.endpoint), "old device still there");

      const working = subscription();
      assert.equal((await register(NEW, working, { welcome: true, moveToken: token })).json().welcome, "moved");
      assert.deepEqual(server.devices().map((device) => device.endpoint), [working.endpoint]);
    });
  }

  test("the old address can't sign her up again by itself after a switch", async () => {
    const oldSub = subscription();
    await register(OLD, oldSub, { welcome: true });
    const { token } = (await ticket(oldSub)).json();
    await register(NEW, subscription(), { welcome: true, moveToken: token });

    assert.equal((await register(OLD, oldSub)).status, 409);
    const rotated = subscription();
    assert.equal((await register(OLD, rotated, { previousEndpoint: oldSub.endpoint })).status, 409);
    assert.equal((await register(OLD, rotated)).status, 409, "known by its cookie alone");
    assert.equal(server.devices().length, 1);
    assert.equal((await server.send(OLD, "POST", "/api/move", { body: { endpoint: oldSub.endpoint } })).json().moved, true);

    // But she may turn reminders on there again herself, should the move be called off.
    assert.equal((await register(OLD, rotated, { welcome: true })).status, 200);
    assert.equal((await register(OLD, rotated)).status, 200);
  });

  test("a token removes its own device and nothing else, once", async () => {
    const mine = subscription();
    await register(OLD, mine, { welcome: true });
    const { token } = (await ticket(mine)).json();
    const other = { browser: {}, body: { subscription: subscription(), welcome: true } };
    await server.send(OLD, "POST", "/api/push/device", other);
    const otherId = server.devices().find((device) => device.endpoint === other.body.subscription.endpoint).id;

    const [, expires, signature] = token.split(".");
    const newSub = subscription();
    for (const forged of [`${otherId}.${expires}.${signature}`, `${token}x`, "x", 5, `${token.split(".")[0]}.${Number(expires) + 1}.${signature}`]) {
      assert.notEqual((await register(NEW, newSub, { moveToken: forged })).json().welcome, "moved");
    }
    assert.equal(server.devices().length, 3);
    assert.equal((await register(NEW, newSub, { moveToken: token })).json().welcome, "moved");
    assert.equal((await register(NEW, newSub, { moveToken: token })).json().welcome, "skipped");
    assert.equal(server.devices().length, 2);
  });

  test("a token goes only to the browser that owns the device", async () => {
    const sub = subscription();
    await register(OLD, sub, { welcome: true });
    const body = { endpoint: sub.endpoint };
    assert.equal((await server.send(OLD, "POST", "/api/move/ticket", { body })).status, 404, "no cookie");
    assert.equal((await server.send(NEW, "POST", "/api/move/ticket", { browser, body })).status, 404, "not the old address");
    const crossSite = await server.send(OLD, "POST", "/api/move/ticket", { browser, body, headers: { Origin: "https://evil.test" } });
    assert.equal(crossSite.status, 403);
  });

  test("records from before the move still work, and count as waiting", async () => {
    const legacy = subscription();
    await register(OLD, legacy, { majlis: ["tuesday"], welcome: true });
    server.edit((data) => delete data.devices[0].site);
    await server.send(NEW, "POST", "/api/push/device", { browser: {}, body: { subscription: subscription(), welcome: true } });

    const admin = {};
    await server.send(NEW, "POST", "/api/lantern/session", { browser: admin, body: { password: adminPassword } });
    const overview = async () => (await server.send(NEW, "GET", "/api/lantern/overview", { browser: admin })).json().totals;
    assert.deepEqual((await overview()).move, { moved: 1, waiting: 1 });

    const { token } = (await ticket(legacy)).json();
    assert.equal((await register(NEW, subscription(), { welcome: true, moveToken: token })).json().welcome, "moved");
    assert.deepEqual((await overview()).move, { moved: 2, waiting: 0 });
  });
});

describe("SITE_MOVE=everyone", () => {
  let server;
  before(async () => {
    server = await startServer(4312, "everyone");
  });
  after(() => server?.stop());

  test("every page of the old address redirects, keeping its path and query, and can be undone", async () => {
    const response = await server.send(OLD, "GET", "/majlis/monday?a=1&b=2", { headers: page });
    assert.equal(response.status, 308);
    assert.equal(response.headers.location, `https://${NEW}/majlis/monday?a=1&b=2`);
    assert.equal(response.headers["cache-control"], "no-store");
    assert.equal((await server.send(NEW, "GET", "/majlis/monday", { headers: page })).status, 200);
  });

  test("the cron, the push routes and the service worker are never redirected", async () => {
    const auth = { Authorization: `Bearer ${cronSecret}` };
    assert.equal((await server.send(OLD, "GET", "/api/notify/tick", { headers: auth })).status, 200);
    assert.equal((await server.send(OLD, "GET", `/api/notify/tick?key=${cronSecret}`)).status, 200);
    assert.equal((await server.send(OLD, "GET", "/api/push/key")).status, 200);
    assert.equal((await server.send(OLD, "GET", "/sw.js")).status, 200);
    assert.equal((await server.send(OLD, "GET", "/icon.png")).status, 200);
    assert.equal((await server.send(OLD, "GET", "/manifest.webmanifest")).status, 200);
  });

  test("a subscribed device takes its token along, and its reminders move with it", async () => {
    const browser = {};
    const oldSub = subscription();
    await server.send(OLD, "POST", "/api/push/device", { browser, body: { subscription: oldSub, majlis: ["monday"], welcome: true } });
    const response = await server.send(OLD, "GET", "/majlis/monday?a=1", { browser, headers: page });
    assert.equal(response.status, 307);
    const target = new URL(response.headers.location);
    assert.equal(target.origin + target.pathname + target.search, `https://${NEW}/majlis/monday?a=1`);
    const arrival = readMoveHash(target.hash);
    assert.equal(arrival.prefs["sohba-push-majlis"], '["monday"]');
    assert.equal(server.devices().length, 1, "still subscribed until the new one works");

    const newSub = subscription();
    const body = { subscription: newSub, welcome: true, moveToken: arrival.token };
    assert.equal((await server.send(NEW, "POST", "/api/push/device", { browser, body })).json().welcome, "moved");
    assert.deepEqual(server.devices().map((device) => device.endpoint), [newSub.endpoint]);
  });

  test("the redirect can't be pointed at another site", async () => {
    for (const evil of ["https://evil.test/", "//evil.test/", "/\\evil.test"]) {
      const response = await server.send(OLD, "GET", "/api/move/go", { headers: { "x-move-path": evil } });
      assert.equal(new URL(response.headers.location).host, NEW);
    }
  });
});

describe("SITE_MOVE=off", () => {
  let server;
  before(async () => {
    server = await startServer(4313, "off");
  });
  after(() => server?.stop());

  test("the old address works as it always did", async () => {
    assert.equal((await server.send(OLD, "GET", "/", { headers: page })).status, 200);
    assert.equal((await server.send(OLD, "POST", "/api/move", { body: {} })).json().to, null);
    const reply = await server.send(OLD, "POST", "/api/push/device", { browser: {}, body: { subscription: subscription(), welcome: true } });
    assert.equal(reply.json().welcome, "sent");
  });
});

/** The app's own browser code in a pretend browser, talking to the real server. */
describe("in the browser, SITE_MOVE=gentle", () => {
  let server;
  before(async () => {
    server = await startServer(4314, "gentle");
  });
  after(() => server?.stop());
  beforeEach(() => server.reset());

  const newBrowser = (options = {}) => {
    const kinds = options.kinds ?? {};
    return fakeBrowser({ serve: server.send, newSubscription: (host) => subscription(kinds[host]), ...options });
  };
  const visit = async (browser, address) => {
    siteMoveStore.set(checking);
    const registration = browser.open(address);
    await lookAround(`https://${NEW}`);
    return registration;
  };
  /** Pressing «فعّلي التذكير». */
  const enable = async (registration, majlis) => {
    const { subscription: made } = await subscribe(registration, new Uint8Array(0));
    return syncDevice(made, { majlis, welcome: true });
  };
  const subscribedOnOld = async (options) => {
    const browser = newBrowser(options);
    await enable(browser.open(`https://${OLD}/`), ["monday"]);
    window.localStorage.setItem("sohba-push-majlis", '["monday"]');
    return browser;
  };

  test("a visitor without reminders goes to the same page on the new address", async () => {
    for (const options of [{}, { push: false }]) {
      const browser = newBrowser(options);
      await visit(browser, `https://${OLD}/majlis/monday?a=1#part`);
      assert.equal(browser.wentTo, `https://${NEW}/majlis/monday?a=1#part`);
    }
  });

  test("nothing happens on the new address", async () => {
    const browser = newBrowser();
    await visit(browser, `https://${NEW}/`);
    assert.equal(browser.wentTo, null);
    assert.equal(siteMoveStore.get().status, "home");
  });

  test("a subscriber stays, is invited, and still gets reminders", async () => {
    const browser = await subscribedOnOld();
    await visit(browser, `https://${OLD}/majlis/monday`);
    assert.equal(browser.wentTo, null);
    assert.deepEqual(siteMoveStore.get(), { status: "staying", arrived: false, to: `https://${NEW}`, moved: false, subscribed: true });
    assert.deepEqual(server.devices().map((device) => device.endpoint), [browser.site(OLD).subscription.endpoint]);
  });

  test("the installed app is never sent away", async () => {
    const browser = newBrowser({ standalone: true });
    await visit(browser, `https://${OLD}/`);
    assert.equal(browser.wentTo, null);
    assert.equal(siteMoveStore.get().status, "staying");
  });

  test("when the browser can't say whether she has reminders, she stays", async () => {
    const browser = await subscribedOnOld();
    browser.broken = true;
    await visit(browser, `https://${OLD}/`);
    assert.equal(browser.wentTo, null);
    assert.equal(siteMoveStore.get().status, "home");
  });

  test("the whole switch: her choices arrive, one device is left, and the old address lets go", async () => {
    const browser = await subscribedOnOld();
    window.localStorage.setItem("sohba-push-khawater", "1");
    await visit(browser, `https://${OLD}/majlis/monday`);
    const link = await takeAlong(`https://${NEW}`);

    let registration = await visit(browser, link);
    assert.equal(siteMoveStore.get().arrived, true);
    assert.equal(window.location.hash, "", "the token leaves the address bar");
    assert.equal(window.localStorage.getItem("sohba-push-majlis"), '["monday"]');
    assert.equal(window.localStorage.getItem("sohba-push-khawater"), "1");
    assert.equal(server.devices()[0].site, OLD, "the old device works until she turns the new one on");

    const result = await enable(registration, ["monday"]);
    assert.equal(result.welcome, "moved");
    assert.equal(siteMoveStore.get().arrived, false);
    assert.deepEqual(server.devices().map(({ site, majlis }) => ({ site, majlis })), [{ site: NEW, majlis: ["monday"] }]);

    // Back on the old address, say from an old link: its leftover subscription goes, and so does she.
    registration = await visit(browser, `https://${OLD}/welcome`);
    assert.equal(browser.site(OLD).subscription, null);
    assert.equal(browser.wentTo, `https://${NEW}/welcome`);
    assert.equal(server.devices().length, 1);
  });

  test("a switch that fails halfway leaves the old reminders on, and finishes on a later visit", async () => {
    const kinds = { [NEW]: "down" };
    const browser = await subscribedOnOld({ kinds });
    await visit(browser, `https://${OLD}/`);
    let registration = await visit(browser, await takeAlong(`https://${NEW}`));
    assert.equal((await enable(registration, ["monday"])).welcome, "failed");
    assert.ok(server.devices().some((device) => device.site === OLD));

    // The push service works again, and she opens the new address once more.
    kinds[NEW] = "ok";
    browser.site(NEW).subscription = null;
    registration = await visit(browser, `https://${NEW}/`);
    const { subscription: made } = await subscribe(registration, new Uint8Array(0));
    assert.equal((await syncDevice(made)).welcome, "moved");
    assert.deepEqual(server.devices().map((device) => device.site), [NEW]);
  });

  test("the iPhone app's own button turns off only the old device", async () => {
    const browser = await subscribedOnOld({ standalone: true });
    await server.send(NEW, "POST", "/api/push/device", { browser: {}, body: { subscription: subscription(), welcome: true } });
    await visit(browser, `https://${OLD}/`);
    await stopHere();
    assert.equal(browser.site(OLD).subscription, null);
    assert.deepEqual(server.devices().map((device) => device.site), [NEW]);
  });
});

test("her choices travel in the link, and nothing else does", () => {
  const stored = { "sohba-push-khawater": "1", "sohba-push-majlis": '["tuesday"]', secret: "no" };
  const arrival = readMoveHash(`#${moveHash("a.b.c", { majlis: ["monday"], read: (key) => stored[key] ?? null })}`);
  assert.deepEqual(arrival, { token: "a.b.c", prefs: { "sohba-push-majlis": '["monday"]', "sohba-push-khawater": "1" } });
  assert.equal(readMoveHash(""), null);
  assert.equal(readMoveHash("#section"), null);
  assert.deepEqual(readMoveHash("#move=t&prefs=%7Bbroken"), { token: "t", prefs: {} });
  assert.deepEqual(readMoveHash(`#move=t&prefs=${encodeURIComponent('{"other":"x"}')}`).prefs, {});
});
