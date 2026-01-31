export function getTailorNotes(body, overlay, fit){
  // Rule-based MVP tailoring notes using “ease targets”
  const gm = overlay.getApproxGarmentMeasures(body);

  const targets = easeTargets(fit.garmentType, fit.baggy);
  const easeChest = gm.chestGarment - body.m.chest;
  const easeWaist = gm.waistGarment - body.m.waist;
  const easeHip   = gm.hipGarment - body.m.hips;

  const lines = [];
  lines.push(`TYPE: ${fit.garmentType.toUpperCase()}`);
  lines.push(`EASE (cm): chest +${fmt(easeChest)}, waist +${fmt(easeWaist)}, hip +${fmt(easeHip)}`);
  lines.push(`TARGET RANGE (cm): chest ${targets.chestMin}–${targets.chestMax}, waist ${targets.waistMin}–${targets.waistMax}, hip ${targets.hipMin}–${targets.hipMax}`);
  lines.push("");

  // Diagnose
  lines.push(...diagnose("CHEST", easeChest, targets.chestMin, targets.chestMax, "side seams or underarm"));
  lines.push(...diagnose("WAIST", easeWaist, targets.waistMin, targets.waistMax, "side seams / darts"));
  lines.push(...diagnose("HIP", easeHip, targets.hipMin, targets.hipMax, "side seams / hip curve"));

  lines.push("");

  // Length suggestion
  if(Math.abs(gm.lengthDeltaCm) >= 1){
    if(gm.lengthDeltaCm < 0){
      lines.push(`LENGTH: cropped by ~${fmt(Math.abs(gm.lengthDeltaCm))} cm → lengthen at lengthen/shorten line.`);
    } else {
      lines.push(`LENGTH: extended by ~${fmt(gm.lengthDeltaCm)} cm → shorten at lengthen/shorten line if desired.`);
    }
  } else {
    lines.push("LENGTH: within neutral range.");
  }

  lines.push("");
  lines.push("NOTE: This is an MVP ruleset — best for guidance, not precision drafting.");

  return lines.join("\n");
}

function easeTargets(type, baggy){
  // Base targets in cm (very rough)
  const add = baggy > 20 ? 4 : baggy < -10 ? -2 : 0;
  if(type === "tee") return { chestMin: 6+add, chestMax: 12+add, waistMin: 4+add, waistMax: 10+add, hipMin: 4+add, hipMax: 10+add };
  if(type === "hoodie") return { chestMin: 10+add, chestMax: 18+add, waistMin: 8+add, waistMax: 16+add, hipMin: 8+add, hipMax: 16+add };
  if(type === "jacket") return { chestMin: 12+add, chestMax: 22+add, waistMin: 10+add, waistMax: 20+add, hipMin: 10+add, hipMax: 20+add };
  if(type === "pants") return { chestMin: 0, chestMax: 0, waistMin: 2+add, waistMax: 8+add, hipMin: 4+add, hipMax: 10+add };
  if(type === "skirt") return { chestMin: 0, chestMax: 0, waistMin: 2+add, waistMax: 6+add, hipMin: 4+add, hipMax: 10+add };
  return { chestMin: 6, chestMax: 14, waistMin: 4, waistMax: 12, hipMin: 4, hipMax: 12 };
}

function diagnose(label, ease, min, max, where){
  const out = [];
  if(min === 0 && max === 0) return out;
  if(ease < min){
    const add = min - ease;
    out.push(`${label}: restrictive → add ~${fmt(add)} cm total ease at ${where}.`);
  } else if(ease > max){
    const remove = ease - max;
    out.push(`${label}: excess volume → remove ~${fmt(remove)} cm total at ${where} (or accept oversized).`);
  } else {
    out.push(`${label}: within target ease.`);
  }
  return out;
}

function fmt(n){ return (Math.round(n*10)/10).toFixed(1); }
