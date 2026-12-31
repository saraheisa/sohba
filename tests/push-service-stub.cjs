/**
 * Loaded into the test server with --require: answers for the browsers' push services, so
 * tests never send anything real. The endpoint says how it behaves (/ok-…, /dead-…, /down-…),
 * and every accepted message is noted in $PUSH_STUB_LOG.
 */
const fs = require("node:fs");
const https = require("node:https");
const { EventEmitter } = require("node:events");

const pushHosts = /(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com)$/;
const realRequest = https.request;

https.request = function request(options, onResponse) {
  const host = options.hostname ?? options.host ?? "";
  if (!pushHosts.test(host)) return realRequest.apply(this, arguments);

  const call = new EventEmitter();
  call.write = () => true;
  call.destroy = () => {};
  call.setTimeout = () => call;
  call.end = () => {
    const path = options.path ?? options.pathname ?? "";
    const statusCode = path.includes("/dead-") ? 410 : path.includes("/down-") ? 503 : 201;
    if (statusCode === 201) fs.appendFileSync(process.env.PUSH_STUB_LOG, `${path}\n`);
    const response = new EventEmitter();
    response.statusCode = statusCode;
    response.headers = {};
    response.setEncoding = () => {};
    if (onResponse) onResponse(response);
    call.emit("response", response);
    setImmediate(() => {
      response.emit("data", "");
      response.emit("end");
    });
  };
  return call;
};
