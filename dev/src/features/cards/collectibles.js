/** Collectible listings reuse public.cards without a schema change.
 * format stays a free text label ("Collectible"). Structured metadata lives
 * inside the existing grading jsonb array as one public object:
 *   [{ collectible: { subtype, dimensions, specs: [{ label, value }] } }]
 * Grade rows keep using company/grade. grading_private stays cert-only.
 */

export const COLLECTIBLE_FORMAT = "Collectible";
export const COLLECTIBLE_QUICK_FILTER = "collectible";
export const COLLECTIBLE_SUBTYPES = [
  "Vending Display Mount",
  "Playmat",
  "Binder",
  "Display Box",
  "Promo",
  "Acrylic Display",
  "Other"
];

function cleanText(value, max=120){
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function isCollectibleFormat(value){
  return String(value ?? "").trim().toLowerCase() === "collectible";
}

export function collectibleMetaFromGrading(grading){
  const rows = Array.isArray(grading) ? grading : [];
  for(const row of rows){
    if(row && typeof row === "object" && row.collectible && typeof row.collectible === "object"){
      return normalizeCollectibleMeta(row.collectible);
    }
  }
  return normalizeCollectibleMeta(null);
}

export function gradeEntriesFromGrading(grading){
  return (Array.isArray(grading) ? grading : []).filter(entry =>
    entry && typeof entry === "object" && String(entry.company || "").trim()
  );
}

export function normalizeCollectibleSpecs(specs){
  const rows = Array.isArray(specs) ? specs : [];
  const normalized = [];
  for(const row of rows){
    if(!row || typeof row !== "object") continue;
    const label = cleanText(row.label ?? row.key ?? "", 80);
    const value = cleanText(row.value ?? "", 160);
    if(!label && !value) continue;
    normalized.push({ label, value });
    if(normalized.length >= 20) break;
  }
  return normalized;
}

export function normalizeCollectibleMeta(value){
  const source = value && typeof value === "object" ? value : {};
  return {
    subtype: cleanText(source.subtype, 80),
    dimensions: cleanText(source.dimensions ?? source.size, 80),
    specs: normalizeCollectibleSpecs(source.specs ?? source.customSpecs)
  };
}

export function collectibleMetaIsEmpty(meta){
  const normalized = normalizeCollectibleMeta(meta);
  return !normalized.subtype && !normalized.dimensions && !normalized.specs.length;
}

export function gradingWithCollectible(meta){
  const collectible = normalizeCollectibleMeta(meta);
  if(collectibleMetaIsEmpty(collectible)) return [];
  return [{ collectible }];
}

export function isCollectibleCard(card){
  if(!card) return false;
  if(String(card.format || "").trim()) return isCollectibleFormat(card.format);
  if(card.collectible && !collectibleMetaIsEmpty(card.collectible)) return true;
  return !collectibleMetaIsEmpty(collectibleMetaFromGrading(card.grading));
}

export function cardCollectibleMeta(card){
  if(card?.collectible) return normalizeCollectibleMeta(card.collectible);
  return collectibleMetaFromGrading(card?.grading);
}

export function serializeCollectibleCard(card){
  const collectible = isCollectibleCard(card);
  const meta = cardCollectibleMeta(card);
  if(collectible){
    return {
      format: COLLECTIBLE_FORMAT,
      grading: gradingWithCollectible(meta),
      grading_private: [],
      collectible: meta
    };
  }
  const grades = gradeEntriesFromGrading(card?.grading);
  return {
    format: String(card?.format || "").trim(),
    grading: grades.map(g => ({
      company: g.company || "",
      grade: g.grade || "",
      pop_count: g.pop_count == null ? null : Number(g.pop_count),
      pop_higher: g.pop_higher == null ? null : Number(g.pop_higher),
      pop_updated_at: g.pop_updated_at || null
    })),
    grading_private: grades.map(g => ({
      company: g.company || "",
      grade: g.grade || "",
      cert: g.cert || ""
    })),
    collectible: normalizeCollectibleMeta(null)
  };
}

export function deserializeCollectibleRow(row){
  const grading = Array.isArray(row?.grading) ? row.grading : [];
  const collectible = collectibleMetaFromGrading(grading);
  const format = String(row?.format || "").trim();
  return {
    format: isCollectibleFormat(format) ? COLLECTIBLE_FORMAT : format,
    grading: gradeEntriesFromGrading(grading),
    collectible
  };
}

export function collectibleTileBadge(card, conditionShortLabel){
  const condition = String(conditionShortLabel || "").trim();
  if(condition && condition !== "—" && !["NA","N/A"].includes(condition.toUpperCase())){
    return { primary: condition, secondary: "COLLECTIBLE" };
  }
  return { primary: "COLLECTIBLE", secondary: "" };
}

export function collectibleTileSubtitle(card){
  const code = cleanText(card?.card_code, 40);
  const series = cleanText(card?.series || card?.set, 80);
  const year = cleanText(card?.year, 20);
  if(code) return [code, year].filter(Boolean).join(" · ");
  return [series, year].filter(Boolean).join(" · ");
}

export function collectibleSearchValues(card){
  const meta = cardCollectibleMeta(card);
  return [
    "Collectible",
    meta.subtype,
    meta.dimensions,
    ...meta.specs.flatMap(spec => [spec.label, spec.value])
  ].filter(value => String(value || "").trim());
}

export function collectibleDetailRows(card){
  const meta = cardCollectibleMeta(card);
  const rows = [];
  if(meta.subtype) rows.push(["Subtype", meta.subtype]);
  if(meta.dimensions) rows.push(["Dimensions / Size", meta.dimensions]);
  meta.specs.forEach(spec => {
    if(spec.label || spec.value) rows.push([spec.label || "Spec", spec.value]);
  });
  return rows;
}

export function register(appContext){
  Object.assign(appContext, {
    COLLECTIBLE_FORMAT,
    COLLECTIBLE_QUICK_FILTER,
    COLLECTIBLE_SUBTYPES,
    isCollectibleFormat,
    isCollectibleCard,
    collectibleMetaFromGrading,
    gradeEntriesFromGrading,
    normalizeCollectibleMeta,
    normalizeCollectibleSpecs,
    collectibleMetaIsEmpty,
    gradingWithCollectible,
    cardCollectibleMeta,
    serializeCollectibleCard,
    deserializeCollectibleRow,
    collectibleTileBadge,
    collectibleTileSubtitle,
    collectibleSearchValues,
    collectibleDetailRows
  });
}
