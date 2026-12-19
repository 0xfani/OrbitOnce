import test from "node:test";
import assert from "node:assert/strict";
import race from "../docs/race.json";
import replay from "../docs/qa/replay-race.json";
import * as core from "../src/core";
test("recorded race needs both distinct sources, matching winner and contract #5", () => {
  for (const run of [race, replay]) {
    assert.equal(core.validRace(run), true);
    const wrong = structuredClone(run);
    wrong.paid.paid_by = run.merchant;
    assert.equal(core.validRace(wrong), false);
    const event = structuredClone(run);
    event.results.find((t) => t.status === "FAILED")!.events[0].contractId =
      "other";
    assert.equal(core.validRace(event), false);
    const dup = structuredClone(run);
    dup.results[0].hash = dup.results[1].hash;
    assert.equal(core.validRace(dup), false);
  }
});
