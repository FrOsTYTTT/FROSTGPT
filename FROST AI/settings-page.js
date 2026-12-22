import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

(() => {
  "use strict";
  const firebaseConfig = {
    apiKey: "AIzaSyBfpeqUE8Dau5ZV5qNszWKoey1Cl4R5zIQ",
    authDomain: "frostgpt-4e3fa.firebaseapp.com",
    databaseURL: "https://frostgpt-4e3fa-default-rtdb.firebaseio.com",
    projectId: "frostgpt-4e3fa",
    storageBucket: "frostgpt-4e3fa.firebasestorage.app",
    messagingSenderId: "650451428263",
    appId: "1:650451428263:web:ce4dd9ea1678d2686c0c82",
    measurementId: "G-7EGCH66DG6"
  };
  const $ = id => document.getElementById(id);
  let settingsAuth = null;
  let settingsAuthReady = false;
  // Return to the existing chat document when Settings was opened from it.
  // Direct visits to /settings.html fall back to the chat route.
  const closeSettingsLink = $("closeSettings");
  closeSettingsLink?.addEventListener("click", event => {
    event.preventDefault();
    let cameFromChat = false;
    try {
      const previous = new URL(document.referrer);
      const previousWasSettings = /\/settings(?:\.html)?\/?$/i.test(previous.pathname);
      cameFromChat = previous.origin === window.location.origin &&
        !previousWasSettings &&
        window.history.length > 1;
    } catch {}
    if (cameFromChat) {
      window.history.back();
      return;
    }
    window.location.replace("/");
  });

  // Resolve the real Firebase session. Firebase Auth persists its user in IndexedDB
  // in many browsers, so searching localStorage for firebase:authUser is unreliable.
  async function initializeNicknameSettings() {
    const host = $("settingsGeneralPage");
    if (!host || $("frostgptNicknameSettings")) return;

    const section = document.createElement("section");
    section.id = "frostgptNicknameSettings";
    section.style.cssText = "margin:18px 0;padding:18px;border:1px solid var(--border);border-radius:14px;color:var(--text);";
    const heading = document.createElement("h3");
    heading.textContent = "Personalization";
    heading.style.cssText = "margin:0 0 6px;font-size:16px;";
    const description = document.createElement("p");
    description.textContent = "Choose the nickname FROSTGPT uses when greeting you. This uses the same nickname saved by the chat app on this browser.";
    description.style.cssText = "margin:0 0 12px;color:var(--muted);font-size:13px;line-height:1.5;";
    const label = document.createElement("label");
    label.htmlFor = "frostgptNicknameInput";
    label.textContent = "Your nickname";
    label.style.cssText = "display:block;margin-bottom:7px;font-size:13px;font-weight:600;";
    const input = document.createElement("input");
    input.id = "frostgptNicknameInput";
    input.type = "text";
    input.maxLength = 30;
    input.autocomplete = "nickname";
    input.placeholder = "Enter a nickname";
    input.style.cssText = "box-sizing:border-box;width:100%;padding:11px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);font:inherit;";
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;";
    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "Save nickname";
    save.style.cssText = "padding:10px 14px;border:0;border-radius:9px;background:var(--accent);color:white;font:inherit;font-weight:600;cursor:pointer;";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.textContent = "Use account name";
    reset.style.cssText = "padding:10px 12px;border:1px solid var(--border);border-radius:9px;background:transparent;color:var(--text);font:inherit;cursor:pointer;";
    const status = document.createElement("p");
    status.id = "nicknameSavedStatus";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.style.cssText = "margin:10px 0 0;color:var(--muted);font-size:12px;";

    let userId = "";
    try {
      const firebaseApp = initializeApp(firebaseConfig);
      const auth = getAuth(firebaseApp);
      await auth.authStateReady();
      settingsAuth = auth;
      settingsAuthReady = true;
      userId = auth.currentUser?.uid || "";
    } catch (error) {
      console.error("FROSTGPT: Firebase auth could not be initialized for nickname settings.", error);
      status.textContent = "Could not verify your sign-in. Refresh Settings and try again.";
      settingsAuthReady = true;
    }
    void initializeServerModelSettings();

    const storageKey = userId ? `frostgpt_nickname_${userId}` : "";
    if (!userId) {
      input.disabled = true;
      save.disabled = true;
      reset.disabled = true;
      if (!status.textContent) status.textContent = "Sign in to change your nickname.";
    } else {
      try {
        input.value = localStorage.getItem(storageKey) || "";
      } catch {
        status.textContent = "Nickname storage is unavailable in this browser.";
      }
    }

    function saveNickname(value) {
      if (!userId || !storageKey) {
        status.textContent = "Sign in to change your nickname.";
        return;
      }
      const nickname = String(value || "").trim();
      if (nickname.length > 30) {
        status.textContent = "Your nickname cannot exceed 30 characters.";
        input.focus();
        return;
      }
      try {
        if (nickname) localStorage.setItem(storageKey, nickname);
        else localStorage.removeItem(storageKey);
        input.value = nickname;
        status.textContent = nickname ? "✓ Nickname saved" : "✓ Using your account name";
        setStatus(nickname ? "✓ Nickname saved on this browser" : "✓ Account name restored");
        window.dispatchEvent(new CustomEvent("frostgpt:nickname-changed", { detail: { nickname, userId } }));
      } catch (error) {
        console.error("FROSTGPT: Nickname could not be saved.", error);
        status.textContent = "Could not save your nickname in this browser.";
      }
    }
    save.addEventListener("click", () => saveNickname(input.value));
    reset.addEventListener("click", () => saveNickname(""));
    input.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveNickname(input.value);
      }
    });
    actions.append(save, reset);
    section.append(heading, description, label, input, actions, status);
    host.insertBefore(section, host.firstChild);
  }
  void initializeNicknameSettings();

  const SETTINGS_KEY = "frostgpt_settings_v1";
  const PREFS_KEY = "frostgpt_account_preferences_v1";
  const PERSONALITY_KEY = "frostgpt_personality_v1";
  const defaults = {
    theme:"dark",interfaceStyle:"chatgpt",showModelSelector:true,accent:"blue",customColor:"#3694ff",
    fontSize:"medium",enterKey:"send",chatHistory:true,sounds:false,
    animations:true,preferredBackupModel:"auto",flashProvider:"online"
  };
  const accents = {blue:"#3694ff",purple:"#a78bfa",green:"#35bd83"};
  const read = (key, fallback) => { try { return {...fallback,...JSON.parse(localStorage.getItem(key)||"{}")}; } catch { return {...fallback}; } };
  let settings = read(SETTINGS_KEY, defaults);
  if (!["online","frostai","gemini"].includes(settings.flashProvider)) settings.flashProvider = "online";
  let prefs = read(PREFS_KEY,{language:"en-US",voiceDescription:""});
  const validColor = value => /^#[0-9a-f]{6}$/i.test(value||"");
  function setStatus(message) { const el=$("settingsSaved"); if(el) el.textContent=message; }
  function applySettings() {
    const root=document.documentElement;
    const color=settings.accent==="custom"&&validColor(settings.customColor)?settings.customColor:(accents[settings.accent]||accents.blue);
    const light=settings.theme==="light"||(settings.theme==="system"&&window.matchMedia?.("(prefers-color-scheme: light)").matches);
    const interfaceStyle=["gemini","chatgpt"].includes(settings.interfaceStyle)?settings.interfaceStyle:"chatgpt";
    document.body.classList.remove("ui-style-frostgpt","ui-style-gemini","ui-style-chatgpt");
    document.body.classList.add("ui-style-"+interfaceStyle);
    root.style.setProperty("--accent",color);
    root.style.setProperty("--chat-font-size",({small:"14px",medium:"17px",large:"20px"})[settings.fontSize]||"17px");
    root.style.setProperty("--background",light?"#f4f6f9":"#212121");
    root.style.setProperty("--sidebar",light?"#e9edf3":"#171717");
    root.style.setProperty("--surface",light?"#ffffff":"#303030");
    root.style.setProperty("--surface-hover",light?"#edf1f6":"#3a3a3a");
    root.style.setProperty("--text",light?"#20242b":"#f4f4f4");
    root.style.setProperty("--muted",light?"#667085":"#a0a0a0");
    root.style.setProperty("--border",light?"#d8dee8":"#3b3b3b");
    document.body.classList.toggle("no-animations",!settings.animations);
    const custom=$("customColorRow"); if(custom) custom.hidden=settings.accent!=="custom";
    const meta=document.querySelector('meta[name="theme-color"]'); if(meta) meta.content=light?"#f4f6f9":"#212121";
  }
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings)); setStatus("✓ Settings saved on this browser"); window.dispatchEvent(new CustomEvent("frostgpt:settings-changed",{detail:{...settings}})); }
    catch { setStatus("Could not save settings in this browser."); }
  }
  // Voice playback controls belong to the standalone Settings page.
  const voiceSettingsHost = $("settingsGeneralPage");
  const voiceStorageKey = (() => {
    let uid = "";
    try {
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) || "";
    if (!key.startsWith("firebase:authUser:")) continue;
    const auth = JSON.parse(localStorage.getItem(key) || "{}");
    if (auth?.uid) { uid = auth.uid; break; }
  }
    } catch {}
    return `frostgpt_voice_${uid || "guest"}`;
  })();
  const defaultVoice = { voiceURI: "", rate: 1, pitch: 1, volume: 1 };
  let voicePrefs = { ...defaultVoice };
  try {
    const savedVoice = JSON.parse(localStorage.getItem(voiceStorageKey) || "{}");
    voicePrefs = {
  voiceURI: typeof savedVoice.voiceURI === "string" ? savedVoice.voiceURI : "",
  rate: Math.min(1.5, Math.max(0.7, Number(savedVoice.rate) || 1)),
  pitch: Math.min(2, Math.max(0.5, Number(savedVoice.pitch) || 1)),
  volume: Math.min(1, Math.max(0, Number.isFinite(Number(savedVoice.volume)) ? Number(savedVoice.volume) : 1))
    };
  } catch {}
  if (voiceSettingsHost && ! $("frostgptVoiceSettings")) {
    const section = document.createElement("section");
    section.id = "frostgptVoiceSettings";
    section.style.cssText = "margin:18px 0;padding:18px;border:1px solid var(--border);border-radius:14px;color:var(--text);";
    const heading = document.createElement("h3");
    heading.textContent = "Voice";
    heading.style.cssText = "margin:0 0 6px;font-size:16px;";
    const description = document.createElement("p");
    description.textContent = "Choose the voice used when FROSTGPT reads replies aloud, and adjust its speed, pitch, and volume.";
    description.style.cssText = "margin:0 0 14px;color:var(--muted);font-size:13px;";
    section.append(heading, description);

    function addVoiceLabel(text) {
  const label = document.createElement("label");
  label.textContent = text;
  label.style.cssText = "display:block;margin:13px 0 7px;font-size:13px;font-weight:600;";
  section.appendChild(label);
  return label;
    }
    function saveVoice() {
  try {
    localStorage.setItem(voiceStorageKey, JSON.stringify(voicePrefs));
    setStatus("✓ Voice settings saved on this browser");
  } catch {
    setStatus("Could not save voice settings.");
  }
    }
    addVoiceLabel("Voice");
    const voiceSelect = document.createElement("select");
    voiceSelect.id = "settingsSpeechVoice";
    voiceSelect.style.cssText = "box-sizing:border-box;width:100%;padding:11px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);font:inherit;";
    function populateSettingsVoices() {
  if (!("speechSynthesis" in window)) {
    voiceSelect.replaceChildren(new Option("Speech playback unavailable", ""));
    voiceSelect.disabled = true;
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  const googleVoices = voices.filter(voice => /google/i.test(voice.name || ""));
  const otherVoices = voices.filter(voice => !/google/i.test(voice.name || ""));
  const options = [new Option("Automatic browser voice", "")];
  const googleGroup = document.createElement("optgroup");
  googleGroup.label = `Google voices (${googleVoices.length})`;
  googleVoices.forEach(voice => googleGroup.appendChild(
    new Option(`${voice.name} (${voice.lang})`, voice.voiceURI)
  ));
  if (!googleVoices.length) {
    const unavailable = new Option("No Google voices exposed by this browser", "");
    unavailable.disabled = true;
    googleGroup.appendChild(unavailable);
  }
  const otherGroup = document.createElement("optgroup");
  otherGroup.label = "Other available voices";
  otherVoices.forEach(voice => otherGroup.appendChild(
    new Option(`${voice.name} (${voice.lang})`, voice.voiceURI)
  ));
  voiceSelect.replaceChildren(...options, googleGroup, otherGroup);
  voiceSelect.value = voicePrefs.voiceURI;
  if (voiceSelect.value !== voicePrefs.voiceURI) voicePrefs.voiceURI = "";
    }
    voiceSelect.addEventListener("change", () => { voicePrefs.voiceURI = voiceSelect.value; saveVoice(); });
    section.appendChild(voiceSelect);

    const voiceLabels = {};
    function addVoiceSlider(title, key, min, max, step, suffix) {
  addVoiceLabel(title);
  const row = document.createElement("div");
  row.style.cssText = "display:flex;align-items:center;gap:12px;";
  const slider = document.createElement("input");
  slider.type = "range"; slider.min = String(min); slider.max = String(max); slider.step = String(step);
  slider.value = String(voicePrefs[key]);
  slider.style.cssText = "flex:1;min-width:0;accent-color:var(--accent);";
  const value = document.createElement("span");
  value.style.cssText = "min-width:48px;text-align:right;font-size:13px;font-variant-numeric:tabular-nums;";
  const update = () => { const shown = key === "volume" ? Math.round(Number(voicePrefs[key]) * 100) : Number(voicePrefs[key]).toFixed(1); value.textContent = `${shown}${suffix}`; };
  slider.addEventListener("input", () => { voicePrefs[key] = Number(slider.value); update(); saveVoice(); });
  row.append(slider, value); section.appendChild(row); voiceLabels[key] = update; update();
    }
    addVoiceSlider("Speech speed", "rate", 0.7, 1.5, 0.1, "×");
    addVoiceSlider("Voice pitch", "pitch", 0.5, 2, 0.1, "");
    addVoiceSlider("Volume", "volume", 0, 1, 0.05, "%");
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;";
    function actionButton(text, callback) {
  const button = document.createElement("button");
  button.type = "button"; button.textContent = text;
  button.style.cssText = "padding:10px 13px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);font:inherit;cursor:pointer;";
  button.addEventListener("click", callback); return button;
    }
    actions.append(
  actionButton("▶ Preview voice", () => {
    if (!("speechSynthesis" in window)) { setStatus("Speech playback is not supported by this browser."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance("Hello! This is a preview of your FROSTGPT voice settings.");
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find(v => v.voiceURI === voicePrefs.voiceURI) || null;
    utterance.rate = voicePrefs.rate; utterance.pitch = voicePrefs.pitch; utterance.volume = voicePrefs.volume;
    window.speechSynthesis.speak(utterance);
  }),
  actionButton("↺ Reset voice", () => {
    window.speechSynthesis?.cancel();
    voicePrefs = { ...defaultVoice };
    voiceSelect.value = "";
    section.querySelectorAll('input[type="range"]').forEach((slider, index) => {
      slider.value = [voicePrefs.rate, voicePrefs.pitch, voicePrefs.volume][index];
    });
    Object.values(voiceLabels).forEach(update => update());
    saveVoice();
  })
    );
    section.appendChild(actions);
    const note = document.createElement("p");
    note.textContent = "Google voices are listed first when your browser provides them. The available voice list depends on your browser and device.";
    note.style.cssText = "margin:12px 0 0;color:var(--muted);font-size:12px;";
    section.appendChild(note);
    voiceSettingsHost.appendChild(section);
    populateSettingsVoices();
    if ("speechSynthesis" in window) window.speechSynthesis.addEventListener("voiceschanged", populateSettingsVoices);
  }

  const map={settingTheme:"theme",settingInterfaceStyle:"interfaceStyle",settingAccent:"accent",settingCustomColor:"customColor",settingFontSize:"fontSize",settingEnter:"enterKey",settingHistory:"chatHistory",settingSounds:"sounds",settingAnimations:"animations",settingShowModelSelector:"showModelSelector",settingBackupModel:"preferredBackupModel",settingFlashProvider:"flashProvider"};
  for(const [id,key] of Object.entries(map)){
    const el=$(id); if(!el) continue;
    if(el.type==="checkbox") el.checked=!!settings[key]; else if(settings[key]!=null) el.value=settings[key];
    el.addEventListener("change",()=>{
      settings[key]=el.type==="checkbox"?el.checked:el.value;


  applySettings(); saveSettings();
    });
  }

  // Show real server reachability on the standalone Settings page.
  // A successful root response confirms API availability, not model generation.
  const serverStatus = $("serverConnectionStatus");
  const providerControl = $("settingFlashProvider");
  const SERVER_HEALTH_URL = "https://sonic-pc.tail2ba9eb.ts.net/";
  let healthController = null;

  function setServerStatus(message, state) {
    if (!serverStatus) return;
    serverStatus.textContent = message;
    serverStatus.dataset.state = state;
    serverStatus.setAttribute("aria-label", message);
  }

  async function checkServerStatus() {
    if (providerControl?.value !== "frostai") {
      if (healthController) healthController.abort();
      setServerStatus("Not checked — another provider is selected.", "idle");
      return;
    }
    if (healthController) healthController.abort();
    const controller = new AbortController();
    healthController = controller;
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    setServerStatus("Checking FrOsTAI Servers…", "checking");
    try {
      const response = await fetch(SERVER_HEALTH_URL, {
        method: "GET",
        headers: { Accept: "application/json, text/plain" },
        cache: "no-store",
        signal: controller.signal
      });
      const body = await response.text();
      let data = null;
      try { data = JSON.parse(body); } catch {}
      if (response.ok && (
        String(data?.status || "").toLowerCase() === "online" ||
        /FROSTGPT API online/i.test(body)
      )) {
        setServerStatus("Connected — the FROSTGPT server API responded. Model generation has not been tested.", "connected");
      } else {
        setServerStatus(response.ok
          ? "A response arrived, but the server's online status could not be confirmed."
          : "Server responded with HTTP " + response.status + "; connection is not confirmed.", "not-reached");
      }
    } catch (error) {
      setServerStatus(error?.name === "AbortError"
        ? "No server response within 8 seconds."
        : "Server not reached. It may be offline or browser access may be blocked.", "not-reached");
    } finally {
      window.clearTimeout(timeout);
      if (healthController === controller) healthController = null;
    }
  }


  // A separate per-account model selector appears only for FROSTGPT Server AI.
  // The server owns the available model list and persists the selection per user.
  const serverModelRow = $("serverModelRow");
  const serverModelSelect = $("settingServerModel");
  const serverModelStatus = $("serverModelSavedStatus");
  const SERVER_MODEL_API_URL = SERVER_HEALTH_URL.replace(/\/$/, "") + "/api/server-model";
  const SERVER_MODEL_LABELS = {
    flash4: "FROSTGPT Flash 4.0",
    flash5: "FROSTGPT Flash 5.0 (Experimental)"
  };
  let serverModelLoaded = false;
  let serverModelSaving = false;

  function syncServerModelVisibility() {
    if (!serverModelRow) return;
    const visible = providerControl?.value === "frostai";
    serverModelRow.hidden = !visible;
    serverModelRow.style.display = visible ? "" : "none";
    if (visible && settingsAuthReady && !serverModelLoaded && !serverModelSaving) {
      void loadServerModelPreference();
    }
  }

  function setServerModelStatus(message) {
    if (serverModelStatus) serverModelStatus.textContent = message;
  }

  async function loadServerModelPreference() {
    if (!serverModelSelect) return;
    const user = settingsAuth?.currentUser;
    if (!user || user.isAnonymous) {
      serverModelSelect.disabled = true;
      setServerModelStatus("Sign in with an account to choose a FROSTGPT server model.");
      return;
    }
    serverModelSelect.disabled = true;
    setServerModelStatus("Loading your saved FROSTGPT model…");
    try {
      const token = await user.getIdToken();
      const response = await fetch(SERVER_MODEL_API_URL, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        cache: "no-store"
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load your FROSTGPT model.");
      const models = Array.isArray(result.models) ? result.models : Object.keys(SERVER_MODEL_LABELS);
      const allowed = [...new Set(models.filter(model => Object.hasOwn(SERVER_MODEL_LABELS, model)))];
      if (!allowed.length) throw new Error("The server did not return any available FROSTGPT models.");
      const currentValue = result.model;
      serverModelSelect.replaceChildren(...allowed.map(model => new Option(SERVER_MODEL_LABELS[model], model)));
      serverModelSelect.value = allowed.includes(currentValue) ? currentValue : allowed[0];
      serverModelLoaded = true;
      serverModelSelect.disabled = false;
      setServerModelStatus(`Saved · ${SERVER_MODEL_LABELS[serverModelSelect.value]} selected for your account.`);
    } catch (error) {
      serverModelSelect.disabled = true;
      setServerModelStatus(error?.message || "Could not load your FROSTGPT model.");
      console.error("FROSTGPT: Server model preference could not be loaded.", error);
    }
  }

  async function saveServerModelPreference() {
    if (!serverModelSelect || serverModelSaving) return;
    const user = settingsAuth?.currentUser;
    if (!user || user.isAnonymous) {
      setServerModelStatus("Sign in with an account to save this model.");
      return;
    }
    const model = serverModelSelect.value;
    if (!Object.hasOwn(SERVER_MODEL_LABELS, model)) return;
    serverModelSaving = true;
    serverModelSelect.disabled = true;
    setServerModelStatus("Saving your FROSTGPT model…");
    try {
      const token = await user.getIdToken();
      const response = await fetch(SERVER_MODEL_API_URL, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ model })
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || "Could not save your FROSTGPT model.");
      }
      serverModelSelect.value = result.model;
      serverModelLoaded = true;
      setServerModelStatus(`✓ Saved · ${SERVER_MODEL_LABELS[result.model] || "FROSTGPT model"} will be used for Server AI chats.`);
    } catch (error) {
      setServerModelStatus(error?.message || "Could not save your FROSTGPT model.");
      console.error("FROSTGPT: Server model preference could not be saved.", error);
      void loadServerModelPreference();
    } finally {
      serverModelSaving = false;
      if (providerControl?.value === "frostai" && serverModelLoaded) serverModelSelect.disabled = false;
    }
  }

  function initializeServerModelSettings() {
    if (!serverModelSelect || !serverModelRow) return;
    serverModelSelect.addEventListener("change", () => { void saveServerModelPreference(); });
    syncServerModelVisibility();
  }

  providerControl?.addEventListener("change", () => {
    void checkServerStatus();
    syncServerModelVisibility();
  });
  if (providerControl?.value === "frostai") void checkServerStatus();
  else setServerStatus("Select FrOsTAI Servers to check its connection.", "idle");
  syncServerModelVisibility();

  // The standalone /settings page does not load app.js, so build its
  // provider/model dropdowns here instead of exposing native browser menus.
  function makeRoundedPicker(select, labelText) {
    if (!select || select.dataset.roundedPicker === "ready") return;
    select.dataset.roundedPicker = "ready";
    const picker = document.createElement("div");
    const isWidePicker = select.id === "settingFlashProvider" || select.id === "settingBackupModel";
    picker.className = isWidePicker ? "provider-picker" : "rounded-select-picker";
    picker.innerHTML = `<button class="provider-picker-trigger" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="provider-picker-label"></span><span class="provider-picker-chevron" aria-hidden="true">▾</span></button><div class="provider-picker-menu" role="listbox" aria-label="${labelText}" hidden></div>`;
    const trigger = picker.querySelector(".provider-picker-trigger");
    const label = picker.querySelector(".provider-picker-label");
    const menu = picker.querySelector(".provider-picker-menu");
    select.parentNode.insertBefore(picker, select);
    picker.appendChild(select);
    select.hidden = true;

    function sync() {
      label.textContent = select.selectedOptions[0]?.textContent || "Choose an option";
      menu.querySelectorAll("[data-picker-value]").forEach(option => {
        const active = option.dataset.pickerValue === select.value;
        option.classList.toggle("selected", active);
        option.setAttribute("aria-selected", String(active));
      });
    }
    function close() {
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }
    [...select.options].forEach(option => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "provider-picker-option";
      item.setAttribute("role", "option");
      item.dataset.pickerValue = option.value;
      item.textContent = option.textContent;
      item.addEventListener("click", () => {
        select.value = option.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        sync(); close(); trigger.focus();
      });
      menu.appendChild(item);
    });
    trigger.addEventListener("click", () => {
      if (!menu.hidden) { close(); return; }
      const rect = trigger.getBoundingClientRect();
      menu.hidden = false;
      menu.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 220) - 12))}px`;
      menu.style.width = `${Math.max(rect.width, 220)}px`;
      menu.style.maxHeight = `${Math.max(100, Math.min(280, window.innerHeight - 32))}px`;
      menu.style.overflowY = "auto";
      const height = Math.min(menu.scrollHeight, 280);
      const above = window.innerHeight - rect.bottom < height + 12 && rect.top > height + 12;
      menu.style.top = above ? "auto" : `${rect.bottom + 8}px`;
      menu.style.bottom = above ? `${window.innerHeight - rect.top + 8}px` : "auto";
      trigger.setAttribute("aria-expanded", "true");
    });
    document.addEventListener("click", event => { if (!picker.contains(event.target)) close(); });
    document.addEventListener("keydown", event => { if (event.key === "Escape" && !menu.hidden) { close(); trigger.focus(); } });
    document.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    select.addEventListener("change", sync);
    sync();
  }
  // Convert every settings-page select into a rounded custom menu.
  document.querySelectorAll("#settingsPanel select").forEach(select => {
    makeRoundedPicker(select, select.getAttribute("aria-label") || select.id || "Choose an option");
  });

  applySettings();
  $("resetSettings")?.addEventListener("click",()=>{
    settings={...defaults};
    for(const [id,key] of Object.entries(map)){const el=$(id);if(el)el.type==="checkbox"?el.checked=!!settings[key]:el.value=settings[key];}
    applySettings();saveSettings();
  });
  const lang=$("settingPreferredLanguage"),voice=$("settingVoiceDescription");
  if(lang){lang.value=prefs.language||"en-US";lang.addEventListener("change",()=>{prefs.language=lang.value;savePrefs(true);});}
  if(voice){voice.value=prefs.voiceDescription||"";voice.addEventListener("change",()=>{prefs.voiceDescription=voice.value.slice(0,500);savePrefs(false);});}
  function savePrefs(refresh){try{localStorage.setItem(PREFS_KEY,JSON.stringify(prefs));window.FROSTGPTI18N?.apply(prefs.language);setStatus("✓ Preferences saved on this browser");if(refresh)setStatus("✓ Language saved. It will apply across FROSTGPT when you return.");}catch{setStatus("Could not save preferences.");}}
  window.FROSTGPTI18N?.apply(prefs.language||"en-US");
  const personality=$("standalonePersonalityInput"), personalityPanel=$("standalonePersonalityEditor");
  function readPersonality(){try{return localStorage.getItem(PERSONALITY_KEY)||"";}catch{return "";}}
  if(personality) personality.value=readPersonality();
  $("openPersonality")?.addEventListener("click",()=>{if(!personalityPanel)return;personalityPanel.hidden=false;personality?.focus();personalityPanel.scrollIntoView({behavior:"smooth",block:"center"});});
  $("saveStandalonePersonality")?.addEventListener("click",()=>{const value=String(personality?.value||"").trim().slice(0,1200);try{if(value)localStorage.setItem(PERSONALITY_KEY,value);else localStorage.removeItem(PERSONALITY_KEY);const s=$("standalonePersonalityStatus");if(s)s.textContent="✓ Personality saved on this browser";}catch{const s=$("standalonePersonalityStatus");if(s)s.textContent="Could not save personality."; }});
  $("resetStandalonePersonality")?.addEventListener("click",()=>{if(personality)personality.value="";try{localStorage.removeItem(PERSONALITY_KEY);}catch{}const s=$("standalonePersonalityStatus");if(s)s.textContent="Default personality restored.";});
  $("openDeveloperPortal")?.addEventListener("click",()=>{window.location.assign("/?openDeveloper=1");});
  document.querySelectorAll('a[href^="mailto:"]').forEach(a=>a.setAttribute("target","_self"));
})();