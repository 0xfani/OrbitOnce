const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] }),
    c = await b.newContext({
      permissions: ["clipboard-read", "clipboard-write"],
      viewport: { width: 1440, height: 860 },
    }),
    p = await c.newPage(),
    url = process.argv[2] || "http://localhost:5173/",
    out = "docs/qa/";
  assert(
    !(process.env.INTERRUPT && process.env.READBACK),
    "Run interruption modes separately",
  );
  let calls = 0,
    faucet = 0,
    send = 0;
  const errors = [];
  c.on("page", (q) => q.on("pageerror", (e) => errors.push(e.message)));
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 240));
  });
  c.on("request", (r) => {
    if (r.url().includes("friendbot")) faucet++;
    if (r.url().includes("soroban-testnet")) {
      calls++;
      if (r.postData()?.includes("sendTransaction")) send++;
    }
  });
  p.setDefaultTimeout(75000);
  const text = () => p.locator("#desk").innerText({ timeout: 1500 });
  const button = (s) => p.getByRole("button", { name: s, exact: true });
  async function shot(id, name) {
    for (const [size, width, height] of [
      ["desktop", 1440, 860],
      ["mobile", 390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(
        (id) => document.getElementById(id).scrollIntoView(),
        id,
      );
      await p.waitForTimeout(id === "overview" ? 2000 : 320);
      const o = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(o, 0, `${size} overflow ${o}`);
      await p.screenshot({ path: out + size + "-" + name + ".png" });
      if (width === 390)
        await p
          .locator("#" + id)
          .screenshot({ path: out + size + "-" + name + "-section.png" });
    }
    await p.setViewportSize({ width: 1440, height: 860 });
  }
  try {
    await p.goto(url);
    await p.waitForSelector("#desk", { timeout: 6000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(2000);
    await shot("overview", "overview");
    assert.equal(calls + faucet, 0);
    await p.locator("header .btn").focus();
    await p.keyboard.press("Enter");
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await p
        .locator(".illustration .seal")
        .first()
        .evaluate((e) => getComputedStyle(e).animationName),
      "none",
    );
    assert.equal(faucet, 0);
    if (process.env.CHECK) return;
    const start = Date.now();
    if (process.env.INTERRUPT) {
      await p.route("**/friendbot.stellar.org/**", (r) => r.abort(), {
        times: 1,
      });
    }
    await button("Start Testnet Demo").evaluate((e) => {
      e.click();
      e.click();
    });
    if (process.env.INTERRUPT) {
      await button("Retry missing accounts").click();
    }
    await button("Create Invoice").waitFor();
    const amount = p.getByLabel("Amount · XLM");
    await amount.fill("9999999");
    assert(await button("Create Invoice").isDisabled());
    const amountText = process.env.READBACK ? "0.0000001" : "100";
    await amount.fill(amountText);
    assert.equal(faucet, process.env.INTERRUPT ? 4 : 3);
    await button("Create Invoice").evaluate((e) => {
      e.click();
      e.click();
    });
    await button(`Pay ${amountText} XLM as A`).waitFor();
    assert.equal(send, 1);
    await button("Copy verification link").click();
    await button("Copied").waitFor();
    const link = await p.evaluate(() => navigator.clipboard.readText());
    console.log("verification", link);
    const q = await c.newPage();
    const check = async (state, l = link) => {
      await q.goto(l);
      await q.getByText(state, { exact: true }).first().waitFor();
      console.log(state);
      assert.equal(faucet, process.env.INTERRUPT ? 4 : 3);
    };
    await check("UNPAID");
    await check("Invoice not found", link.replace("INV-001", "NONE"));
    await q.route("**/soroban-testnet.stellar.org/**", (r) => r.abort());
    await check("Verification unavailable");
    await q.unrouteAll();
    if (process.env.INTERRUPT) {
      await p.route("**/soroban-testnet.stellar.org/**", (r) =>
        r.request().postData()?.includes("getTransaction")
          ? r.abort()
          : r.continue(),
      );
    }
    if (process.env.READBACK) {
      // After submission, interrupt the next contract read, never the ledger response.
      await p.route("**/soroban-testnet.stellar.org/**", (route) =>
        send === 2 &&
        route.request().postData()?.includes("simulateTransaction")
          ? route.abort()
          : route.continue(),
      );
    }
    await button(`Pay ${amountText} XLM as A`).evaluate((e) => {
      e.click();
      e.click();
    });
    if (process.env.INTERRUPT) {
      await button("Check status").waitFor();
      await p.unrouteAll();
      await button("Check status").click();
    }
    if (process.env.READBACK) {
      await button("Verify Again").waitFor();
      assert.equal(await p.locator("article .tag").innerText(), "VERIFYING");
      console.log("Readback interrupted; confirmed, not UNPAID");
      await p.unrouteAll();
      await button("Verify Again").click();
    }
    await button("Test Duplicate as B").waitFor();
    await check("PAID");
    await shot("desk", "paid");
    assert.equal(await p.locator("article .tag").innerText(), "PAID");
    await p.route("**/soroban-testnet.stellar.org/**", (r) => r.abort());
    await button("Test Duplicate as B").click();
    await p
      .getByText("Duplicate protection not verified", { exact: true })
      .first()
      .waitFor();
    await p.unrouteAll();
    await button("Test Duplicate as B").click();
    await button("Verify Again").waitFor();
    await button("Verify Again").click();
    await p.getByText("Verified again · winner unchanged").waitFor();
    console.log(
      "seconds",
      (Date.now() - start) / 1000,
      await p.locator("#proof").innerText(),
    );
    assert(
      (await p.locator("#proof").innerText()).includes(
        `Received: +${amountText} XLM`,
      ),
    );
    assert.equal(send, 2);
    assert.equal(faucet, process.env.INTERRUPT ? 4 : 3);
    assert(
      (await p.locator("#proof").innerText()).includes("Since pay: 0 XLM"),
    );
    assert.equal(await p.locator('#proof a[href*="/testnet/tx/"]').count(), 2);
    await shot("desk", "duplicate");
    await shot("proof", "proof");
    await shot("judges", "judges");
    const race = require("../docs/race.json");
    if (race.contract === require("../src/network.json").contract) {
      const raceLink = await p
        .getByRole("link", { name: "Check race receipt" })
        .evaluate((a) => a.href);
      await check("PAID", raceLink);
      assert(
        (await q.locator("article").innerText()).includes(race.paid.paid_by),
      );
    }
    assert.equal(send, 2);
    p.once("dialog", (x) => x.accept());
    await button("New Demo").click();
    await button("Start Testnet Demo").waitFor();
    assert.equal(await p.locator("#proof a").count(), 0);
    assert.equal(
      await p.evaluate(() => localStorage.length + sessionStorage.length),
      0,
    );
    assert.equal(errors.length, 0);
    console.log("PASS", calls, send, faucet);
  } catch (e) {
    console.log(String(e).slice(0, 450), await text().catch(() => ""), {
      calls,
      faucet,
      send,
      errors,
    });
    process.exitCode = 1;
  } finally {
    await b.close();
  }
})();
