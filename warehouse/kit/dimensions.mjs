// Real-world sizes shared by several packs, in metres (US residential standards; the metric trades round them the same way).
export const COUNTER_HEIGHT = 0.91; // top of a kitchen base cabinet and its countertop
export const UPPER_CABINET_BOTTOM = 1.37; // bottom of a wall cabinet: counter + 46 cm backsplash
export const SEAT_HEIGHT = 0.43; // top of a sofa or armchair seat cushion
export const BAR_STOOL_HEIGHT = { counter: 0.66, bar: 0.76 };
/** mattress [width, length] by name (US sizes) */
export const MATTRESS = Object.freeze({ twin: [0.97, 1.9], full: [1.37, 1.9], queen: [1.52, 2.03], king: [1.93, 2.03] });
export const COUNTER_THICKNESS = 0.04;
export const COUNTER_OVERHANG = 0.03; // a countertop stands this far in front of its cabinet's doors
export const BASE_CABINET_DEPTH = 0.6;
export const DESK_HEIGHT = 0.75;
export const PLYWOOD_PANEL = 0.019; // 3/4 in: the standard cabinet panel
export const BASE_BOX_HEIGHT = 0.876; // 34.5 in: a base cabinet box, which a 1.5 in (3.8 cm) top brings to the counter height
export const WALL_BOX_HEIGHT = 0.76; // 30 in
export const WALL_BOX_DEPTH = 0.305; // 12 in
export const TALL_BOX_HEIGHT = 2.13; // 84 in
export const VANITY_BOX_HEIGHT = 0.8; // 31.5 in under a 1.5 in top
export const VANITY_BOX_DEPTH = 0.53; // 21 in
export const TOE_KICK = 0.1; // 4 in
export const WORKBENCH_HEIGHT = 0.91; // 36 in: knuckle height for hand tools
export const BOARD = { thin: 0.019, thick: 0.038, wide: 0.089 }; // 1x and 2x stock, and the 4 in face of a "4" board
export const DOOR_HEIGHT = 2.03; // 80 in
export const DOOR_WIDTH = { narrow: 0.76, standard: 0.81, wide: 0.91 }; // 30, 32 and 36 in
export const WINDOW_SIZE = [0.91, 1.22]; // 36 x 48 in: the standard double-hung unit
export const STAIR = { rise: 0.18, run: 0.28, width: 0.9 }; // a comfortable flight: 18 cm riser, 28 cm tread, 90 cm wide
export const HANDRAIL_HEIGHT = 0.9; // above the tread nosings
export const GUARD_HEIGHT = 1.07; // 42 in: the guard on a deck, balcony or landing
export const BALUSTER_GAP = 0.1; // a 4 in sphere may not pass between balusters
/** actual (dressed) lumber sections [thickness, width] in metres, by nominal name: a 2x4 is really 1.5 x 3.5 in */
export const LUMBER = Object.freeze({ "2x4": [0.038, 0.089], "2x6": [0.038, 0.14], "2x8": [0.038, 0.184], "2x10": [0.038, 0.235], "2x12": [0.038, 0.286], "4x4": [0.089, 0.089], "4x6": [0.089, 0.14], "6x6": [0.14, 0.14] });
export const STUD_SPACING = 0.406; // 16 in on centre: the standard wall stud and floor joist pitch
export const STUD_LENGTH = 2.34; // a precut 92 5/8 in stud, which three plates (one under, two over) bring to just over 8 ft
export const PLATE = LUMBER["2x4"][0]; // thickness of one plate
export const WALL_PLATES = 3; // one bottom plate and a doubled top plate
export const SHEET = [1.22, 2.44]; // a 4 x 8 ft sheet of plywood, OSB or drywall
/** the proportions of a classical column as multiples of D, the shaft's width at its foot: sizes are widths, h are heights */
export const ORDER = Object.freeze({
  plinth: { size: 1.3, h: 0.2 }, torus: { size: 1.12, h: 0.15 }, neck: { size: 0.84, h: 0.08 },
  echinus: { size: 1.2, h: 0.2 }, abacus: { size: 1.3, h: 0.12 }, shaftTop: 0.84,
});
export const WIDEST_RATIO = 1.3; // the plinth and the abacus are the widest parts

