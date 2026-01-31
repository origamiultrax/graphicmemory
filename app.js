import { bindTabs, downloadText, downloadCanvasPNG, setPill } from "./modules/ui.js";
import { createSilhouetteModel, drawSilhouette } from "./modules/silhouette.js";
import { createGarmentOverlay } from "./modules/garmentOverlay.js";
import { getTailorNotes } from "./modules/tailor.js";
import { getFabricAdvice } from "./modules/fabric.js";
import { createDebrandTool } from "./modules/debrand.js";

const canvas = document.getElementById("mainCanvas");
const ctx = canvas.getContext("2d");

bindTabs({
  tabSelector: ".tab",
  panePrefix: "tab-",
  onTab: (name) => setPill("modePill", `MODE: ${name.toUpperCase()}`)
});

// --- State
let body = createSilhouetteModel(readMeasurements());
let overlay = createGarmentOverlay(canvas);
let debrand = createDebrandTool(canvas);

function readMeasurements(){
  const v = (id) => Number(document.getElementById(id).value || 0);
  return {
    height: v("mHeight"),
    weight: v("mWeight"),
    chest: v("mChest"),
    waist: v("mWaist"),
    hips: v("mHips"),
    inseam: v("mInseam"),
    shoulder: v("mShoulder"),
    arm: v("mArm"),
  };
}

function readFitControls(){
  const val = (id) => Number(document.getElementById(id).value || 0);
  return {
    garmentType: document.getElementById("garmentType").value,
    baggy: val("fitBaggy"),
    cropped: val("fitCropped"),
    scale: val("gScale") / 100,
    rotate: val("gRotate"),
  };
}

function renderFit(){
  const fit = readFitControls();
  // base scene
  ctx.clearRect(0,0,canvas.width,canvas.height);

  // silhouette
  drawSilhouette(ctx, canvas, body);

  // garment overlay
  overlay.setFitModifiers(fit);
  overlay.draw(ctx, body);

  // outputs
  const tailorText = getTailorNotes(body, overlay, fit);
  const fabricText = getFabricAdvice(body, overlay, fit);

  document.getElementById("tailorOut").textContent = tailorText;
  document.getElementById("fabricOut").textContent = fabricText;
}

// --- Buttons / events
document.getElementById("btnGenerate").addEventListener("click", () => {
  body = createSilhouetteModel(readMeasurements());
  renderFit();
});

document.getElementById("btnResetFit").addEventListener("click", () => {
  overlay.clearGarment();
  body = createSilhouetteModel(readMeasurements());
  renderFit();
});

document.getElementById("btnClearGarment").addEventListener("click", () => {
  overlay.clearGarment();
  renderFit();
});

document.getElementById("btnSnap").addEventListener("click", () => {
  overlay.snapToLandmarks(body);
  renderFit();
});

["fitBaggy","fitCropped","gScale","gRotate","garmentType"].forEach(id=>{
  document.getElementById(id).addEventListener("input", renderFit);
});

// --- Garment upload drop/click
const garmentDrop = document.getElementById("garmentDrop");
const garmentFile = document.getElementById("garmentFile");

garmentDrop.addEventListener("click", () => garmentFile.click());
garmentDrop.addEventListener("dragover", (e)=>{ e.preventDefault(); garmentDrop.classList.add("isOver"); });
garmentDrop.addEventListener("dragleave", ()=> garmentDrop.classList.remove("isOver"));
garmentDrop.addEventListener("drop", async (e)=>{
  e.preventDefault(); garmentDrop.classList.remove("isOver");
  const file = e.dataTransfer.files?.[0];
  if(file) await overlay.loadImageFile(file);
  renderFit();
});
garmentFile.addEventListener("change", async (e)=>{
  const file = e.target.files?.[0];
  if(file) await overlay.loadImageFile(file);
  renderFit();
});

// --- Export
document.getElementById("btnExportFit").addEventListener("click", ()=>{
  downloadCanvasPNG(canvas, "graphic-memory-fit.png");
});

document.getElementById("btnExportReport").addEventListener("click", ()=>{
  const fit = readFitControls();
  const report =
`GRAPHIC MEMORY — FIT REPORT

Measurements (cm):
- Height: ${body.m.height}
- Chest: ${body.m.chest}
- Waist: ${body.m.waist}
- Hips:  ${body.m.hips}
- Shoulder: ${body.m.shoulder}
- Inseam: ${body.m.inseam}

Garment Type: ${fit.garmentType}
Fit Modifiers:
- Baggy: ${fit.baggy}
- Cropped: ${fit.cropped}
- Scale: ${fit.scale.toFixed(2)}
- Rotate: ${fit.rotate}°

Tailoring Notes:
${document.getElementById("tailorOut").textContent}

Fabric Recommendation:
${document.getElementById("fabricOut").textContent}
`;
  downloadText(report, "graphic-memory-report.txt");
});

// --- Debrand tool wiring
debrand.bindUI({
  fileInputId: "debrandFile",
  dropId: "debrandDrop",
  thresholdId: "maskThreshold",
  radiusId: "cleanRadius",
  brushSizeId: "brushSize",
  brushModeId: "brushMode",
  btnExtractId: "btnExtractSilhouette",
  btnClearId: "btnClearDebrand",
  btnExportBlankId: "btnExportDebrand",
  btnExportMaskId: "btnExportMask",
  setStatus: (s)=> setPill("statusPill", s)
});

// Render initial
renderFit();
