import test from "node:test";
import assert from "node:assert/strict";
import { Trigger, put, serializeProject, deserializeProject, validateProject } from "../src/model.js";

test("put assigns trigger and connection IDs", () => {
  const t = new Trigger();
  put(t, "id", "t1"); put(t, "triggerId", "move");
  put(t, "touch", "door"); put(t, "action1", "signal");
  put(t, "action2", "move"); put(t, "press", "button");
  assert.equal(t.id, "t1");
  assert.equal(t.conditions.action.put2, "move");
  assert.equal(t.conditions.press.putId, "button");
});

test("project round-trips through JSON", () => {
  const t = new Trigger(); put(t, "id", "t1");
  const restored = deserializeProject(JSON.parse(JSON.stringify(serializeProject([t]))));
  assert.equal(restored[0].id, "t1");
});

test("duplicate IDs are detected", () => {
  const a = new Trigger(); const b = new Trigger();
  put(a, "id", "same"); put(b, "id", "same");
  assert.ok(validateProject({triggers:[a,b]}).some(e => e.includes("Повторяется")));
});
