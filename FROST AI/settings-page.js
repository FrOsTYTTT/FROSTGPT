(() => {
"use strict";
const $=id=>document.getElementById(id), KEY="frostgpt_settings_v1";
const defaults={theme:"dark",showModelSelector:true,accent:"blue",customColor:"#3694ff",fontSize:"medium",enterKey:"send",chatHistory:true,sounds:false,animations:true,preferredBackupModel:"auto",flashProvider:"online"};
let settings={...defaults};try{settings={...defaults,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{}
const accents={blue:"#3694ff",purple:"#a78bfa",green:"#35bd83"};
function apply(){const color=settings.accent==="custom"?settings.customColor:(accents[settings.accent]||accents.blue);document.documentElement.style.setProperty("--accent",/^#[0-9a-f]{6}$/i.test(color)?color:accents.blue);document.documentElement.style.setProperty("--chat-font-size",({small:"14px",medium:"17px",large:"20px"})[settings.fontSize]||"17px");const light=settings.theme==="light"||(settings.theme==="system"&&matchMedia("(prefers-color-scheme: light)").matches);document.body.classList.toggle("light-theme",light);document.body.classList.toggle("no-animations",!settings.animations);const row=$("customColorRow");if(row)row.hidden=settings.accent!=="custom";const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=light?"#f4f6f9":"#212121";}
function save(){try{localStorage.setItem(KEY,JSON.stringify(settings));if($("settingsSaved"))$("settingsSaved").textContent="✓ Settings saved"}catch{if($("settingsSaved"))$("settingsSaved").textContent="Could not save settings."}}
const map={settingTheme:"theme",settingAccent:"accent",settingCustomColor:"customColor",settingFontSize:"fontSize",settingEnter:"enterKey",settingHistory:"chatHistory",settingSounds:"sounds",settingAnimations:"animations",settingShowModelSelector:"showModelSelector",settingBackupModel:"preferredBackupModel",settingFlashProvider:"flashProvider"};
for(const [id,key] of Object.entries(map)){const el=$(id);if(!el)continue;el.type==="checkbox"?el.checked=!!settings[key]:el.value=settings[key];el.addEventListener("change",()=>{settings[key]=el.type==="checkbox"?el.checked:el.value;apply();save()})}
apply();
$("resetSettings")?.addEventListener("click",()=>{settings={...defaults};for(const [id,key] of Object.entries(map)){const el=$(id);if(el)el.type==="checkbox"?el.checked=!!settings[key]:el.value=settings[key]}apply();save()});
let prefs={language:"en-US",voiceDescription:""};try{prefs={...prefs,...JSON.parse(localStorage.getItem("frostgpt_account_preferences_v1")||"{}")}}catch{}
const lang=$("settingPreferredLanguage"),voice=$("settingVoiceDescription");
function savePrefs(){try{localStorage.setItem("frostgpt_account_preferences_v1",JSON.stringify(prefs));if($("settingsSaved"))$("settingsSaved").textContent="✓ Settings saved"}catch{}}
if(lang){lang.value=prefs.language;lang.addEventListener("change",()=>{prefs.language=lang.value;savePrefs();window.FROSTGPTI18N?.apply(prefs.language)})}
if(voice){voice.value=prefs.voiceDescription;voice.addEventListener("change",()=>{prefs.voiceDescription=voice.value.slice(0,500);savePrefs()})}
window.FROSTGPTI18N?.apply(prefs.language);
})();