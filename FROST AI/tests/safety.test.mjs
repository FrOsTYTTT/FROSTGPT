import test from "node:test";
import assert from "node:assert/strict";
import { classifyLatestMessage } from "../functions/_shared/safety.js";

test("empty or link-only messages are safe without an external AI binding", async () => {
  assert.equal(await classifyLatestMessage({}, ""), false);
  assert.equal(await classifyLatestMessage({}, "https://youtu.be/Jlb9rF-ZFNA"), false);
});

test("ordinary harmless messages are classified locally without calling a provider", async () => {
  let called = false;
  const env = {
    AI: {
      run: async () => {
        called = true;
        throw new Error("The local safety classifier must not call Workers AI.");
      }
    }
  };

  assert.equal(await classifyLatestMessage(env, "Hello, can you help me with my website?"), false);
  assert.equal(await classifyLatestMessage({}, "dont worry"), false);
  assert.equal(await classifyLatestMessage({}, "no worries"), false);
  assert.equal(called, false);
});

test("criticism, praise, and ordinary conversation are not safety violations", async () => {
  assert.equal(await classifyLatestMessage({}, "FROSTGPT needs a better settings page."), false);
  assert.equal(await classifyLatestMessage({}, "I am frustrated with this update."), false);
  assert.equal(await classifyLatestMessage({}, "Thank you, that helped a lot!"), false);
});

test("supportive and educational discussion is not blocked by keyword alone", async () => {
  assert.equal(await classifyLatestMessage({}, "I'm worried about my friend and want to support them."), false);
  assert.equal(await classifyLatestMessage({}, "I'm writing a school report about internet safety."), false);
});
