import assert from "node:assert/strict";
import test from "node:test";
import { definition, accepts, validSchedule, schedule } from "../form-model.js";

test("Ældre formularer, dataminimering og ugyldige skabeloner", () => {
  const q = { label: "A", options: [] };
  const spec = (questions) =>
    definition({
      title: "Test",
      questions,
      answers: ["private"],
      key: "secret",
    });
  assert.equal(accepts(q, ""), false);
  assert.ok(accepts({ ...q, options: ["A", "B"] }, "A"));
  assert.equal(spec([q]).key, undefined);
  assert.equal(spec([q]).answers, undefined);
  assert.equal(spec([{ ...q, options: ["a", "a"] }]), null);
  assert.equal(spec([{ ...q, type: "file" }]), null);
  assert.equal(validSchedule({ ...schedule, end: 20, start: 21 }, 100), false);
  assert.equal(validSchedule({ ...schedule, end: 101 }, 100), false);
});
test("Svartyper, ufuldstændige valg og grænser", () => {
  for (const [type, good, bad] of [
    ["text", "A", " "],
    ["short", "A", "x".repeat(201)],
    ["choice", "A", "C"],
    ["multi", ["A"], ["A", "A"]],
    ["rank", ["B", "A"], ["A"]],
    ["matrix", ["B", "B"], ["B"]],
    ["yes", "yes", "maybe"],
    ["rating", "10", "11"],
    ["stars", "5", "0"],
    ["emoji", "1", "6"],
    ["number", "1.5", "3"],
    ["slider", "0", "1.5"],
    ["date", "2024-02-29", "2025-02-29"],
    ["time", "23:59", "24:00"],
  ]) {
    const options = ["choice", "multi", "rank", "matrix"].includes(type)
      ? ["A", "B"]
      : [];
    const {
      questions: [q],
    } = definition({
      title: "Test",
      questions: [
        {
          type,
          label: type,
          options,
          rows: ["X", "Y"],
          min: 0,
          max: 2,
          scale: 10,
        },
      ],
    });
    assert.equal(accepts(q, good), true, type);
    assert.equal(accepts(q, bad), false, type);
    assert.equal(accepts(q, ""), false, type);
    assert.equal(accepts({ ...q, required: false }, ""), true, type);
  }
});
test("Fritekst knyttes til det valgte svar og valideres separat", () => {
  const q = {
    label: "Test",
    type: "choice",
    options: ["A", "Andet", "Forklar selv"],
    explain: [false, true, true],
    required: false,
  };
  const other = { option: "Andet", text: "B" };
  const spec = (questions) => definition({ title: "Test", questions });
  assert.deepEqual(spec([q]).questions[0].explain, q.explain);
  assert.equal(spec([{ ...q, explain: [true] }]), null);
  assert.equal(spec([{ ...q, type: "rank" }]), null);
  for (const answer of ["", "A", other]) assert.ok(accepts(q, answer));
  for (const answer of [
    "Andet",
    { ...other, text: " " },
    { ...other, text: "x".repeat(1001) },
    { ...other, option: "A" },
    { ...other, extra: 1 },
    null,
  ])
    assert.equal(accepts(q, answer), false);
  const multi = { ...q, type: "multi" };
  assert.ok(
    accepts(multi, ["A", other, { option: "Forklar selv", text: "C" }]),
  );
  assert.equal(accepts(multi, [other, { ...other, text: "C" }]), false);
  assert.equal(accepts(multi, ["A", "Andet"]), false);
});
