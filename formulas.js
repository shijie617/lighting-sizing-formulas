/** Architectural lighting estimates. Use one length unit per geometric call. */
const SQUARE_METRES_PER_SQUARE_FOOT = 0.3048 ** 2;

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be a finite number`);
}

function nonnegative(value, name) {
  finite(value, name);
  if (value < 0) throw new RangeError(`${name} must be nonnegative`);
}

function positive(value, name) {
  finite(value, name);
  if (value <= 0) throw new RangeError(`${name} must be positive`);
}

function fraction(value, name) {
  positive(value, name);
  if (value > 1) throw new RangeError(`${name} must be at most 1`);
}

// Suppress rounding residue from subtracting lengths, never from code limits.
function clearDistance(distance, scale) {
  return Math.abs(distance) <= 8 * Number.EPSILON * scale ? 0 : distance;
}

/** Visual starting diameter, expressed in the same unit as the room dimensions. */
export function chandelierDiameter(length, width) {
  positive(length, "length");
  positive(width, "width");
  return (length + width) / 12;
}

/** Maximum drop to the lowest point, including the body and fixed fittings. */
export function foyerDrop(mount, walkingSurface, clearance, body, hardware = 0) {
  positive(mount, "mount");
  nonnegative(walkingSurface, "walkingSurface");
  positive(clearance, "clearance");
  positive(body, "body");
  nonnegative(hardware, "hardware");
  const drop = mount - (walkingSurface + clearance);
  const suspension = clearDistance(drop - (body + hardware), mount);
  if (suspension < 0) throw new RangeError("body and hardware exceed the available drop");
  return { drop, suspension };
}

export function fcToLux(fc) {
  nonnegative(fc, "fc");
  return fc / SQUARE_METRES_PER_SQUARE_FOOT;
}

export function luxToFc(lux) {
  nonnegative(lux, "lux");
  return lux * SQUARE_METRES_PER_SQUARE_FOOT;
}

/** Pair ft² with fc or m² with lux. Apply only losses absent from the other factors. */
export function roomLumens(area, illuminance, utilization = 1, maintenance = 1, transmission = 1) {
  positive(area, "area");
  nonnegative(illuminance, "illuminance");
  fraction(utilization, "utilization");
  fraction(maintenance, "maintenance");
  fraction(transmission, "transmission");
  const lumens = (area * illuminance) / (utilization * maintenance * transmission);
  if (!Number.isFinite(lumens)) throw new RangeError("lumen estimate out of range");
  return lumens;
}

/** Alternative to a measured transmission adjustment, for sensitivity analysis. */
export function alabasterRange(baselineLumens) {
  nonnegative(baselineLumens, "baselineLumens");
  return [baselineLumens * 1.45, baselineLumens * 1.60];
}

/** Symmetric centers measured from one end. Inset is to the first center. */
export function pendantLayout(length, diameter, count, inset = null) {
  positive(length, "length");
  positive(diameter, "diameter");
  if (count !== 2 && count !== 3) throw new RangeError("count must be 2 or 3");
  if (inset === null) inset = length / (2 * count);
  positive(inset, "inset");
  const spacing = (length - 2 * inset) / (count - 1);
  const gap = clearDistance(spacing - diameter, length);
  const endGap = clearDistance(inset - diameter / 2, length);
  if (gap <= 0 || endGap < 0) throw new RangeError("shades touch, overlap or overhang");
  const centers = Array.from({ length: count }, (_, i) => inset + i * spacing);
  return { centers, spacing, gap, endGap };
}

/** Pitch is rise per 12 horizontal units. Return degrees above horizontal. */
export function pitchAngle(pitch) {
  nonnegative(pitch, "pitch");
  if (pitch > 12) throw new RangeError("pitch must be in [0, 12]");
  return Math.atan(pitch / 12) * 180 / Math.PI;
}

/** Run is horizontal and signed uphill. Rod and installed drop are vertical. */
export function downrod(referenceHeight, run, pitch, bottomHeight, body, hardware = 0) {
  positive(referenceHeight, "referenceHeight");
  finite(run, "run");
  const angle = pitchAngle(pitch);
  const mount = referenceHeight + run * (pitch / 12);
  const { drop, suspension } = foyerDrop(mount, 0, bottomHeight, body, hardware);
  return { angle, mount, drop, rod: suspension };
}

/** Nominal dimensions in ADA §307.2 for a wall fixture on a circulation path. */
export function sconceProjection(leadingEdge, projection, unit) {
  nonnegative(leadingEdge, "leadingEdge");
  nonnegative(projection, "projection");
  let limits;
  switch (unit) {
    case "in": limits = [27, 80, 4]; break;
    case "mm": limits = [685, 2030, 100]; break;
    case "cm": limits = [68.5, 203, 10]; break;
    default: throw new RangeError('unit must be "in", "mm" or "cm"');
  }
  const [low, high, maximum] = limits;
  if (leadingEdge <= low || leadingEdge > high) return "outside_band";
  return projection <= maximum ? "within_limit" : "exceeds_limit";
}
