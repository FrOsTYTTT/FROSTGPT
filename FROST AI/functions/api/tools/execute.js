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
    if (raw.length > 32_000) return json({ error: "Tool request is too large." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request body." }, 400);

  const toolName = String(body.toolName || "");
  const argumentsValue = body.arguments && typeof body.arguments === "object" && !Array.isArray(body.arguments)
    ? body.arguments
    : {};
  const approved = body.approved === true;
  const activePlugins = Array.isArray(body.activePlugins)
    ? body.activePlugins.filter(id => ["gmail", "screen-sharing", "web-search"].includes(id))
    : [];
  const customPlugin = body.customPlugin && typeof body.customPlugin === "object" ? body.customPlugin : null;
  const customPlugins = customPlugin ? [customPlugin] : [];
  const gmailConnected = body.gmailConnected === true || (approved && toolName === "gmail_send_email");
  const screenSharingActive = body.screenSharingActive === true;
  const screenFrameCount = Math.max(0, Math.min(5, Number(body.screenFrameCount) || 0));

  const tools = getAvailableTools({
    activePlugins,
    customPlugins,
    gmailConnected,
    screenSharingActive
  });
  if (!tools.some(tool => tool.name === toolName)) {
    return json({ error: "This plugin is not installed, connected, active, or valid." }, 400);
  }

  // Gmail sends and custom webhooks are prepared first. They can execute only
  // when the user later submits this same action with approved=true.
  const sensitive = toolName === "gmail_send_email" || toolName.startsWith("custom_");
  if (sensitive && approved !== true) {
    try {
      const pending = await executeRegisteredTool(toolName, argumentsValue, {
        env, identity, customPlugins, screenSharingActive, screenFrameCount, approved: false
      });
      return json({
        success: true,
        pluginName: pending.pluginName,
        requiresApproval: true,
        pendingApproval: pending.pendingApproval,
        result: pending.result
      });
    } catch (error) {
      return json({ error: String(error?.message || "Could not prepare this plugin action.").slice(0, 320) }, 400);
    }
  }
  if (sensitive && !approved) {
    return json({ error: "A direct user approval is required before this action can run." }, 403);
  }

  try {
    const outcome = await executeRegisteredTool(toolName, argumentsValue, {
      env,
      identity,
      customPlugins,
      screenSharingActive,
      screenFrameCount,
      gmailAccessToken: typeof body.gmailAccessToken === "string" ? body.gmailAccessToken.slice(0, 5000) : "",
      approved
    });
    if (!outcome?.ok) return json({ error: "The plugin action could not be completed." }, 502);
    return json({
      success: true,
      pluginName: outcome.pluginName,
      requiresApproval: !!outcome.requiresApproval,
      pendingApproval: outcome.pendingApproval || null,
      result: outcome.result
    });
  } catch (error) {
    return json({ error: String(error?.message || "The plugin action failed.").slice(0, 320) }, 502);
  }
}
