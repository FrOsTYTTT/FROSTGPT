import { verifyFirebaseIdentity } from "../../_shared/safety.js";
import { getAvailableTools, executeRegisteredTool } from "../../_shared/tools.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return json({ error: "Only POST requests are supported." }, 405);
  const identity = await verifyFirebaseIdentity(request);
  if (!identity?.uid) return json({ error: "Your sign-in session expired. Please sign in again." }, 401);

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 32_000) return json({ error: "Tool approval request is too large." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request body." }, 400);
  if (body.approved !== true) return json({ error: "A direct user approval is required before this action can run." }, 403);

  const toolName = String(body.toolName || "");
  const argumentsValue = body.arguments && typeof body.arguments === "object" && !Array.isArray(body.arguments)
    ? body.arguments
    : {};
  if (toolName !== "gmail_send_email" && !toolName.startsWith("custom_")) {
    return json({ error: "This endpoint only runs actions that require user approval." }, 400);
  }

  const customPlugin = body.customPlugin && typeof body.customPlugin === "object"
    ? body.customPlugin
    : null;
  const activePlugins = toolName === "gmail_send_email" ? ["gmail"] : [];
  const tools = getAvailableTools({
    activePlugins,
    customPlugins: customPlugin ? [customPlugin] : [],
    gmailConnected: toolName === "gmail_send_email"
  });
  if (!tools.some(tool => tool.name === toolName)) {
    return json({ error: "This plugin is no longer installed or its configuration is invalid." }, 400);
  }

  try {
    const outcome = await executeRegisteredTool(toolName, argumentsValue, {
      env,
      identity,
      customPlugins: customPlugin ? [customPlugin] : [],
      gmailAccessToken: typeof body.gmailAccessToken === "string" ? body.gmailAccessToken.slice(0, 5000) : "",
      approved: true
    });
    if (!outcome?.ok) return json({ error: "The approved plugin action could not be completed." }, 502);
    return json({
      success: true,
      pluginName: outcome.pluginName,
      result: outcome.result
    });
  } catch (error) {
    return json({ error: String(error?.message || "The approved plugin action failed.").slice(0, 320) }, 502);
  }
}
