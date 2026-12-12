// Roof surfaces shared by the roof pack: pitch as builders say it (rise in inches over a 12 in run), the covering materials
// and the thickness of a roof skin.
export const ROOF_THICKNESS = 0.05;
export const ROOF_MATERIAL_PARAM = Object.freeze({ default: "shingle", options: ["shingle", "terracotta", "steel", "copper"] });
/** rise over a 12 in run: 6 is a 6:12 roof (26.6 degrees) */
export const PITCH_PARAM = (def) => ({ default: def, min: 2, max: 14, unit: "in12" });
/** the angle of a roof pitched `rise` over 12, in radians */
export const pitchAngle = (rise) => Math.atan(rise / 12);
/** how far straight down a skin of ROOF_THICKNESS drops under its top surface on a slope */
export const skinDrop = (rise, thickness = ROOF_THICKNESS) => thickness / Math.cos(pitchAngle(rise));
