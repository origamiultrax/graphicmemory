export function bindTabs({tabSelector, panePrefix, onTab}){
  const tabs = Array.from(document.querySelectorAll(tabSelector));
  const panes = new Map();
  document.querySelectorAll(".tabpane").forEach(p=>{
    panes.set(p.id.replace(panePrefix,""), p);
  });

  tabs.forEach(t=>{
    t.addEventListener("click", ()=>{
      tabs.forEach(x=>x.classList.remove("tab--active"));
      t.classList.add("tab--active");
      const name = t.dataset.tab;

      document.querySelectorAll(".tabpane").forEach(p=>p.classList.remove("tabpane--active"));
      const pane = document.getElementById(`${panePrefix}${name}`);
      if(pane) pane.classList.add("tabpane--active");
      if(onTab) onTab(name);
    });
  });
}

export function downloadText(text, filename){
  const blob = new Blob([text], {type:"text/plain"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCanvasPNG(canvas, filename){
  const a = document.createElement("a");
  a.download = filename;
  a.href = canvas.toDataURL("image/png");
  a.click();
}

export function setPill(id, text){
  const el = document.getElementById(id);
  if(el) el.textContent = text;
}