// Garden, plant, fence and parking sizes the new landscape and urban packs share.
export const TREE_TRUNK_SIDES = 8; // plan outlines of trunks, tiers and canopy lumps are octagons: few faces, many placements
export const FENCE_POST_SPACING = 2.44; // 8 ft: the span between posts of a timber or wire fence
export const FENCE_HEIGHT = { low: 0.95, privacy: 1.83, tall: 2.44 }; // 3 ft, 6 ft and 8 ft
export const STALL = { width: 2.74, length: 5.49, compactWidth: 2.44, compactLength: 4.57, accessibleWidth: 3.35, aisle: 1.52, lineWidth: 0.1 }; // 9 x 18 ft, 8 x 15 ft; an accessible bay is 96 in wide with a 60 in aisle
export const PAINT_THICKNESS = 0.004; // road paint stands this far above the pavement
export const PAVEMENT_THICKNESS = 0.08;

// Vehicles (generic, unbranded). Length runs along Y with the front toward -Y; Z is up. All sizes in metres.
export const HUB_OUT = 0.01; // a wheel's hub stands this far outside the tyre, so the vehicle's width is measured at the hubs
export const CAR_CLEARANCE = 0.2; // the underside of a car body, above the road
export const CAR_BODY_INSET = 0.03; // a car body is this much narrower (each side) than its tyres' outer edge
export const VEHICLE_COLOURS = ["carSilver", "carRed", "carBlue", "carWhite", "carBlack", "carGreen", "carYellow", "carOrange"];
/** a car's plan numbers: L length, W width, H height, wb wheelbase, fo front overhang, r wheel radius, tw tyre width, hood and belt are the body's
 *  top at the nose and at the window sills, ws the windscreen [base y, top y], rw the rear window [top y, base y] (y from the front bumper),
 *  tail the rear top contour after the window base [[y, z]]; the roof is H. */
export const CARS = Object.freeze({
  sedan: { L: 4.75, W: 1.85, H: 1.45, wb: 2.8, fo: 0.95, r: 0.33, tw: 0.22, hood: 0.86, belt: 0.95, ws: [1.1, 1.85], rw: [3.15, 3.9], tail: [[3.9, 0.95], [4.55, 0.95], [4.75, 0.85]] },
  hatchback: { L: 4.05, W: 1.78, H: 1.5, wb: 2.6, fo: 0.8, r: 0.31, tw: 0.2, hood: 0.84, belt: 0.92, ws: [1.0, 1.7], rw: [3.3, 4.0], tail: [[4.0, 0.92], [4.05, 0.85]] },
  coupe: { L: 4.45, W: 1.82, H: 1.28, wb: 2.6, fo: 0.9, r: 0.33, tw: 0.24, hood: 0.78, belt: 0.88, ws: [1.15, 1.95], rw: [2.9, 3.7], tail: [[3.7, 0.88], [4.3, 0.88], [4.45, 0.8]] },
  wagon: { L: 4.9, W: 1.85, H: 1.5, wb: 2.85, fo: 0.95, r: 0.33, tw: 0.22, hood: 0.88, belt: 0.96, ws: [1.1, 1.8], rw: [4.3, 4.85], tail: [[4.85, 0.96], [4.9, 0.9]] },
  suv: { L: 4.7, W: 1.95, H: 1.75, wb: 2.85, fo: 0.9, r: 0.38, tw: 0.26, hood: 1.0, belt: 1.1, ws: [1.15, 1.85], rw: [4.3, 4.65], tail: [[4.65, 1.1], [4.7, 1.0]] },
  minivan: { L: 5.1, W: 1.95, H: 1.8, wb: 3.0, fo: 0.95, r: 0.34, tw: 0.22, hood: 0.88, belt: 1.0, ws: [1.0, 1.85], rw: [4.4, 5.0], tail: [[5.0, 1.0], [5.1, 0.9]] },
  cityCar: { L: 3.6, W: 1.6, H: 1.52, wb: 2.4, fo: 0.6, r: 0.28, tw: 0.18, hood: 0.8, belt: 0.88, ws: [0.75, 1.4], rw: [2.9, 3.5], tail: [[3.5, 0.88], [3.6, 0.8]] },
  roadster: { L: 4.2, W: 1.8, H: 1.2, wb: 2.45, fo: 0.9, r: 0.31, tw: 0.24, hood: 0.7, belt: 0.82, ws: [1.15, 1.6], rw: [2.4, 2.7], tail: [[2.7, 0.82], [4.05, 0.82], [4.2, 0.72]] },
});
export const BUMPER = { height: 0.14, depth: 0.04 };
export const LAMP_SIZE = { width: 0.32, depth: 0.03, height: 0.1 };
export const PILLAR = { width: 0.06, depth: 0.1 };
export const ROOF_THICKNESS = 0.05;
export const GREENHOUSE_INSET = 0.1; // the glass is this far in from the body's side

