(() => {
  "use strict";

  const iconEntries = [
    ["sparkles","AI & Technology"],["bot","AI & Technology"],["brain","AI & Technology"],["cpu","AI & Technology"],["code","AI & Technology"],["terminal","AI & Technology"],["cloud","AI & Technology"],["database","AI & Technology"],["shield-check","AI & Technology"],["openai-logo-bold","AI & Technology"],
    ["house","Interface"],["settings","Interface"],["user","Interface"],["users","Interface"],["search","Interface"],["menu","Interface"],["plus","Interface"],["check","Interface"],["x","Interface"],["chevron-right","Interface"],["arrow-left","Interface"],["bell","Interface"],["calendar","Interface"],["message-circle","Interface"],["copy","Interface"],["download","Interface"],["upload","Interface"],["image","Interface"],["file","Interface"],["folder","Interface"],
    ["youtube","Media & Social"],["instagram","Media & Social"],["github","Media & Social"],["discord","Media & Social"],["twitter","Media & Social"],["video","Media & Social"],["mic","Media & Social"],["music","Media & Social"],["camera","Media & Social"],
    ["gamepad-2","Gaming"],["trophy","Gaming"],["joystick","Gaming"],["swords","Gaming"],["puzzle","Gaming"],["rocket","Gaming"],
    ["heart","General"],["star","General"],["flame","General"],["sun","General"],["moon","General"],["globe","General"],["map-pin","General"],["clock","General"],["calendar-days","General"],["zap","General"],["info","General"],["help-circle","General"]
  ];
  const STORAGE_KEY = "frostgpt_personal_icon_v1";
  const aliases = {
    "openai-logo-bold":"brain", youtube:"play", instagram:"camera",
    github:"code", discord:"message-circle", twitter:"at-sign",
    joystick:"gamepad-2", "help-circle":"circle-help"
  };
  const $ = id => document.getElementById(id);
  const overlay=$("iconLibrary"), grid=$("iconLibraryGrid"), search=$("iconLibrarySearch");
  const category=$("iconLibraryCategory"), count=$("iconLibraryCount"), empty=$("iconLibraryEmpty");
  const status=$("iconLibraryStatus"), resetButton=$("resetIconSelection");
  if(!overlay||!grid||!search||!category) return;

  const originalNodes = new Map();
  const originalImages = new Map();
  let selected = null;

  function lucideName(name) { return aliases[name] || name; }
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
    const svg=makeIcon(name);
    svg.setAttribute("xmlns","http://www.w3.org/2000/svg");
    svg.setAttribute("width","128");svg.setAttribute("height","128");
    svg.setAttribute("stroke","#ffffff");svg.setAttribute("stroke-width","1.8");
    svg.setAttribute("style","background:#202a3a");
    const serialized=new XMLSerializer().serializeToString(svg);
    return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(serialized);
  }
  function saveOriginal(node) {
    if(!originalNodes.has(node)) originalNodes.set(node,{html:node.innerHTML,ariaLabel:node.getAttribute("aria-label")});
  }
  function replaceContents(node,name) {
    saveOriginal(node);
    node.replaceChildren(makeIcon(name));
    node.classList.add("frost-personal-icon-applied");
    node.setAttribute("aria-label",name+" icon");
  }
  function applyToInterface(name) {
    document.querySelectorAll(".icon-button").forEach(node=>replaceContents(node,name));
    document.querySelectorAll(".composer-button svg").forEach(svg=>{
      const parent=svg.parentElement;
      if(parent) {
        saveOriginal(parent);
        const replacement=makeIcon(name);
        replacement.classList.add("frost-personal-icon-applied");
        svg.replaceWith(replacement);
      }
    });
    document.querySelectorAll(".developer-action-icon,.screen-plugin-icon,.plugins-nav-button span[aria-hidden='true'],.worldwide-page-link span[aria-hidden='true'],#accountArea span[aria-hidden='true']").forEach(node=>replaceContents(node,name));
    document.querySelectorAll("#openSettings,.header-support-link,.new-chat,.refresh-chats").forEach(node=>{
      const original=originalNodes.get(node);
      const label=(original?original.html:node.innerHTML).replace(/<[^>]*>/g,"").trim().replace(/^[^A-Za-z0-9]+/,"").trim();
      if(!original) originalNodes.set(node,{html:node.innerHTML,ariaLabel:node.getAttribute("aria-label")});
      node.replaceChildren(makeIcon(name),document.createTextNode(label));
    });
    document.querySelectorAll(".brand img,.personality-header-button img").forEach(img=>{
      if(!originalImages.has(img)) originalImages.set(img,img.getAttribute("src")||"/icon.svg");
      img.src=iconDataUrl(name);
    });
    const iconHref=iconDataUrl(name);
    document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach(link=>{
      if(!link.dataset.frostOriginalHref) link.dataset.frostOriginalHref=link.getAttribute("href")||"/icon.svg";
      link.href=iconHref;
    });
  }
  function restoreDefaults() {
    originalNodes.forEach((original,node)=>{
      if(node.isConnected) {
        node.innerHTML=original.html;
        if(original.ariaLabel===null) node.removeAttribute("aria-label");
        else node.setAttribute("aria-label",original.ariaLabel);
        node.classList.remove("frost-personal-icon-applied");
      }
      originalNodes.delete(node);
    });
    originalImages.forEach((src,img)=>{if(img.isConnected) img.src=src;});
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
    status.textContent="Applied "+name+" to your browser tab and supported interface icons.";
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
      preview.append(makeIcon(name));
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
})();