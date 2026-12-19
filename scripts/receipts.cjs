// Standalone, read-only verification. Only allow the RPC methods used by Reader.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    const base = pathToFileURL(
      require("node:path").resolve("dist/index.html"),
    ).href;
    await p.route("https://**/*", (r) => {
      const q = r.request();
      if (
        new URL(q.url()).origin === "https://soroban-testnet.stellar.org" &&
        q.method() === "POST" &&
        ["getNetwork", "getLedgerEntries", "simulateTransaction"].includes(
          q.postDataJSON().method,
        )
      )
        return r.continue();
      return r.abort();
    });
    for (const type of ["race", "smoke", "qa/replay-race", "qa/replay-smoke"]) {
      const x = require("../docs/" + type + ".json");
      await p.goto(
        base + "?" + new URLSearchParams({ merchant: x.merchant, id: x.id }),
      );
      await p.getByText("Read directly from the contract").waitFor();
      const txt = await p.locator("article").innerText();
      assert(
        txt.includes(x.paid.paid_by) &&
          txt.includes(x.merchant) &&
          txt.includes("100 XLM"),
      );
      assert.equal(await p.locator(".tag").innerText(), "PAID");
      console.log("Verified", type);
    }
    await p.context().setOffline(true);
    await p.getByText("Verify Again").click();
    await p.getByText("Verification unavailable").waitFor();
    assert.equal(await p.locator("article").count(), 0);
    console.log("Offline removed stale receipt");
  } finally {
    await b.close();
  }
})();
