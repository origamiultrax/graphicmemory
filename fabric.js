export function getFabricAdvice(body, overlay, fit){
  const gm = overlay.getApproxGarmentMeasures(body);

  const easeChest = gm.chestGarment - body.m.chest;
  const easeWaist = gm.waistGarment - body.m.waist;
  const easeHip   = gm.hipGarment - body.m.hips;

  const issues = [];
  if(fit.garmentType !== "pants" && fit.garmentType !== "skirt"){
    if(easeChest < 6) issues.push("low chest ease");
  }
  if(easeWaist < 3) issues.push("low waist ease");
  if(easeHip < 4 && (fit.garmentType==="pants" || fit.garmentType==="skirt")) issues.push("low hip ease");

  const spec = recommendSpec(fit.garmentType, fit.baggy, fit.cropped, issues);
  const lines = [];
  lines.push(`BEHAVIOR SPEC`);
  lines.push(`- Drape: ${spec.drape}`);
  lines.push(`- Structure: ${spec.structure}`);
  lines.push(`- Stretch: ${spec.stretch}`);
  lines.push(`- Weight: ${spec.weight}`);
  lines.push("");

  lines.push("GOOD OPTIONS");
  spec.good.forEach(x=> lines.push(`- ${x}`));
  lines.push("");
  lines.push("AVOID (for this fit)");
  spec.avoid.forEach(x=> lines.push(`- ${x}`));

  if(issues.length){
    lines.push("");
    lines.push(`WHY: ${issues.join(", ")} → fabric choice will strongly affect comfort + silhouette.`);
  }

  return lines.join("\n");
}

function recommendSpec(type, baggy, cropped, issues){
  const moreBaggy = baggy > 25;
  const tighter = baggy < -5;
  const needsGive = issues.some(x=>x.includes("low"));

  if(type === "tee"){
    return {
      drape: moreBaggy ? "medium–high" : "medium",
      structure: tighter ? "light–medium" : "light",
      stretch: needsGive ? "2–6% (knit w/ recovery)" : "0–4% (knit)",
      weight: "160–240 gsm",
      good: [
        "cotton jersey + elastane",
        "modal / tencel knit",
        "lightweight ponte (for cleaner structure)"
      ],
      avoid: [
        "stiff woven poplin (no stretch)",
        "very drapey rayon jersey if you want structure",
        "heavy fleece if you want clean drape"
      ]
    };
  }

  if(type === "hoodie"){
    return {
      drape: moreBaggy ? "low–medium" : "low",
      structure: "medium",
      stretch: "0–4% (stable knit)",
      weight: "280–450 gsm",
      good: [
        "french terry",
        "brushed fleece (for bulk)",
        "heavy loopback jersey"
      ],
      avoid: [
        "thin jersey (collapses hood/body)",
        "high-drape knits (lose silhouette)",
        "stiff denim/canvas (wrong behavior)"
      ]
    };
  }

  if(type === "jacket"){
    return {
      drape: "low",
      structure: "medium–high",
      stretch: tighter ? "2–4% (optional)" : "0–2% (optional)",
      weight: "220–420 gsm",
      good: [
        "cotton twill",
        "light canvas",
        "nylon shell + lining (technical)"
      ],
      avoid: [
        "high-drape rayon/viscose (collapses shape)",
        "very stretchy knit (warps structure)",
        "ultra-light fabric (won’t hold lines)"
      ]
    };
  }

  if(type === "pants"){
    return {
      drape: moreBaggy ? "medium" : "low–medium",
      structure: "medium",
      stretch: needsGive ? "1–3% elastane" : "0–2%",
      weight: "240–420 gsm",
      good: [
        "denim with 1–2% elastane (comfort)",
        "cotton twill",
        "workwear canvas (for structure)"
      ],
      avoid: [
        "no-stretch stiff denim if ease is low",
        "very drapey suiting (loses leg line)",
        "thin poplin (shows stress lines)"
      ]
    };
  }

  // skirt default
  return {
    drape: moreBaggy ? "medium–high" : "medium",
    structure: "light–medium",
    stretch: needsGive ? "optional (depending on closure)" : "optional",
    weight: "140–320 gsm",
    good: [
      "tencel twill",
      "midweight cotton",
      "light suiting (for clean fall)"
    ],
    avoid: [
      "very stiff canvas (unless intentional)",
      "ultra thin rayon (cling)",
      "high-stretch knits (unless bodycon)"
    ]
  };
}
