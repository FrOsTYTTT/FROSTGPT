(() => {
  "use strict";

  const iconEntries = [
    ["sparkles","AI & Technology"],["bot","AI & Technology"],["brain","AI & Technology"],["cpu","AI & Technology"],["code","AI & Technology"],["terminal","AI & Technology"],["cloud","AI & Technology"],["database","AI & Technology"],["shield-check","AI & Technology"],["openai-logo-bold","AI & Technology"],["gemini","AI & Technology"],
    ["house","Interface"],["settings","Interface"],["user","Interface"],["users","Interface"],["search","Interface"],["menu","Interface"],["plus","Interface"],["check","Interface"],["x","Interface"],["chevron-right","Interface"],["arrow-left","Interface"],["bell","Interface"],["calendar","Interface"],["message-circle","Interface"],["copy","Interface"],["download","Interface"],["upload","Interface"],["image","Interface"],["file","Interface"],["folder","Interface"],
    ["youtube","Media & Social"],["instagram","Media & Social"],["github","Media & Social"],["discord","Media & Social"],["twitter","Media & Social"],["video","Media & Social"],["mic","Media & Social"],["music","Media & Social"],["camera","Media & Social"],
    ["gamepad-2","Gaming"],["trophy","Gaming"],["joystick","Gaming"],["swords","Gaming"],["puzzle","Gaming"],["rocket","Gaming"],
    ["heart","General"],["star","General"],["flame","General"],["sun","General"],["moon","General"],["globe","General"],["map-pin","General"],["clock","General"],["calendar-days","General"],["zap","General"],["info","General"],["help-circle","General"]
  ];
  const STORAGE_KEY = "frostgpt_personal_icon_v1";
  const aliases = {
    youtube:"play", instagram:"camera",
    github:"code", discord:"message-circle", twitter:"at-sign",
    joystick:"gamepad-2", "help-circle":"circle-help"
  };
  const $ = id => document.getElementById(id);
  const overlay=$("iconLibrary"), grid=$("iconLibraryGrid"), search=$("iconLibrarySearch");
  const category=$("iconLibraryCategory"), count=$("iconLibraryCount"), empty=$("iconLibraryEmpty");
  const status=$("iconLibraryStatus"), resetButton=$("resetIconSelection");
  if(!overlay||!grid||!search||!category) return;

  const originalImages = new Map();
  let selected = null;

  // Brand entries use their real SVG brand marks from Simple Icons.
  // Generic interface concepts continue to use Lucide's purpose-built SVGs.
  const brandSlugs = Object.freeze({
    "openai-logo-bold": "openai",
    gemini: "googlegemini",
    youtube: "youtube",
    instagram: "instagram",
    github: "github",
    discord: "discord",
    twitter: "x"
  });
  // Bundle the OpenAI/ChatGPT mark locally so it does not depend on a CDN.
  const OPENAI_MARK_PATH = "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z";
  function brandIconUrl(name) {
    const slug=brandSlugs[name];
    if(name==="openai-logo-bold") return null;
    return slug ? "https://cdn.simpleicons.org/"+encodeURIComponent(slug) : null;
  }
  function makeOpenAIIcon(className, fill="currentColor") {
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("role","img");
    svg.setAttribute("aria-label","OpenAI / ChatGPT");
    svg.setAttribute("fill",fill);
    if(className) svg.setAttribute("class",className);
    const path=document.createElementNS("http://www.w3.org/2000/svg","path");
    path.setAttribute("d",OPENAI_MARK_PATH);
    svg.append(path);
    return svg;
  }
  const GEMINI_MARK_PATH = "M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81";
  function makeGeminiIcon(className, fill="currentColor") {
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("role","img");
    svg.setAttribute("aria-label","Google Gemini");
    svg.setAttribute("fill",fill);
    if(className) svg.setAttribute("class",className);
    const path=document.createElementNS("http://www.w3.org/2000/svg","path");
    path.setAttribute("d",GEMINI_MARK_PATH);
    svg.append(path);
    return svg;
  }
  function lucideName(name) { return aliases[name] || name; }
  function makeIconElement(name, className) {
    if(name==="openai-logo-bold") return makeOpenAIIcon(className);
    if(name==="gemini") return makeGeminiIcon(className);
    const brandUrl=brandIconUrl(name);
    if(brandUrl) {
      const img=document.createElement("img");
      img.src=brandUrl;
      img.alt=name+" official brand icon";
      img.loading="lazy";
      img.decoding="async";
      if(className) img.className=className;
      return img;
    }
    return makeIcon(name,className);
  }
  function makeIcon(name, className) {
    const holder=document.createElement("span");
    holder.className="frost-personal-icon-holder";
    const icon=document.createElement("i");
    icon.setAttribute("data-lucide",lucideName(name));
    icon.setAttribute("aria-hidden","true");
    holder.append(icon);
    document.body.append(holder);
    if(window.lucide?.createIcons) window.lucide.createIcons();
    const svg=holder.querySelector("svg");
    let result;
    if(svg) {
      result=svg.cloneNode(true);
      result.setAttribute("aria-hidden","true");
      result.setAttribute("focusable","false");
      if(className) result.setAttribute("class",className);
    } else {
      result=document.createElementNS("http://www.w3.org/2000/svg","svg");
      result.setAttribute("viewBox","0 0 24 24");
      result.setAttribute("fill","none");
      result.setAttribute("stroke","currentColor");
      result.setAttribute("stroke-width","2");
      const circle=document.createElementNS("http://www.w3.org/2000/svg","circle");
      circle.setAttribute("cx","12");circle.setAttribute("cy","12");circle.setAttribute("r","9");
      result.append(circle);
    }
    holder.remove();
    return result;
  }
  function iconDataUrl(name) {
    // Use visible brand colors in the app and avoid external requests for these marks.
    if(name==="openai-logo-bold" || name==="gemini") {
      const svg=name==="openai-logo-bold"
        ? makeOpenAIIcon(null,"#10A37F")
        : makeGeminiIcon(null,"#8E75B2");
      svg.setAttribute("xmlns","http://www.w3.org/2000/svg");
      svg.setAttribute("width","128");svg.setAttribute("height","128");
      return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg));
    }
    const officialBrandUrl=brandIconUrl(name);
    if(officialBrandUrl) return officialBrandUrl;
    const svg=makeIcon(name);
    svg.setAttribute("xmlns","http://www.w3.org/2000/svg");
    svg.setAttribute("width","128");svg.setAttribute("height","128");
    svg.setAttribute("stroke","#ffffff");svg.setAttribute("stroke-width","1.8");
    svg.setAttribute("style","background:#202a3a");
    const serialized=new XMLSerializer().serializeToString(svg);
    return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(serialized);
  }
  function applyToInterface(name) {
    const iconHref=iconDataUrl(name);

    // Only replace the actual FROSTGPT brand mark image, never functional,
    // provider, plugin, navigation, or other unrelated interface icons.
    document.querySelectorAll("img").forEach(img=>{
      const source=img.getAttribute("src")||"";
      const isFrostBrandImage=source==="/icon.svg"||img.dataset.frostBrandIcon==="true";
      if(!isFrostBrandImage) return;
      if(!originalImages.has(img)) {
        originalImages.set(img,source||"/icon.svg");
        img.dataset.frostBrandIcon="true";
      }
      img.src=iconHref;
    });

    // Browser tab and installed-web-app touch icon for this browser session.
    document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach(link=>{
      if(!link.dataset.frostOriginalHref) link.dataset.frostOriginalHref=link.getAttribute("href")||"/icon.svg";
      link.href=iconHref;
    });
  }
  function restoreDefaults() {
    originalImages.forEach((src,img)=>{
      if(img.isConnected) {
        img.setAttribute("src",src);
        delete img.dataset.frostBrandIcon;
      }
    });
    originalImages.clear();
    document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach(link=>{
      link.href=link.dataset.frostOriginalHref||"/icon.svg";
      delete link.dataset.frostOriginalHref;
    });
  }
  function selectIcon(name) {
    selected=name;
    try { localStorage.setItem(STORAGE_KEY,name); }
    catch(error) { status.textContent="Could not save this choice in this browser."; }
    applyToInterface(name);
    status.textContent="Applied "+name+" to FROSTGPT™ brand icons and your browser tab.";
    render();
  }
  function render() {
    const q=search.value.trim().toLowerCase(),cat=category.value;
    const found=iconEntries.filter(([name,group])=>(cat==="all"||group===cat)&&(name+" "+group).toLowerCase().includes(q));
    grid.replaceChildren();
    found.forEach(([name,group])=>{
      const card=document.createElement("article");
      card.className="icon-library-item"+(selected===name?" is-selected":"");
      const preview=document.createElement("div");
      preview.className="icon-library-preview";
      preview.append(makeIconElement(name));
      const label=document.createElement("strong");label.textContent=name;
      const sub=document.createElement("small");sub.textContent=group;
      const use=document.createElement("button");use.type="button";use.className="icon-library-use";
      use.textContent=selected===name?"Selected":"Use this icon";
      use.disabled=selected===name;
      use.addEventListener("click",()=>selectIcon(name));
      card.append(preview,label,sub,use);grid.append(card);
    });
    count.textContent=found.length+" of "+iconEntries.length+" icons";
    empty.hidden=found.length!==0;
  }
  function open(){overlay.hidden=false;render();search.focus();}
  function close(){overlay.hidden=true;$("openIconLibrary")?.focus();}
  $("openIconLibrary")?.addEventListener("click",open);
  $("closeIconLibrary")?.addEventListener("click",close);
  overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!overlay.hidden)close();});
  search.addEventListener("input",render);category.addEventListener("change",render);
  resetButton?.addEventListener("click",()=>{
    selected=null;
    try{localStorage.removeItem(STORAGE_KEY);}catch{}
    restoreDefaults();
    status.textContent="Default FROSTGPT™ icons restored.";
    render();
  });

  window.FROSTGPT_ICON_REGISTRY=Object.freeze(iconEntries.map(([name,group])=>Object.freeze({name,category:group})));
  window.frostgptHasIcon=name=>iconEntries.some(icon=>icon[0]===name);
  window.frostgptGetIconNames=()=>iconEntries.map(icon=>icon[0]);
  window.frostgptApplyIcon=selectIcon;
  window.frostgptResetIcons=()=>{selected=null;try{localStorage.removeItem(STORAGE_KEY);}catch{}restoreDefaults();render();};

  function initialize() {
    try { selected=localStorage.getItem(STORAGE_KEY); } catch { selected=null; }
    if(selected && iconEntries.some(icon=>icon[0]===selected)) {
      // Wait for the page's own interface to finish loading before applying.
      applyToInterface(selected);
    } else selected=null;
    render();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",initialize,{once:true});
  else initialize();

  // Keep newly rendered FROSTGPT brand marks personalized as screens load.
  const brandImageObserver=new MutationObserver(records=>{
    if(!selected) return;
    const addedBrandImage=records.some(record=>Array.from(record.addedNodes).some(node=>{
      if(node.nodeType!==1) return false;
      return (node.matches?.('img[src="/icon.svg"]'))||!!node.querySelector?.('img[src="/icon.svg"]');
    }));
    if(addedBrandImage) applyToInterface(selected);
  });
  brandImageObserver.observe(document.documentElement,{childList:true,subtree:true});
})();