// Trucks: wheel size and the gap between the wheels of a dual set.
export const TRUCK_WHEEL = { r: 0.5, w: 0.3, dualGap: 0.04, track: 2.05 };

export const PICKUP = Object.freeze({
  L: 5.6, W: 2.0, H: 1.9, wb: 3.45, fo: 0.95, r: 0.4, tw: 0.28, hood: 1.05, belt: 1.15, ws: [1.3, 2.05], rw: [2.55, 2.85],
  cab: 2.9, bedFloor: 0.85, bedWall: 0.55, wall: 0.06,
  get tail() { return [[this.cab, this.belt], [this.cab, this.bedFloor], [this.L, this.bedFloor]]; },
});
export const CARGO_VAN = Object.freeze({
  L: 5.3, W: 2.0, H: 2.5, wb: 3.3, fo: 0.9, r: 0.34, tw: 0.22, hood: 0.95, belt: 1.15, ws: [1.1, 1.7], rw: [2.2, 2.2], cab: 2.2,
  get tail() { return [[this.L - 0.2, this.belt], [this.L, this.belt - 0.1]]; },
});

// Trucks: wheels are 1.0 m tall (R 0.5) and 30 cm wide; a rear set is dual (two tyres, as one wide tyre). Frame rails run at z 0.75 to 0.95.
export const TRUCK = Object.freeze({
  W: 2.5, wheelR: 0.5, wheelW: 0.3, dualGap: 0.04, frameBottom: 0.75, frameH: 0.2, frameHalf: 0.45, railW: 0.12,
  floor: 1.1, bumperH: 0.2, bumperDepth: 0.12, bumperZ: 0.5, frontAxle: 0.95,
});
/** a cab-over cab: y length, z0 its floor, roof height, width, rake (how far the windscreen leans back) and where it begins to slope */
export const CAB_OVER = Object.freeze({ len: 1.9, z0: 0.9, roof: 3.0, width: 2.4, rake: 0.3, wsBase: 1.75, windowLen: 1.0, windowZ: 1.9, windowH: 0.8 });
// US highway sizes: 102 in wide, a 53 ft or 48 ft trailer, the deck 1.25 m up, the box 2.9 m tall (4.1 m overall).
export const SEMI = Object.freeze({
  W: 2.6, cabW: 2.45, trailerLengths: { "53 ft": 16.15, "48 ft": 14.63 }, deck: 1.25, boxH: 2.85, kingpin: 0.9, tandem: [1.6, 2.8], reeferLen: 0.55, reeferH: 2.2,
  tractor: { L: 8.0, hood: 2.3, cabEnd: 3.7, sleeperEnd: 4.9, dayRoof: 3.3, sleeperRoof: 3.7, hoodTop: 2.1, hoodZ0: 1.05, drive: [6.0, 7.3], fifth: 6.3, front: 1.2 },
});
/** the gap between a cab-over cab's back and the body behind it */
export const CAB_GAP = 0.1;
export const RIGID = Object.freeze({
  boxTruck: { W: 2.5, boxW: 2.45, boxH: 2.4, defaultLength: 6.1, minLength: 4.9, maxLength: 8.0, rearOverhang: 0.1, rears: [1.4] },
  flatbed: { deckT: 0.15, deckZ: 1.0, deckW: 2.4, defaultLength: 5.5, minLength: 4.2, maxLength: 6.8, rackH: 1.6, rear: [1.3], stakeH: 0.9, stakeSpacing: 1.2, rearOverhang: 0.1 },
  dump: { L: 7.6, bodyW: 2.4, bodyH: 1.35, bodyZ: 1.15, headH: 1.85, rearOverhang: 0.1, rears: [[1.3], [1.3, 2.6]] },
  garbage: { L: 7.7, bodyW: 2.4, bodyZ: 1.15, rears: [1.3, 2.7], outline: [[0, 0], [0, 2.05], [3.95, 2.05], [4.85, 1.3], [5.55, 1.3], [5.55, 0]] },
  mixer: { L: 7.8, rears: [1.3, 2.7], drumR: 1.05, neckR: 0.65, neckLen: 0.7, drumLen: 4.7, drumZ: 2.2, tilt: 13 },
  tanker: { rear: [1.3, 2.6], r: 1.05, defaultLength: 6.2, minLength: 4.5, maxLength: 7.5, z: 1.25, domeR: 0.3, domeH: 0.25, tail: 0.3 },
});
export const STEP_VAN = Object.freeze({ W: 2.2, H: 2.8, bodyW: 2.1, r: 0.4, tw: 0.25, minLength: 5.2, maxLength: 7.6, defaultLength: 6.5, bottom: 0.55, front: 0.9, rear: 1.3, rake: 0.45 });

