(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const panel = $("websiteBuilderPanel"), openButton = $("openWebsiteBuilder");
  const closeButton = $("closeWebsiteBuilder"), promptInput = $("websiteBuilderPrompt");
  const generateButton = $("websiteBuilderGenerate"), status = $("websiteBuilderStatus");
  const preview = $("websiteBuilderPreview"), htmlEditor = $("websiteBuilderHtml");
  const cssEditor = $("websiteBuilderCss"), jsEditor = $("websiteBuilderJs");
  const tabButtons = [...document.querySelectorAll("[data-builder-tab]")];
  const editors = { html: htmlEditor, css: cssEditor, js: jsEditor };
  let activeController = null;
  let previewTimer = null;

  function setStatus(message, kind) {
    if (!status) return;
    status.textContent = message;
    status.dataset.kind = kind || "info";
  }
  function openBuilder() {
    if (!panel) return;
    panel.hidden = false;
    document.body.classList.add("website-builder-open");
    window.setTimeout(() => promptInput?.focus(), 30);
    refreshPreview();
  }
  function closeBuilder() {
    if (!panel) return;
    activeController?.abort();
    activeController = null;
    panel.hidden = true;
    document.body.classList.remove("website-builder-open");
    openButton?.focus();
  }
  function selectTab(name) {
    if (!editors[name]) return;
    tabButtons.forEach(button => {
      const selected = button.dataset.builderTab === name;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    Object.entries(editors).forEach(([key, editor]) => { editor.hidden = key !== name; });
  }
  function buildDocument() {
    const html = htmlEditor?.value || "";
    const css = (cssEditor?.value || "").replace(/<\/style/gi, "<\\/style");
    const js = (jsEditor?.value || "").replace(/<\/script/gi, "<\\/script");
    return "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
      "<style>" + css + "</style></head><body>" + html +
      "<script>" + js + "<\/script></body></html>";
  }
  function refreshPreview() {
    if (!preview) return;
    preview.srcdoc = buildDocument();
    setStatus("Preview updated.", "success");
  }
  function extractCode(reply) {
    let raw = String(reply || "").trim();
    const fence = String.fromCharCode(96).repeat(3);
    if (raw.startsWith(fence)) {
      raw = raw.replace(/^[^\n]*\n/, "").replace(/\n[^\n]*$/, "");
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return { html: String(parsed.html || ""), css: String(parsed.css || ""), js: String(parsed.js || parsed.javascript || "") };
      }
    } catch {}
    const output = { html: "", css: "", js: "" };
    const fencePattern = new RegExp(fence + "(html|css|javascript|js)\\s*([\\s\\S]*?)" + fence, "gi");
    let match;
    while ((match = fencePattern.exec(String(reply || "")))) {
      const key = match[1].toLowerCase();
      output[key === "javascript" ? "js" : key] = match[2].trim();
    }
    if (output.html || output.css || output.js) return output;
    const markerPattern = /(?:^|\n)\s*(HTML|CSS|JAVASCRIPT|JS)\s*:\s*\n/gi;
    const markers = [];
    while ((match = markerPattern.exec(raw))) markers.push({ key: match[1].toLowerCase(), start: markerPattern.lastIndex, header: match.index });
    for (let i = 0; i < markers.length; i++) {
      const item = markers[i], end = i + 1 < markers.length ? markers[i + 1].header : raw.length;
      output[item.key === "javascript" ? "js" : item.key] = raw.slice(item.start, end).trim();
    }
    if (output.html || output.css || output.js) return output;
    throw new Error("The AI reply did not contain separate HTML, CSS, and JavaScript. Try generating again.");
  }
  async function generateWebsite() {
    const request = promptInput?.value.trim();
    if (!request) { setStatus("Describe the website you want to build first.", "error"); promptInput?.focus(); return; }
    if (typeof window.FROSTGPTWebsiteBuilderGenerate !== "function") {
      setStatus("The FROSTGPT AI connection is still starting. Reload and try again.", "error"); return;
    }
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;
    generateButton.disabled = true;
    generateButton.textContent = "Generating…";
    setStatus("Sending your website brief to the selected FROSTGPT provider…", "info");
    const instruction = [
      "You are FROSTGPT Website Builder, an expert frontend developer.",
      "Create a complete, polished, responsive website from the user's brief.",
      "Return ONLY one valid JSON object with exactly three string properties: html, css, js.",
      "The html property must contain body markup only, without html/head/body tags.",
      "The css property must contain all page styling. Use responsive layouts and accessible contrast.",
      "The js property must contain browser-side interaction code. Do not use external libraries or remote scripts.",
      "Do not include Markdown fences, explanations, or extra JSON properties.",
      "Make the result self-contained and suitable for a sandboxed iframe preview.",
      "Use semantic HTML, keyboard-accessible controls, and mobile-first responsive CSS.",
      "USER WEBSITE BRIEF: " + request
    ].join("\n");
    try {
      const result = await window.FROSTGPTWebsiteBuilderGenerate(instruction, {
        signal: controller.signal,
        onProgress: message => setStatus(message || "FROSTGPT is generating your website…", "info")
      });
      if (controller.signal.aborted) return;
      const code = extractCode(result?.reply || result);
      htmlEditor.value = code.html;
      cssEditor.value = code.css;
      jsEditor.value = code.js;
      selectTab("html");
      refreshPreview();
      setStatus("Website generated. Edit the code or refresh the preview whenever you like.", "success");
    } catch (error) {
      if (error?.name === "AbortError") setStatus("Generation stopped.", "info");
      else { console.error("FROSTGPT Website Builder:", error); setStatus(error?.message || "Website generation failed. Please try again.", "error"); }
    } finally {
      if (activeController === controller) activeController = null;
      generateButton.disabled = false;
      generateButton.textContent = "Generate website";
    }
  }
  function getFullCode() {
    return buildDocument();
  }
  async function copyCode() {
    const value = getFullCode();
    try { await navigator.clipboard.writeText(value); setStatus("All website code copied.", "success"); }
    catch {
      const fallback = document.createElement("textarea");
      fallback.value = value; fallback.style.position = "fixed"; fallback.style.opacity = "0";
      document.body.appendChild(fallback); fallback.select();
      const copied = document.execCommand("copy"); fallback.remove();
      setStatus(copied ? "All website code copied." : "Copy was blocked by this browser.", copied ? "success" : "error");
    }
  }
  function downloadHtml() {
    const url = URL.createObjectURL(new Blob([buildDocument()], { type: "text/html;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "frostgpt-website.html";
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatus("Downloaded frostgpt-website.html.", "success");
  }
  function openInNewTab() {
    const url = URL.createObjectURL(new Blob([buildDocument()], { type: "text/html;charset=utf-8" }));
    const opened = window.open(url, "_blank");
    if (!opened) { URL.revokeObjectURL(url); setStatus("Your browser blocked the new tab. Allow pop-ups and try again.", "error"); return; }
    try { opened.opener = null; } catch {}
    setStatus("Opened your website in a new tab.", "success");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  openButton?.addEventListener("click", openBuilder);
  closeButton?.addEventListener("click", closeBuilder);
  generateButton?.addEventListener("click", generateWebsite);
  $("websiteBuilderRefresh")?.addEventListener("click", refreshPreview);
  $("websiteBuilderCopy")?.addEventListener("click", copyCode);
  $("websiteBuilderDownload")?.addEventListener("click", downloadHtml);
  $("websiteBuilderOpenTab")?.addEventListener("click", openInNewTab);
  tabButtons.forEach(button => button.addEventListener("click", () => selectTab(button.dataset.builderTab)));
  Object.values(editors).forEach(editor => editor?.addEventListener("input", () => {
    setStatus("Updating live preview…", "info");
    window.clearTimeout(previewTimer);
    previewTimer = window.setTimeout(refreshPreview, 350);
  }));
  document.addEventListener("keydown", event => { if (event.key === "Escape" && panel && !panel.hidden) closeBuilder(); });
  panel?.addEventListener("click", event => { if (event.target === panel) closeBuilder(); });
  selectTab("html");
})();