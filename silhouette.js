// Simple parametric 2D mannequin. Not medical-grade. Designed for fit visualization + landmarks.

export function createSilhouetteModel(measurements){
  const m = normalize(measurements);

  // coordinate system
  const padTop = 90;
  const padBot = 110;

  // scale for height -> canvas pixels
  const pxPerCm = 4.2; // tuned for 900x1100
  const H = m.height * pxPerCm;

  const topY = padTop;
  const bottomY = topY + H;

  // widths (very approximate)
  const shoulderW = m.shoulder * pxPerCm;
  const chestW = (m.chest / Math.PI) * pxPerCm * 1.05;
  const waistW = (m.waist / Math.PI) * pxPerCm * 1.02;
  const hipW = (m.hips / Math.PI) * pxPerCm * 1.06;

  // landmark heights (ratios)
  const neckY = topY + H*0.05;
  const shoulderY = topY + H*0.10;
  const chestY = topY + H*0.20;
  const waistY = topY + H*0.36;
  const highHipY = topY + H*0.44;
  const hipY = topY + H*0.50;
  const crotchY = topY + H*0.56;
  const kneeY = topY + H*0.78;
  const ankleY = bottomY - padBot*0.25;

  return {
    m,
    pxPerCm,
    bounds: { topY, bottomY },
    landmarks: {
      neckY, shoulderY, chestY, waistY, highHipY, hipY, crotchY, kneeY, ankleY
    },
    widths: { shoulderW, chestW, waistW, hipW }
  };
}

function normalize(m){
  const safe = (x, d)=> Number.isFinite(x) && x>0 ? x : d;
  return {
    height: safe(m.height, 175),
    weight: safe(m.weight, 70),
    chest: safe(m.chest, 96),
    waist: safe(m.waist, 78),
    hips: safe(m.hips, 98),
    inseam: safe(m.inseam, 80),
    shoulder: safe(m.shoulder, 44),
    arm: safe(m.arm, 61),
  };
}

export function drawSilhouette(ctx, canvas, body){
  const cx = canvas.width/2;
  const {topY, bottomY} = body.bounds;
  const L = body.landmarks;
  const W = body.widths;

  // backdrop micro-grid (subtle “exposed system” vibe)
  drawGrid(ctx, canvas);

  // centerline
  ctx.save();
  ctx.strokeStyle = "rgba(30,30,30,.10)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, topY-30);
  ctx.lineTo(cx, bottomY+20);
  ctx.stroke();
  ctx.restore();

  // silhouette path (front view)
  const shoulderHalf = W.shoulderW/2;
  const chestHalf = W.chestW/2;
  const waistHalf = W.waistW/2;
  const hipHalf = W.hipW/2;

  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.strokeStyle = "rgba(30,30,30,.20)";
  ctx.lineWidth = 2;

  ctx.beginPath();
  // neck
  ctx.moveTo(cx - shoulderHalf*0.15, L.neckY);
  // left shoulder
  ctx.quadraticCurveTo(cx - shoulderHalf*0.35, L.neckY, cx - shoulderHalf, L.shoulderY);
  // left torso
  ctx.bezierCurveTo(cx - chestHalf*1.05, L.chestY, cx - waistHalf*1.05, L.waistY, cx - hipHalf, L.hipY);
  // left leg outer
  ctx.bezierCurveTo(cx - hipHalf*0.85, L.crotchY, cx - hipHalf*0.65, L.kneeY, cx - hipHalf*0.42, L.ankleY);
  // foot
  ctx.quadraticCurveTo(cx - hipHalf*0.20, bottomY, cx, bottomY);
  // right foot
  ctx.quadraticCurveTo(cx + hipHalf*0.20, bottomY, cx + hipHalf*0.42, L.ankleY);
  // right leg outer
  ctx.bezierCurveTo(cx + hipHalf*0.65, L.kneeY, cx + hipHalf*0.85, L.crotchY, cx + hipHalf, L.hipY);
  // right torso
  ctx.bezierCurveTo(cx + waistHalf*1.05, L.waistY, cx + chestHalf*1.05, L.chestY, cx + shoulderHalf, L.shoulderY);
  // right shoulder to neck
  ctx.quadraticCurveTo(cx + shoulderHalf*0.35, L.neckY, cx + shoulderHalf*0.15, L.neckY);
  ctx.closePath();

  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // landmarks
  drawLandmark(ctx, canvas, L.neckY, "NECK");
  drawLandmark(ctx, canvas, L.shoulderY, "SHOULDER");
  drawLandmark(ctx, canvas, L.chestY, "CHEST");
  drawLandmark(ctx, canvas, L.waistY, "WAIST");
  drawLandmark(ctx, canvas, L.hipY, "HIP");
  drawLandmark(ctx, canvas, L.kneeY, "KNEE");
}

function drawGrid(ctx, canvas){
  ctx.save();
  ctx.strokeStyle = "rgba(30,30,30,.05)";
  ctx.lineWidth = 1;

  const step = 40;
  for(let x=0; x<canvas.width; x+=step){
    ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,canvas.height); ctx.stroke();
  }
  for(let y=0; y<canvas.height; y+=step){
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(canvas.width,y); ctx.stroke();
  }
  ctx.restore();
}

function drawLandmark(ctx, canvas, y, label){
  ctx.save();
  ctx.strokeStyle = "rgba(30,30,30,.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, y);
  ctx.lineTo(canvas.width-90, y);
  ctx.stroke();

  ctx.fillStyle = "rgba(107,91,75,.85)";
  ctx.font = "12px LEDLIGHT, ui-monospace, monospace";
  ctx.fillText(label, 98, y - 8);
  ctx.restore();
}
