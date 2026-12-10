import test from "node:test";
import assert from "node:assert/strict";
import {
  getAvailableTools,
  parseJsonToolCall,
  isSafeWebhookURL,
  executeRegisteredTool
} from "../functions/_shared/tools.js";

const customPlugin = {
  id: "study-helper",
  name: "Study Helper",
  description: "Send a task to my study helper.",
  webhookUrl: "https://hooks.example.com/frostgpt",
  enabled: true,
  parameters: {
    type: "object",
    properties: {
      topic: { type: "string", description: "The topic to work on." }
    },
    required: ["topic"]
  }
};

test("tool registry exposes only installed and available built-in plugins", () => {
  const tools = getAvailableTools({
    activePlugins: ["web-search", "gmail", "screen-sharing"],
    gmailConnected: false,
    screenSharingActive: false
  });
  assert.deepEqual(tools.map(tool => tool.name), ["web_search"]);
  const withConnectedPlugins = getAvailableTools({
    activePlugins: ["web-search", "gmail", "screen-sharing"],
    gmailConnected: true,
    screenSharingActive: true
  });
  assert.deepEqual(withConnectedPlugins.map(tool => tool.name), [
    "web_search",
    "screen_share_get_context",
    "gmail_send_email"
  ]);
});

test("custom webhook schemas are exposed as tools", () => {
  const tools = getAvailableTools({ customPlugins: [customPlugin] });
  assert.equal(tools.length, 1);
  assert.equal(tools[0].name, "custom_study-helper");
  assert.equal(tools[0].parameters.properties.topic.type, "string");
});

test("JSON fallback accepts only declared tools and balanced JSON", () => {
  const available = ["web_search", "custom_study-helper"];
  assert.deepEqual(
    parseJsonToolCall('FROSTGPT_TOOL_CALL: {"name":"web_search","arguments":{"query":"latest Roblox Studio release"}}', available),
    { name: "web_search", arguments: { query: "latest Roblox Studio release" } }
  );
  assert.equal(
    parseJsonToolCall('FROSTGPT_TOOL_CALL: {"name":"gmail_send_email","arguments":{}}', available),
    null
  );
  assert.equal(parseJsonToolCall("No tool requested.", available), null);
});

test("webhook URLs must use public HTTPS destinations", () => {
  assert.equal(isSafeWebhookURL("https://hooks.example.com/run"), true);
  assert.equal(isSafeWebhookURL("http://hooks.example.com/run"), false);
  assert.equal(isSafeWebhookURL("https://localhost/run"), false);
  assert.equal(isSafeWebhookURL("https://127.0.0.1/run"), false);
  assert.equal(isSafeWebhookURL("https://192.168.1.10/run"), false);
  assert.equal(isSafeWebhookURL("https://user:pass@hooks.example.com/run"), false);
});

test("Gmail and custom webhook actions return an approval request before execution", async () => {
  const gmail = await executeRegisteredTool("gmail_send_email", {
    to: "student@example.com",
    subject: "Hello",
    body: "A message preview."
  }, { approved: false });
  assert.equal(gmail.requiresApproval, true);
  assert.equal(gmail.pendingApproval.to, "student@example.com");
  assert.equal(gmail.result.approval_required, true);

  const custom = await executeRegisteredTool("custom_study-helper", {
    topic: "fractions"
  }, { customPlugins: [customPlugin], approved: false });
  assert.equal(custom.requiresApproval, true);
  assert.deepEqual(custom.pendingApproval.arguments, { topic: "fractions" });
  assert.equal(custom.result.approval_required, true);
});