// Bicycles. A bike's length runs along Y (front at -Y), its wheels turn on X. Lengths in metres, angles in degrees.
export const TUBE = 0.034; // a frame tube's thickness
export const PEDAL = { x: 0.11, width: 0.1, depth: 0.09, thickness: 0.02, crank: 0.17, ring: 0.09 };
export const SADDLE = { width: 0.14, length: 0.26, thickness: 0.05, post: 0.12 };
export const BAR = { thickness: 0.03, stem: 0.06, drop: 0.14, rise: 0.1, sweep: 0.1, stemRise: { drop: 0.03, flat: 0.04, riser: 0.05, upright: 0.14 } };
export const BIKE_WHEEL = { rimRatio: 0.9, hubR: 0.03, hubWidth: 0.1 }; // rim radius against the tyre's, and the hub
/**
 * a diamond-frame bike: r wheel radius, tw tyre width, wb wheelbase, drop how far the bottom bracket hangs below the axles, cs the chainstay
 * length, seat the seat tube length, sa its lean back from vertical, ha the head tube's angle above the horizontal, fork axle-to-crown, head
 * the head tube length, post the seat post's rise, barW the bar width, bars its type, hf/sf where the top tube meets the head and seat tubes
 */
export const BIKES = Object.freeze({
  road: { r: 0.34, tw: 0.025, wb: 0.99, drop: 0.07, cs: 0.41, seat: 0.55, sa: 16, ha: 73, fork: 0.37, head: 0.13, post: 0.14, barW: 0.42, bars: "drop", hf: 0.9, sf: 0.95 },
  mountain: { r: 0.36, tw: 0.06, wb: 1.1, drop: 0.05, cs: 0.44, seat: 0.46, sa: 14, ha: 68, fork: 0.48, head: 0.15, post: 0.15, barW: 0.7, bars: "flat", hf: 0.9, sf: 0.95 },
  city: { r: 0.34, tw: 0.04, wb: 1.05, drop: 0.06, cs: 0.46, seat: 0.55, sa: 20, ha: 70, fork: 0.4, head: 0.16, post: 0.14, barW: 0.6, bars: "upright", hf: 0.45, sf: 0.5, rack: true, basket: true },
  bmx: { r: 0.25, tw: 0.05, wb: 0.98, drop: 0.02, cs: 0.37, seat: 0.3, sa: 8, ha: 74, fork: 0.3, head: 0.14, post: 0.1, barW: 0.7, bars: "riser", hf: 0.8, sf: 0.95 },
  kids: { r: 0.2, tw: 0.04, wb: 0.78, drop: 0.03, cs: 0.3, seat: 0.28, sa: 14, ha: 70, fork: 0.26, head: 0.12, post: 0.1, barW: 0.36, bars: "riser", hf: 0.7, sf: 0.9 },
});
export const KIDS_WHEELS = Object.freeze({ "12 in": 0.15, "16 in": 0.2, "20 in": 0.25 });
export const TRAINING_WHEEL = { r: 0.08, w: 0.03, x: 0.12 };
export const RACK = { width: 0.16, length: 0.4, thickness: 0.015, gap: 0.04 };
export const BASKET = { width: 0.34, length: 0.28, height: 0.2, wall: 0.015, gap: 0.05 };
export const BIKE_COLOURS = ["carRed", "carBlue", "carGreen", "carBlack", "carOrange", "carYellow", "carWhite"];

