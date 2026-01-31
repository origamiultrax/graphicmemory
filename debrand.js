import { downloadCanvasPNG } from "./ui.js";

// Debrand tool: extract silhouette (simple threshold mask) + manual clean brush.
// This is a local customization prototype. Not an auto counterfeit tool.

export function createDebrandTool(canvas){
  const ctx = canvas.getContext("2d");

  const state = {
    mode: "fit",
    img: null,
    imgCanvas: document.createElement("canvas"),
    imgCtx: null,
    maskCanvas: document.createElement("canvas"),
    maskCtx: null,
    blankCanvas: document.createElement("canvas"),
    blankCtx: null,

    threshold: 220,
    radius: 18,
    brushSize: 28,
    brushMode: "clean",

    painting: false
  };

  state.imgCtx = state.imgCanvas.getContext("2d");
  state.maskCtx = state.maskCanvas.getContext("2d");
  state.blankCtx = state.blankCanvas.getContext("2d");

  function bindUI(opts){
    const fileInput = document.getElementById(opts.fileInputId);
    const drop = document.getElementById(opts.dropId);

    drop.addEventListener("click", ()=> fileInput.click());
    drop.addEventListener("dragover", (e)=>{ e.preventDefault(); });
    drop.addEventListener("drop", async (e)=>{
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if(file) await loadFile(file, opts.setStatus);
    });
    fileInput.addEventListener("change", async (e)=>{
      const file = e.target.files?.[0];
      if(file) await loadFile(file, opts.setStatus);
    });

    const threshold = document.getElementById(opts.thresholdId);
    const radius = document.getElementById(opts.radiusId);
    const brushSize = document.getElementById(opts.brushSizeId);
    const brushMode = document.getElementById(opts.brushModeId);

    threshold.addEventListener("input", ()=> state.threshold = Number(threshold.value));
    radius.addEventListener("input", ()=> state.radius = Number(radius.value));
    brushSize.addEventListener("input", ()=> state.brushSize = Number(brushSize.value));
    brushMode.addEventListener("change", ()=> state.brushMode = brushMode.value);

    document.getElementById(opts.btnExtractId).addEventListener("click", ()=>{
      if(!state.img) return;
      extractSilhouette();
      renderDebrandPreview(opts.setStatus);
    });

    document.getElementById(opts.btnClearId).addEventListener("click", ()=>{
      clear();
      opts.setStatus?.("LOCAL PROTOTYPE");
    });

    document.getElementById(opts.btnExportBlankId).addEventListener("click", ()=>{
      if(!state.img) return;
      // export blankCanvas as PNG
      const temp = document.createElement("canvas");
      temp.width = state.blankCanvas.width;
      temp.height = state.blankCanvas.height;
      temp.getContext("2d").drawImage(state.blankCanvas, 0, 0);
      downloadCanvasPNG(temp, "graphic-memory-blank.png");
    });

    document.getElementById(opts.btnExportMaskId).addEventListener("click", ()=>{
      if(!state.img) return;
      const temp = document.createElement("canvas");
      temp.width = state.maskCanvas.width;
      temp.height = state.maskCanvas.height;
      temp.getContext("2d").drawImage(state.maskCanvas, 0, 0);
      downloadCanvasPNG(temp, "graphic-memory-mask.png");
    });

    // Painting on the main canvas, only meaningful in DEBRAND tab:
    canvas.addEventListener("pointerdown", (e)=>{
      if(!state.img) return;
      state.painting = true;
      paintAt(e);
      canvas.setPointerCapture(e.pointerId);
      opts.setStatus?.("DEBRAND: PAINTING");
    });
    canvas.addEventListener("pointermove", (e)=>{
      if(!state.painting) return;
      paintAt(e);
    });
    canvas.addEventListener("pointerup", ()=>{
      state.painting = false;
      opts.setStatus?.("DEBRAND: READY");
    });

    // keep a reference to status setter
    state._setStatus = opts.setStatus;
  }

  async function loadFile(file, setStatus){
    setStatus?.("LOADING IMAGE…");
    const url = URL.createObjectURL(file);
    const img = await loadImage(url);
    state.img = img;

    // fit image into internal canvases
    const w = img.width;
    const h = img.height;

    state.imgCanvas.width = w;
    state.imgCanvas.height = h;
    state.maskCanvas.width = w;
    state.maskCanvas.height = h;
    state.blankCanvas.width = w;
    state.blankCanvas.height = h;

    state.imgCtx.clearRect(0,0,w,h);
    state.imgCtx.drawImage(img, 0, 0);

    // initialize blank as the original (we "clean" onto it)
    state.blankCtx.clearRect(0,0,w,h);
    state.blankCtx.drawImage(img, 0, 0);

    // clear mask
    state.maskCtx.clearRect(0,0,w,h);

    URL.revokeObjectURL(url);
    setStatus?.("DEBRAND: IMAGE LOADED");
    renderDebrandPreview(setStatus);
  }

  function extractSilhouette(){
    const w = state.imgCanvas.width;
    const h = state.imgCanvas.height;
    const imgData = state.imgCtx.getImageData(0,0,w,h);
    const mData = state.maskCtx.createImageData(w,h);

    // naive threshold: assume background is bright; garment darker
    for(let i=0; i<imgData.data.length; i+=4){
      const r = imgData.data[i];
      const g = imgData.data[i+1];
      const b = imgData.data[i+2];
      const lum = 0.2126*r + 0.7152*g + 0.0722*b;

      const inside = lum < state.threshold;
      mData.data[i] = 0;
      mData.data[i+1] = 0;
      mData.data[i+2] = 0;
      mData.data[i+3] = inside ? 255 : 0;
    }

    state.maskCtx.putImageData(mData, 0, 0);

    // Apply mask to blank canvas so background becomes transparent:
    const bData = state.blankCtx.getImageData(0,0,w,h);
    for(let i=0; i<bData.data.length; i+=4){
      const a = mData.data[i+3];
      if(a === 0){
        bData.data[i+3] = 0;
      }
    }
    state.blankCtx.putImageData(bData, 0, 0);
  }

  function paintAt(e){
    if(!state.img) return;
    const p = toCanvas(e, canvas);

    // map main canvas coords -> image coords (we draw centered & scaled)
    const imgRect = getPreviewRect();
    const ix = Math.floor((p.x - imgRect.x) * (state.imgCanvas.width / imgRect.w));
    const iy = Math.floor((p.y - imgRect.y) * (state.imgCanvas.height / imgRect.h));

    if(ix < 0 || iy < 0 || ix >= state.imgCanvas.width || iy >= state.imgCanvas.height) return;

    const size = state.brushSize;

    if(state.brushMode === "erase"){
      // erase to transparent on blank canvas
      state.blankCtx.save();
      state.blankCtx.globalCompositeOperation = "destination-out";
      state.blankCtx.beginPath();
      state.blankCtx.arc(ix, iy, size, 0, Math.PI*2);
      state.blankCtx.fill();
      state.blankCtx.restore();
    } else if(state.brushMode === "mask"){
      // paint mask (visualize regions)
      state.maskCtx.save();
      state.maskCtx.fillStyle = "rgba(0,0,0,255)";
      state.maskCtx.beginPath();
      state.maskCtx.arc(ix, iy, size, 0, Math.PI*2);
      state.maskCtx.fill();
      state.maskCtx.restore();
    } else {
      // CLEAN: sample nearby pixels and blur-fill (simple local blend)
      // We approximate “remove graphic” by copying a nearby ring region and blurring.
      const r = state.radius;

      const patch = state.imgCtx.getImageData(
        clamp(ix - r, 0, state.imgCanvas.width-1),
        clamp(iy - r, 0, state.imgCanvas.height-1),
        clamp(2*r, 1, state.imgCanvas.width),
        clamp(2*r, 1, state.imgCanvas.height)
      );

      // quick blur-like blend (cheap)
      boxBlurRGBA(patch.data, patch.width, patch.height, 2);

      // stamp blurred patch to blank canvas with circular mask
      state.blankCtx.save();
      state.blankCtx.beginPath();
      state.blankCtx.arc(ix, iy, size, 0, Math.PI*2);
      state.blankCtx.clip();
      state.blankCtx.putImageData(patch,
        clamp(ix - r, 0, state.imgCanvas.width-1),
        clamp(iy - r, 0, state.imgCanvas.height-1)
      );
      state.blankCtx.restore();
    }

    renderDebrandPreview(state._setStatus);
  }

  function renderDebrandPreview(setStatus){
    // Draw debrand preview into main canvas
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // If no image, show nothing
    if(!state.img){
      setStatus?.("LOCAL PROTOTYPE");
      return;
    }

    const rect = getPreviewRect();
    // background
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.restore();

    // draw blank (masked) result
    ctx.drawImage(state.blankCanvas, rect.x, rect.y, rect.w, rect.h);

    // “exposed” outline
    ctx.save();
    ctx.strokeStyle = "rgba(20,20,20,.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();

    // label
    ctx.save();
    ctx.fillStyle = "rgba(107,91,75,.9)";
    ctx.font = "12px LEDLIGHT, ui-monospace, monospace";
    ctx.fillText("DEBRAND LAYER", 24, 42);
    ctx.restore();

    setStatus?.("DEBRAND: READY");
  }

  function getPreviewRect(){
    // Fit internal image into main canvas, centered
    const w = state.imgCanvas.width;
    const h = state.imgCanvas.height;

    const maxW = canvas.width * 0.85;
    const maxH = canvas.height * 0.82;

    const s = Math.min(maxW / w, maxH / h);
    const dw = w * s;
    const dh = h * s;

    return {
      x: (canvas.width - dw)/2,
      y: (canvas.height - dh)/2,
      w: dw,
      h: dh
    };
  }

  function clear(){
    state.img = null;
    ctx.clearRect(0,0,canvas.width,canvas.height);
  }

  return { bindUI };
}

function toCanvas(e, canvas){
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  return {x,y};
}

function loadImage(src){
  return new Promise((res, rej)=>{
    const img = new Image();
    img.onload = ()=>res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function clamp(x,a,b){ return Math.max(a, Math.min(b, x)); }

// Very small blur helper
function boxBlurRGBA(data, w, h, passes=1){
  for(let p=0; p<passes; p++){
    const copy = new Uint8ClampedArray(data);
    for(let y=1; y<h-1; y++){
      for(let x=1; x<w-1; x++){
        const i = (y*w + x)*4;
        let r=0,g=0,b=0,a=0, n=0;
        for(let yy=-1; yy<=1; yy++){
          for(let xx=-1; xx<=1; xx++){
            const j = ((y+yy)*w + (x+xx))*4;
            r += copy[j]; g += copy[j+1]; b += copy[j+2]; a += copy[j+3];
            n++;
          }
        }
        data[i]   = r/n;
        data[i+1] = g/n;
        data[i+2] = b/n;
        data[i+3] = a/n;
      }
    }
  }
}
