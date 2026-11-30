(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const SETTINGS_KEY = "frostgpt_settings_v1";
  const PREFS_KEY = "frostgpt_account_preferences_v1";
  const PERSONALITY_KEY = "frostgpt_personality_v1";
  const defaults = {
    theme:"dark",showModelSelector:true,accent:"blue",customColor:"#3694ff",
    fontSize:"medium",enterKey:"send",chatHistory:true,sounds:false,
    animations:true,preferredBackupModel:"auto",flashProvider:"online"
  };
  const accents = {blue:"#3694ff",purple:"#a78bfa",green:"#35bd83"};
  const read = (key, fallback) => { try { return {...fallback,...JSON.parse(localStorage.getItem(key)||"{}")}; } catch { return {...fallback}; } };
  let settings = read(SETTINGS_KEY, defaults);
  let prefs = read(PREFS_KEY,{language:"en-US",voiceDescription:""});
  const validColor = value => /^#[0-9a-f]{6}$/i.test(value||"");
  function setStatus(message) { const el=$("settingsSaved"); if(el) el.textContent=message; }
  function applySettings() {
    const root=document.documentElement;
    const color=settings.accent==="custom"&&validColor(settings.customColor)?settings.customColor:(accents[settings.accent]||accents.blue);
    const light=settings.theme==="light"||(settings.theme==="system"&&window.matchMedia?.("(prefers-color-scheme: light)").matches);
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
  const map={settingTheme:"theme",settingAccent:"accent",settingCustomColor:"customColor",settingFontSize:"fontSize",settingEnter:"enterKey",settingHistory:"chatHistory",settingSounds:"sounds",settingAnimations:"animations",settingShowModelSelector:"showModelSelector",settingBackupModel:"preferredBackupModel",settingFlashProvider:"flashProvider"};
  for(const [id,key] of Object.entries(map)){
    const el=$(id); if(!el) continue;
    if(el.type==="checkbox") el.checked=!!settings[key]; else if(settings[key]!=null) el.value=settings[key];
    el.addEventListener("change",()=>{
      settings[key]=el.type==="checkbox"?el.checked:el.value;
      applySettings(); saveSettings();
    });
  }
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