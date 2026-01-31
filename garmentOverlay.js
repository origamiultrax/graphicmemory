export function createGarmentOverlay(canvas){
  const state = {
    img: null,
    x: canvas.width/2,
    y: canvas.height*0.32,
    scale: 1,
    rotate: 0,
    fit: { baggy: 0, cropped: 0, garmentType: "tee" },
    dragging: false,
    dragOffX: 0,
    dragOffY: 0,
  };

  // pointer drag
  canvas.addEventListener("pointerdown", (e)=>{
    if(!state.img) return;
    const p = toCanvas(e, canvas);
    // crude hit test: assume bounding box
    const w = state.img.width * state.scale;
    const h = state.img.height * state.scale;
    if(p.x > state.x - w/2 && p.x < state.x + w/2 && p.y > state.y - h/2 && p.y < state.y + h/2){
      state.dragging = true;
      state.dragOffX = p.x - state.x;
      state.dragOffY = p.y - state.y;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener("pointermove", (e)=>{
    if(!state.dragging) return;
    const p = toCanvas(e, canvas);
    state.x = p.x - state.dragOffX;
    state.y = p.y - state.dragOffY;
  });
  canvas.addEventListener("pointerup", ()=>{
    state.dragging = false;
  });

  // wheel: scale / rotate
  canvas.addEventListener("wheel", (e)=>{
    if(!state.img) return;
    e.preventDefault();
    const delta = Math.sign(e.deltaY);
    if(e.shiftKey){
      state.rotate += delta * 2;
    } else {
      state.scale *= (delta > 0 ? 0.97 : 1.03);
      state.scale = clamp(state.scale, 0.2, 4);
    }
  }, {passive:false});

  async function loadImageFile(file){
    const url = URL.createObjectURL(file);
    const img = await loadImage(url);
    state.img = img;
    // reset placement
    state.x = canvas.width/2;
    state.y = canvas.height*0.32;
    state.scale = 1;
    state.rotate = 0;
    URL.revokeObjectURL(url);
  }

  function clearGarment(){ state.img = null; }

  function setFitModifiers(fit){
    state.fit = fit;
    state.scale = fit.scale;
    state.rotate = fit.rotate;
  }

  function snapToLandmarks(body){
    if(!state.img) return;
    // Snap garment top to shoulder line; center to canvas center
    state.x = canvas.width/2;
    const L = body.landmarks;
    // type-based base position
    const baseY =
      state.fit.garmentType === "pants" ? (L.hipY + L.crotchY)/2 :
      state.fit.garmentType === "skirt" ? (L.waistY + L.hipY)/2 :
      (L.shoulderY + L.chestY)/2;

    // cropped shifts upward, baggy increases width visually (via x-scale)
    state.y = baseY + (state.fit.cropped * 2.2);
  }

  function draw(ctx, body){
    if(!state.img) return;

    // baggy modifies width; cropped modifies Y offset
    const baggyFactor = 1 + (state.fit.baggy / 200);
    const croppedShift = state.fit.cropped * 2.2;

    ctx.save();
    ctx.translate(state.x, state.y + croppedShift);
    ctx.rotate((state.rotate * Math.PI)/180);

    // draw garment with non-uniform scale to simulate bagginess
    const w = state.img.width;
    const h = state.img.height;

    ctx.globalAlpha = 0.95;
    ctx.drawImage(
      state.img,
      - (w * state.scale * baggyFactor) / 2,
      - (h * state.scale) / 2,
      w * state.scale * baggyFactor,
      h * state.scale
    );

    // outline for “exposed” look
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(20,20,20,.20)";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      - (w * state.scale * baggyFactor) / 2,
      - (h * state.scale) / 2,
      w * state.scale * baggyFactor,
      h * state.scale
    );

    ctx.restore();

    // small label
    ctx.save();
    ctx.fillStyle = "rgba(107,91,75,.9)";
    ctx.font = "12px LEDLIGHT, ui-monospace, monospace";
    ctx.fillText("GARMENT LAYER", 24, 42);
    ctx.restore();
  }

  function getApproxGarmentMeasures(body){
    // Very rough “derived garment circumferences” based on baggy + body measures.
    // This is a rule-based placeholder for MVP.
    const fit = state.fit;
    const easeBase =
      fit.garmentType === "tee" ? 8 :
      fit.garmentType === "hoodie" ? 14 :
      fit.garmentType === "jacket" ? 18 :
      fit.garmentType === "pants" ? 6 :
      6;

    const easeDelta = fit.baggy * 0.2; // cm
    const ease = easeBase + easeDelta;

    return {
      chestGarment: body.m.chest + ease,
      waistGarment: body.m.waist + Math.max(4, ease*0.6),
      hipGarment: body.m.hips + Math.max(4, ease*0.7),
      lengthDeltaCm: fit.cropped * 0.25
    };
  }

  return {
    loadImageFile,
    clearGarment,
    setFitModifiers,
    snapToLandmarks,
    draw,
    getApproxGarmentMeasures
  };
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
