import test from "node:test";
import assert from "node:assert/strict";
import { parse, format, validId, blocked, Gate, resolveTx } from "../src/core";
test("stroops", () => {
  assert.equal(parse("0.0000001"), 1n);
  assert.equal(
    format(parse("1234567890123456.0000001")),
    "1234567890123456.0000001",
  );
  for (const v of ["", "0", "-1", "1e2", "1.00000001", " 2", "9".repeat(35)])
    assert.throws(() => parse(v));
});
test("canonical", () => {
  assert.ok(validId("INV-01"));
  for (const v of ["", "inv", "A\n", "B".repeat(33)]) assert.ok(!validId(v));
});
test("simulation only", () => {
  assert.ok(blocked("HostError: Error(Contract, #5)"));
  for (const v of [
    "timeout",
    "Error(Contract, #50)",
    "HostError: Error(Contract, #4)",
    "",
    "network Error(Contract, #5)",
  ])
    assert.ok(!blocked(v));
});
test("single flight and stale completion", () => {
  const g = new Gate();
  const first = g.begin()!;
  assert.equal(g.begin(), undefined);
  g.reset();
  assert.ok(!g.current(first));
  assert.ok(g.begin());
});
test("timeouts and unavailable RPC are not success", async () => {
  for (const f of [
    async () => ({ status: "NOT_FOUND" }),
    async () => {
      throw Error();
    },
  ])
    assert.equal((await resolveTx(f, 1)).status, "PENDING");
});
test("ambiguous trailing diagnostics are not proof of rejection", () => {
  assert.equal(
    blocked("HostError: Error(Contract, #5) or another code"),
    false,
  );
});
test("a confirmed payment awaiting readback must not show UNPAID", async () => {
  const { receiptStatus } = await import("../src/core");
  assert.equal(receiptStatus(false, "SUCCESS"), "VERIFYING");
  assert.equal(receiptStatus(false, "PENDING"), "PENDING");
  for (const status of ["FAILED", "BUSY", "REJECTED"]) {
    assert.equal(receiptStatus(false, status), "UNKNOWN");
    assert.equal(receiptStatus(true, status), "PAID");
  }
  assert.equal(receiptStatus(true, "SUCCESS"), "PAID");
});
test("do not lock invoice terms the funded payer cannot cover", async () => {
  const { canCover } = await import("../src/core");
  assert.equal(canCover(110n, 110n), false);
  assert.equal(canCover(120n, 110n), false);
  assert.equal(canCover(1n, parse("2.0000001")), true);
});
