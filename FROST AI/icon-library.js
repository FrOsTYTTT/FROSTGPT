(() => {
  "use strict";
  const icons = [
    ["sparkles","AI & Technology","✦"],["bot","AI & Technology","◉"],["brain","AI & Technology","◈"],["cpu","AI & Technology","▦"],["code","AI & Technology","⌘"],["terminal","AI & Technology",">_"],["cloud","AI & Technology","☁"],["database","AI & Technology","▤"],["shield-check","AI & Technology","⬡"],["openai-logo-bold","AI & Technology","◎"],
    ["house","Interface","⌂"],["settings","Interface","⚙"],["user","Interface","♙"],["users","Interface","♧"],["search","Interface","⌕"],["menu","Interface","☰"],["plus","Interface","+"],["check","Interface","✓"],["x","Interface","×"],["chevron-right","Interface","›"],["arrow-left","Interface","←"],["bell","Interface","♧"],["calendar","Interface","▦"],["message-circle","Interface","◌"],["copy","Interface","▣"],["download","Interface","↓"],["upload","Interface","↑"],["image","Interface","▧"],["file","Interface","▤"],["folder","Interface","▰"],
    ["youtube","Media & Social","▶"],["instagram","Media & Social","◎"],["github","Media & Social","⌘"],["discord","Media & Social","◉"],["twitter","Media & Social","𝕏"],["video","Media & Social","▻"],["mic","Media & Social","♩"],["music","Media & Social","♫"],["camera","Media & Social","▣"],
    ["gamepad-2","Gaming","⌗"],["trophy","Gaming","♜"],["joystick","Gaming","✣"],["swords","Gaming","⚔"],["puzzle","Gaming","▧"],["rocket","Gaming","↗"],
    ["heart","General","♥"],["star","General","★"],["flame","General","♨"],["sun","General","☼"],["moon","General","☾"],["globe","General","◎"],["map-pin","General","⌖"],["clock","General","◷"],["calendar-days","General","▦"],["zap","General","ϟ"],["info","General","ⓘ"],["help-circle","General","?"]
  ];
  const overlay=document.getElementById("iconLibrary");
  const grid=document.getElementById("iconLibraryGrid");
  const search=document.getElementById("iconLibrarySearch");
  const category=document.getElementById("iconLibraryCategory");
  const count=document.getElementById("iconLibraryCount");
  const empty=document.getElementById("iconLibraryEmpty");
  if(!overlay||!grid)return;
  const svgFor=(name)=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><text x="12" y="17" text-anchor="middle" font-size="16" fill="currentColor">'+(icons.find(i=>i[0]===name)?.[2]||"•")+'</text></svg>';
  function render(){
    const q=search.value.trim().toLowerCase(),cat=category.value;
    const found=icons.filter(([name,group])=>(cat==="all"||group===cat)&&(name+" "+group).toLowerCase().includes(q));
    grid.replaceChildren();
    found.forEach(([name,group,glyph])=>{
      const card=document.createElement("button");card.type="button";card.className="icon-library-item";card.title="Copy "+name;
      const preview=document.createElement("span");preview.className="icon-library-preview";preview.textContent=glyph;
      const label=document.createElement("strong");label.textContent=name;
      const sub=document.createElement("small");sub.textContent=group;
      card.append(preview,label,sub);
      card.addEventListener("click",async()=>{
        try{await navigator.clipboard.writeText(name);card.classList.add("copied");sub.textContent="Copied icon name!";setTimeout(()=>{card.classList.remove("copied");sub.textContent=group;},1300);}
        catch{ sub.textContent="Clipboard unavailable"; }
      });
      grid.append(card);
    });
    count.textContent=found.length+" of "+icons.length+" icons";
    empty.hidden=found.length!==0;
  }
  function open(){overlay.hidden=false;render();search.focus();}
  function close(){overlay.hidden=true;document.getElementById("openIconLibrary")?.focus();}
  document.getElementById("openIconLibrary")?.addEventListener("click",open);
  document.getElementById("closeIconLibrary")?.addEventListener("click",close);
  overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!overlay.hidden)close();});
  search.addEventListener("input",render);category.addEventListener("change",render);
  // Shared registry for the chat renderer and future generated UI components.
  window.FROSTGPT_ICON_REGISTRY=Object.freeze(icons.map(([name,category])=>Object.freeze({name,category})));
  window.frostgptHasIcon=(name)=>icons.some(icon=>icon[0]===name);
  window.frostgptGetIconNames=()=>icons.map(icon=>icon[0]);
  render();
})();