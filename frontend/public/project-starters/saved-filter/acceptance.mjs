import assert from "node:assert/strict";
import test from "node:test";
import { readFilter, saveFilter } from "./filter.mjs";

function storageFixture() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

for (const status of ["open", "closed"]) {
  test(`restores the saved ${status} selection on a fresh page`, () => {
    const storage = storageFixture();
    saveFilter(storage, status);
    assert.equal(readFilter(storage), status);
  });
}

test("defaults to all before a filter is saved", () => {
  assert.equal(readFilter(storageFixture()), "all");
});

test("defaults to all when the stored value is invalid", () => {
  const storage = storageFixture();
  saveFilter(storage, "unknown");
  assert.equal(readFilter(storage), "all");
});

test("defaults to all when storage cannot be read", () => {
  assert.equal(readFilter({ getItem() { throw new Error("Storage unavailable"); } }), "all");
});
