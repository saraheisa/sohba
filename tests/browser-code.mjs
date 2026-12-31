/** Lets node import the app's own browser modules ("@/…", TypeScript) and pretend to be a browser. */
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");

registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    const base = path.join(root, specifier.slice(2));
    const file = [`${base}.ts`, `${base}/index.ts`].find((candidate) => existsSync(candidate));
    return { url: pathToFileURL(file ?? base).href, shortCircuit: true };
  },
  load(url, context, next) {
    if (!url.endsWith(".ts") || !url.startsWith("file:")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, String(value)),
    removeItem: (key) => void data.delete(key),
  };
}

/**
 * One browser: cookies, storage, permission and push subscription are kept per address,
 * which is what the move is about. `serve` answers fetch; `newSubscription` makes keys.
 */
export function fakeBrowser({ serve, newSubscription, standalone = false, push = true }) {
  const sites = new Map();
  const cookies = {};
  const browser = { cookies, wentTo: null, broken: false };

  const siteFor = (host) => {
    if (!sites.has(host)) sites.set(host, { storage: memoryStorage(), permission: "default", subscription: null });
    return sites.get(host);
  };

  /** Opens an address, as typing it or following a link does. */
  browser.open = (address) => {
    const url = new URL(address);
    const site = siteFor(url.host);
    browser.wentTo = null;
    const registration = {
      pushManager: {
        getSubscription: async () => {
          if (browser.broken) throw new Error("push manager is broken");
          return site.subscription;
        },
        subscribe: async () => {
          site.permission = "granted";
          const raw = newSubscription(url.host);
          site.subscription ??= {
            endpoint: raw.endpoint,
            toJSON: () => raw,
            unsubscribe: async () => {
              site.subscription = null;
              return true;
            },
          };
          return site.subscription;
        },
      },
    };
    const location = {
      host: url.host,
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
      replace: (next) => void (browser.wentTo = next),
    };
    const window = {
      location,
      localStorage: site.storage,
      history: {
        state: null,
        replaceState: (_state, _title, next) => Object.assign(location, { hash: new URL(next, url).hash }),
      },
      matchMedia: () => ({ matches: standalone }),
      isSecureContext: true,
      ...(push ? { PushManager: class {} } : {}),
    };
    const navigator = {
      userAgent: "Mozilla/5.0 Chrome/150.0 Safari/537.36",
      ...(push ? { serviceWorker: { getRegistration: async () => registration } } : {}),
    };
    const values = {
      window,
      navigator,
      Notification: { get permission() { return site.permission; } },
      fetch: async (path_, init) => {
        const reply = await serve(url.host, init.method, path_, { browser: cookies, body: JSON.parse(init.body) });
        return new Response(reply.text, { status: reply.status });
      },
    };
    for (const [name, value] of Object.entries(values)) {
      Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    }
    return registration;
  };
  browser.site = siteFor;
  return browser;
}
