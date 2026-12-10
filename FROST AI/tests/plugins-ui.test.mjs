import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "../index.html"), "utf8");

test("Plugins panel script is valid JavaScript", () => {
  const anchor = 'const installedKey = "frostgpt_installed_plugins_v1";';
  const anchorIndex = html.indexOf(anchor);
  assert.notEqual(anchorIndex, -1, "Plugins panel script anchor must exist");
  const scriptStart = html.lastIndexOf("<script", anchorIndex);
  const bodyStart = html.indexOf(">", scriptStart) + 1;
  const scriptEnd = html.indexOf("</script>", anchorIndex);
  assert.ok(scriptStart >= 0 && bodyStart > scriptStart && scriptEnd > anchorIndex);
  const script = html.slice(bodyStart, scriptEnd);
  assert.doesNotThrow(() => new Function(script));
});
