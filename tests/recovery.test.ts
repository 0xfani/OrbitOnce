import test from "node:test";
import assert from "node:assert/strict";
import { recoveryMessage } from "../src/useDesk";

test("offline status check warns against resending a pending transaction", () => {
  assert.match(recoveryMessage("PENDING"), /pending.*do not resend/i);
});

test("confirmed retries distinguish unavailable reads from invoice mismatches", () => {
  assert.match(recoveryMessage("SUCCESS"), /confirmed.*verification pending/i);
  assert.match(recoveryMessage("SUCCESS", true), /invoice mismatch/i);
});