// Boats (generic, unbranded). Length runs along Y with the bow toward -Y; Z is up; the keel (or the bottom of the hull) rests on z = 0.
export const BOAT_COLOURS = ["carWhite", "carBlue", "carRed", "carGreen", "carYellow", "carOrange", "carBlack"];
/** hull outline profiles: [t, w] pairs, t from the bow (0) to the stern (1) and w the half-beam there as a fraction (mirrored to the other side) */
export const HULL_PROFILES = Object.freeze({
  pointed: [[0, 0], [0.1, 0.4], [0.28, 0.8], [0.5, 1], [0.72, 0.8], [0.9, 0.4], [1, 0]], // a canoe or kayak: sharp at both ends
  skiff: [[0, 0], [0.12, 0.45], [0.3, 0.82], [0.5, 1], [0.8, 0.96], [1, 0.74]], // a pointed bow and a broad transom
  vee: [[0, 0], [0.18, 0.5], [0.4, 0.9], [0.6, 1], [1, 1]], // a motor boat: pointed bow, square stern
  blunt: [[0, 0.5], [0.3, 0.85], [0.5, 1], [1, 0.92]], // a pram dinghy: a blunt bow and a square stern
});
export const HULL = { wall: 0.03, floor: 0.08, flare: 1.25 }; // side wall and floor thickness of an open hull, and how much wider the gunwale is than the bottom
export const OUTBOARD = { width: 0.28, depth: 0.3, cowling: 0.45, leg: 0.5, dip: 0.3 };
export const LIFE_RING = { outer: 0.36, inner: 0.22, bands: 4 }; // 30 in ring buoy: outside and inside diameter in metres of radius
export const MOORING_FENDER = { diameter: 0.25, length: 0.9 };

