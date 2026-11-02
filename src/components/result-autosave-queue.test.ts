import { describe, expect, it } from "vitest";
import {
  ResultAutosaveQueue,
  type AutosaveResponse,
} from "./result-autosave-queue";
function data(value: string, version = "1") {
  const form = new FormData();
  form.set("points", value);
  form.set("version", version);
  return form;
}
describe("blur autosave queue", () => {
  it("does not save unchanged fields, including a refreshed version", async () => {
    let calls = 0;
    const queue = new ResultAutosaveQueue(
      1,
      data("10"),
      async () => {
        calls++;
        return { version: 2 };
      },
      () => {},
    );
    await queue.enqueue(data("10", "2"));
    expect(calls).toBe(0);
  });
  it("serializes blurred snapshots and uses the acknowledged version", async () => {
    const calls: Array<[string, string]> = [];
    let resolve!: (response: AutosaveResponse) => void;
    const queue = new ResultAutosaveQueue(
      1,
      data(""),
      async (form) => {
        calls.push([String(form.get("points")), String(form.get("version"))]);
        if (calls.length === 1)
          return new Promise((done) => {
            resolve = done;
          });
        return { version: 3 };
      },
      () => {},
    );
    const first = queue.enqueue(data("1"));
    await queue.enqueue(data("12"));
    await queue.enqueue(data("123"));
    expect(calls).toEqual([["1", "1"]]);
    resolve({ version: 2 });
    await first;
    expect(calls).toEqual([
      ["1", "1"],
      ["123", "2"],
    ]);
    expect(queue.version).toBe(3);
  });
  it("does not lose a correction back to the original value during a save", async () => {
    let resolve!: (response: AutosaveResponse) => void;
    const calls: string[] = [];
    const queue = new ResultAutosaveQueue(
      1,
      data("10"),
      async (form) => {
        calls.push(String(form.get("points")));
        if (calls.length === 1)
          return new Promise((done) => {
            resolve = done;
          });
        return { version: 3 };
      },
      () => {},
    );
    const first = queue.enqueue(data("20"));
    await queue.enqueue(data("10"));
    resolve({ version: 2 });
    await first;
    expect(calls).toEqual(["20", "10"]);
  });
  it("retains dirty state on failure and retries with the same version", async () => {
    const errors: string[] = [];
    let fail = true;
    const versions: string[] = [];
    const queue = new ResultAutosaveQueue(
      1,
      data(""),
      async (form) => {
        versions.push(String(form.get("version")));
        if (fail) throw Error("offline");
        return { version: 2 };
      },
      (error) => errors.push(error),
    );
    await queue.enqueue(data("12"));
    expect(errors[0]).toContain("ebaõnnestus");
    expect(queue.version).toBe(1);
    fail = false;
    await queue.enqueue(data("12"));
    expect(versions).toEqual(["1", "1"]);
    expect(errors.at(-1)).toBe("");
  });
});
