"""Architectural lighting estimates. Use one length unit per geometric call."""

from math import atan, degrees, isfinite
from sys import float_info
from typing import Optional, Tuple

_SQUARE_METRES_PER_SQUARE_FOOT = 0.3048 ** 2
_SCONCE_LIMITS = {"in": (27, 80, 4), "mm": (685, 2030, 100), "cm": (68.5, 203, 10)}


def _finite(value: float, name: str) -> None:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise TypeError(f"{name} must be a finite number")


def _nonnegative(value: float, name: str) -> None:
    _finite(value, name)
    if value < 0:
        raise ValueError(f"{name} must be nonnegative")


def _positive(value: float, name: str) -> None:
    _finite(value, name)
    if value <= 0:
        raise ValueError(f"{name} must be positive")


def _fraction(value: float, name: str) -> None:
    _positive(value, name)
    if value > 1:
        raise ValueError(f"{name} must be at most 1")


def _clear_distance(distance: float, scale: float) -> float:
    """Suppress rounding residue from length differences, never from code limits."""
    return 0.0 if abs(distance) <= 8 * float_info.epsilon * scale else distance


def chandelier_diameter(length: float, width: float) -> float:
    """Return a visual starting diameter in the room dimensions' length unit."""
    _positive(length, "length")
    _positive(width, "width")
    return (length + width) / 12


def foyer_drop(
    mount: float, walking_surface: float, clearance: float, body: float, hardware: float = 0
) -> dict:
    """Return maximum total drop and the portion available for suspension."""
    _positive(mount, "mount")
    _nonnegative(walking_surface, "walking_surface")
    _positive(clearance, "clearance")
    _positive(body, "body")
    _nonnegative(hardware, "hardware")
    drop = mount - (walking_surface + clearance)
    suspension = _clear_distance(drop - (body + hardware), mount)
    if suspension < 0:
        raise ValueError("body and hardware exceed the available drop")
    return {"drop": drop, "suspension": suspension}


def fc_to_lux(fc: float) -> float:
    """Convert foot-candles to lux."""
    _nonnegative(fc, "fc")
    return fc / _SQUARE_METRES_PER_SQUARE_FOOT


def lux_to_fc(lux: float) -> float:
    """Convert lux to foot-candles."""
    _nonnegative(lux, "lux")
    return lux * _SQUARE_METRES_PER_SQUARE_FOOT


def room_lumens(
    area: float,
    illuminance: float,
    utilization: float = 1,
    maintenance: float = 1,
    transmission: float = 1,
) -> float:
    """Pair ft² with fc or m² with lux. Count each loss only once."""
    _positive(area, "area")
    _nonnegative(illuminance, "illuminance")
    _fraction(utilization, "utilization")
    _fraction(maintenance, "maintenance")
    _fraction(transmission, "transmission")
    factor = utilization * maintenance * transmission
    if factor == 0:
        raise ValueError("lumen estimate out of range")
    lumens = area * illuminance / factor
    if not isfinite(lumens):
        raise ValueError("lumen estimate out of range")
    return lumens


def alabaster_range(baseline_lumens: float) -> Tuple[float, float]:
    """Return an illustrative range as an alternative to measured transmission."""
    _nonnegative(baseline_lumens, "baseline_lumens")
    return baseline_lumens * 1.45, baseline_lumens * 1.60


def pendant_layout(
    length: float, diameter: float, count: int, inset: Optional[float] = None
) -> dict:
    """Place two or three centers symmetrically, measuring inset to the first center."""
    _positive(length, "length")
    _positive(diameter, "diameter")
    _finite(count, "count")
    if count not in (2, 3):
        raise ValueError("count must be 2 or 3")
    count = int(count)
    if inset is None:
        inset = length / (2 * count)
    _positive(inset, "inset")
    spacing = (length - 2 * inset) / (count - 1)
    gap = _clear_distance(spacing - diameter, length)
    end_gap = _clear_distance(inset - diameter / 2, length)
    if gap <= 0 or end_gap < 0:
        raise ValueError("shades touch, overlap or overhang")
    centers = [inset + i * spacing for i in range(count)]
    return {"centers": centers, "spacing": spacing, "gap": gap, "end_gap": end_gap}


def pitch_angle(pitch: float) -> float:
    """Convert rise per 12 horizontal units to degrees above horizontal."""
    _nonnegative(pitch, "pitch")
    if pitch > 12:
        raise ValueError("pitch must be in [0, 12]")
    return degrees(atan(pitch / 12))


def downrod(
    reference_height: float,
    run: float,
    pitch: float,
    bottom_height: float,
    body: float,
    hardware: float = 0,
) -> dict:
    """Use signed horizontal run (positive uphill) to size a vertical rod."""
    _positive(reference_height, "reference_height")
    _finite(run, "run")
    angle = pitch_angle(pitch)
    mount = reference_height + run * (pitch / 12)
    available = foyer_drop(mount, 0, bottom_height, body, hardware)
    return {
        "angle": angle,
        "mount": mount,
        "drop": available["drop"],
        "rod": available["suspension"],
    }


def sconce_projection(leading_edge: float, projection: float, unit: str) -> str:
    """Screen a wall fixture on a circulation path against ADA §307.2 only."""
    _nonnegative(leading_edge, "leading_edge")
    _nonnegative(projection, "projection")
    if unit not in _SCONCE_LIMITS:
        raise ValueError('unit must be "in", "mm" or "cm"')
    low, high, maximum = _SCONCE_LIMITS[unit]
    if not low < leading_edge <= high:
        return "outside_band"
    return "within_limit" if projection <= maximum else "exceeds_limit"