// People: scale figures. All sizes are fractions of the figure's height H so one set of proportions scales from a child to a tall adult.
export const PEOPLE_HEIGHT = Object.freeze({ adult: { default: 1.75, min: 1.55, max: 1.9 }, child: { default: 1.1, min: 0.9, max: 1.4 } });
/** the height of the seat a sitting figure's thighs rest on: a dining or office chair or a bench (0.45), a child's chair, a bar stool; and the range a recipe allows */
export const SEATS = Object.freeze({ chair: 0.45, child: 0.3, stool: 0.7, min: 0.25, max: 0.8 });
export const PERSON = Object.freeze({
  adult: { head: 0.135, headW: 0.088, headD: 0.105, neck: 0.03, shoulderW: 0.235, hipW: 0.17, torsoD: 0.115, hip: 0.52, legW: 0.075, calfW: 0.06, armW: 0.042, upperArm: 0.19, forearm: 0.165, handSize: 0.05 },
  child: { head: 0.19, headW: 0.125, headD: 0.145, neck: 0.025, shoulderW: 0.23, hipW: 0.19, torsoD: 0.14, hip: 0.46, legW: 0.085, calfW: 0.07, armW: 0.05, upperArm: 0.17, forearm: 0.15, handSize: 0.06 },
});
export const SHOE = { length: 0.155, width: 0.055, height: 0.035 };
/** the rest of a figure's details, also fractions of its height (angles in degrees) */
export const FIGURE = Object.freeze({
  neckW: 0.045, pelvis: 0.03, headTaper: 1.12, hairOver: 0.007, hairCap: 0.5, longHair: { depth: 0.03, drop: 1.15 }, nose: [0.03, 0.025, 0.04],
  neckIntoHead: 0.2, noseSunk: 0.2, noseHeight: 0.35, hairTuck: 0.2, // the neck reaches this far up into the head; the nose sinks this much of its depth into the face and sits this far up it; long hair tucks under the cap by this much of the cap
  thighShare: 0.5, torsoReach: 0.02, skirt: { reach: 0.28, wide: 1.55, narrow: 0.7, depth: 1.25 },
  heelLift: { toeFraction: 0.75, maxPitch: 40 }, // a heel lifts on its toe by at most maxPitch degrees
  sit: { maxDrop: 15 }, // a sitter's thigh may slope down this many degrees to bring the feet to the floor
  jointFor: 8, // a bend beyond this many degrees gets a joint block
});
export const SKIN_TONES = ["skinFair", "skinTan", "skinBrown", "skinDeep"];
export const HAIR_COLOURS = ["hairBlack", "hairBrown", "hairBlonde", "hairGrey", "hairRed"];
export const CLOTHING_COLOURS = ["clothDenim", "clothKhaki", "clothTeal", "clothMustard", "clothPlum", "clothRust", "signalRed", "white", "charcoal", "sage", "black", "postalBlue", "parkGreen"];
export const TROUSER_COLOURS = ["clothDenim", "clothKhaki", "charcoal", "black", "postalBlue", "clothPlum"];

// Things a figure holds or wears (metres, not scaled by the figure's height).
export const HELD = Object.freeze({
  phone: [0.07, 0.012, 0.14], book: [0.15, 0.025, 0.21], handle: 0.1, handleT: 0.012,
  tote: [0.3, 0.12, 0.32], briefcase: [0.4, 0.08, 0.28], shopping: [0.28, 0.16, 0.36],
  backpack: { size: [0.34, 0.16, 0.5], up: 0.55, strap: [0.05, 0.012] }, // its width, depth and height, how high its foot is on the back (a fraction of the figure's height), and its shoulder straps' width and thickness
});

// Entertainment: previs set pieces, playground and sport equipment, and party and beach things (generic, unbranded).
export const PLAY_COLOURS = ["carRed", "carBlue", "carYellow", "carGreen", "carOrange", "playPink", "playPurple"];
/** film apple boxes: the four standard heights (full, half, quarter, pancake) over one 20 x 12 in footprint */
export const APPLE_BOX = Object.freeze({ length: 0.508, width: 0.305, height: { full: 0.203, half: 0.102, quarter: 0.051, pancake: 0.025 } });
export const TRIPOD_LEGS = 3; // the feet of a tripod, light stand or C-stand stand at the corners of a triangle
export const TENNIS = Object.freeze({ netLength: 12.8, postHeight: 1.07, centreHeight: 0.914, postOffset: 0.914 }); // a net hangs 91.4 cm high at the centre; the posts stand 91.4 cm outside the doubles lines
export const BASKETBALL = Object.freeze({ rimHeight: 3.05, rimDiameter: 0.457, backboard: [1.83, 1.07], boardBottom: 0.15, rimReach: 0.15 }); // 10 ft rim; the backboard's lower edge is 15 cm below it
export const PING_PONG = Object.freeze({ length: 2.74, width: 1.525, height: 0.76, netHeight: 0.1525, netOverhang: 0.1525 });
