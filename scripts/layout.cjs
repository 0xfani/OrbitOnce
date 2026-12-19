const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ reducedMotion: "reduce" }),
      url = process.argv[2] || "http://localhost:5173/";
    let rpc = 0;
    p.on("request", (x) => {
      if (/stellar.org/.test(x.url())) rpc++;
    });
    await p.goto(url + "?ref=demo");
    await p.waitForSelector("#root>*");
    assert.equal(
      await p.locator("#desk").count(),
      1,
      "ordinary query must not open reader",
    );
    await p.evaluate(() => document.fonts.ready);
    assert.equal(
      await p
        .locator(".illustration .slipA")
        .evaluate((e) => getComputedStyle(e).opacity),
      "0",
      "reduced motion shows completed press",
    );
    for (const width of [320, 360, 390, 560, 768, 931, 1024, 1440]) {
      await p.setViewportSize({ width, height: 844 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      assert(
        await p
          .locator("h1")
          .evaluate(
            (e) =>
              e.offsetHeight < 3.1 * parseFloat(getComputedStyle(e).lineHeight),
          ),
        `headline wraps ${width}`,
      );
      assert(
        await p.getByRole("link", { name: "Check race receipt" }).isVisible(),
      );
    }
    await p.goto(url + "?merchant=bad&id=INV-001");
    await p.getByText("Invalid verification link").waitFor();
    assert.equal(rpc, 0);
    console.log("PASS layout, reduced motion, routing, no RPC");
  } finally {
    await b.close();
  }
})();
