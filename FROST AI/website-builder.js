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
  const viewport = $("websiteBuilderViewport");
  const consolePanel = $("websiteBuilderConsole");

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
    const diagnostics = "<script>(function(){function report(kind,message,line){parent.postMessage({type:'frost-builder-console',kind:kind,message:String(message||''),line:line||0},'*')}window.addEventListener('error',function(e){report('error',e.message,e.lineno)});window.addEventListener('unhandledrejection',function(e){report('error',e.reason&&e.reason.message||e.reason,0)});console.error=function(){report('error',Array.from(arguments).join(' '),0)};console.warn=function(){report('warning',Array.from(arguments).join(' '),0)}})();<\/script>";
    return "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
      "<style>" + css + "</style></head><body>" + html + diagnostics +
      "<script>" + js + "<\/script></body></html>";
  }
  function refreshPreview() {
    if (!preview) return;
    preview.srcdoc = buildDocument();
    if (consolePanel) consolePanel.textContent = "No preview errors reported.";
    setStatus("Preview updated.", "success");
  }
  function setViewport(mode) {
    if (!preview) return;
    const widths = { desktop: "100%", tablet: "768px", mobile: "390px" };
    preview.style.width = widths[mode] || "100%";
    preview.dataset.viewport = mode || "desktop";
  }
  function extractCode(reply) {
    const original = String(reply || "").trim();
    if (!original) throw new Error("The AI returned an empty response. Try generating again.");
    const fence = String.fromCharCode(96).repeat(3);
    let raw = original.replace(/^\uFEFF/, "").trim();
    const jsonFence = new RegExp("^" + fence + "(?:json)?\\s*([\\s\\S]*?)\\s*" + fence + "$", "i");
    const wrapped = raw.match(jsonFence);
    if (wrapped) raw = wrapped[1].trim();
    const first = raw.indexOf("{"), last = raw.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        const parsed = JSON.parse(raw.slice(first, last + 1));
        if (parsed && typeof parsed === "object") {
          const code = { html: String(parsed.html || ""), css: String(parsed.css || ""), js: String(parsed.js || parsed.javascript || "") };
          if (code.html || code.css || code.js) return splitInlineAssets(code);
        }
      } catch {}
    }
    const output = { html: "", css: "", js: "" };
    const fencePattern = new RegExp(fence + "\\s*(html|css|javascript|js)\\s*\\n?([\\s\\S]*?)" + fence, "gi");
    let match;
    while ((match = fencePattern.exec(original))) {
      const key = match[1].toLowerCase();
      output[key === "javascript" ? "js" : key] = match[2].trim();
    }
    if (output.html || output.css || output.js) return splitInlineAssets(output);
    const sectionPattern = /(?:^|\n)\s*(?:#{1,3}\s*)?(HTML|CSS|JAVASCRIPT|JS)(?:\s+CODE)?\s*:?\s*\n/gi;
    const sections = [];
    while ((match = sectionPattern.exec(original))) sections.push({ key: match[1].toLowerCase(), start: sectionPattern.lastIndex, header: match.index });
    for (let i = 0; i < sections.length; i++) {
      const item = sections[i], next = sections[i + 1];
      const chunk = original.slice(item.start, next ? next.header : original.length).trim();
      const fenced = chunk.match(new RegExp("^" + fence + "\\s*(?:[a-z0-9_-]+)?\\s*\\n?([\\s\\S]*?)\\s*" + fence + "$", "i"));
      output[item.key === "javascript" ? "js" : item.key] = (fenced ? fenced[1] : chunk).trim();
    }
    if (output.html || output.css || output.js) return splitInlineAssets(output);
    throw new Error("FROSTGPT couldn't identify the website code sections. Try again, or ask it to return HTML, CSS, and JavaScript separately.");
  }
  function splitInlineAssets(code) {
    let html = code.html || "", css = code.css || "", js = code.js || "";
    if (!css) html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, value) => { css += (css ? "\n" : "") + value.trim(); return ""; });
    if (!js) html = html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (_, value) => { js += (js ? "\n" : "") + value.trim(); return ""; });
    html = html.replace(/^\s*<!doctype[^>]*>/i, "").replace(/<\/?(?:html|head|body)\b[^>]*>/gi, "").trim();
    return { html, css, js };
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
  window.addEventListener("message", event => {
    if (!preview || event.source !== preview.contentWindow || event.data?.type !== "frost-builder-console") return;
    const kind = event.data.kind === "warning" ? "Warning" : "Error";
    const detail = (event.data.message || "Unknown preview issue").slice(0, 500);
    if (consolePanel) {
      const previous = consolePanel.textContent === "No preview errors reported." ? "" : consolePanel.textContent + "\\n";
      consolePanel.textContent = (previous + kind + (event.data.line ? " (line " + event.data.line + ")" : "") + ": " + detail).slice(-3000);
    }
    if (event.data.kind !== "warning") setStatus("Preview reported a JavaScript error. Check the diagnostics panel.", "error");
  });
  viewport?.addEventListener("change", () => setViewport(viewport.value));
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
  setViewport(viewport?.value || "desktop");
})();