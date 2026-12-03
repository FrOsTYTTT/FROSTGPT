const MODEL = "agnes-image-2.5-flash";
const API_URL = "https://apihub.agnes-ai.com/v1/images/generations";

const MAX_BODY_SIZE = 32_000;
const MAX_PROMPT_LENGTH = 2048;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequest({ request, env }) {
  if (request.method !== "POST") {
    return json({ error: "Only POST requests are supported." }, 405);
  }

  const apiKey = env.AGNES_API_KEY;
  if (typeof apiKey !== "string" || !apiKey.trim()) {
    return json({
      error: "FROSTGPT™ Image Creation is not configured yet. Add the AGNES_API_KEY secret to the Pages environment."
    }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_SIZE) {
    return json({ error: "Request is too large." }, 413);
  }

  let body;
  try {
    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_SIZE) {
      return json({ error: "Request is too large." }, 413);
    }
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Invalid request body." }, 400);
  }

  if (typeof body.prompt !== "string") {
    return json({ error: "Please enter an image description." }, 400);
  }

  const prompt = body.prompt.trim();
  if (!prompt) {
    return json({ error: "Please enter an image description." }, 400);
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return json({ error: "Image prompts cannot exceed 2048 characters." }, 400);
  }

  try {
    const upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        size: "1K",
        ratio: "1:1",
        return_base64: true
      }),
      signal: request.signal
    });

    let result;
    try {
      result = await upstream.json();
    } catch {
      console.error("Agnes image API returned a non-JSON response.");
      return json({ error: "The image provider returned an invalid response." }, 502);
    }

    if (!upstream.ok) {
      const providerMessage = typeof result?.error?.message === "string"
        ? result.error.message
        : typeof result?.message === "string"
          ? result.message
          : "";
      console.error("Agnes image API request failed:", upstream.status, providerMessage.slice(0, 300));
      return json({
        error: upstream.status === 401 || upstream.status === 403
          ? "The image provider rejected the API key. Check the AGNES_API_KEY secret."
          : upstream.status === 429
            ? "The image provider is busy or its free-tier limit has been reached. Please try again later."
            : "The image provider could not generate that image. Please try again."
      }, upstream.status === 429 ? 429 : 502);
    }

    const imageData = result?.data?.[0];
    let image = "";

    if (typeof imageData?.b64_json === "string" && imageData.b64_json) {
      image = imageData.b64_json.startsWith("data:image/")
        ? imageData.b64_json
        : `data:image/png;base64,${imageData.b64_json}`;
    } else if (typeof imageData?.url === "string" && imageData.url) {
      const imageResponse = await fetch(imageData.url, { signal: request.signal });
      if (!imageResponse.ok) {
        return json({ error: "The provider generated an image but its image file could not be retrieved." }, 502);
      }
      const contentType = imageResponse.headers.get("content-type") || "image/png";
      if (!contentType.startsWith("image/")) {
        return json({ error: "The provider returned an invalid image file." }, 502);
      }
      const bytes = new Uint8Array(await imageResponse.arrayBuffer());
      if (!bytes.length || bytes.length > 12 * 1024 * 1024) {
        return json({ error: "The generated image is empty or too large to display." }, 502);
      }
      let binary = "";
      const chunkSize = 0x8000;
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
      }
      image = `data:${contentType};base64,${btoa(binary)}`;
    }

    if (!image.startsWith("data:image/")) {
      console.error("Agnes image API response did not include usable image data.");
      return json({ error: "The image provider did not return an image." }, 502);
    }

    return json({
      image,
      model: "FROSTGPT™ Image Creation"
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      return json({ error: "Image generation was cancelled." }, 499);
    }
    console.error("Agnes image generation request failed:", error?.message || "Unknown error");
    return json({
      error: "FROSTGPT™ Image Creation could not reach the image provider. Please try again."
    }, 502);
  }
}
