# Architectural lighting sizing formulas

Open-source reference implementations in [JavaScript](formulas.js) and [Python](formulas.py) for five decisions in a lighting plan. Each example states the measurement datum, the units and what the result can establish.

| Design question | Method | What to check on site |
| --- | --- | --- |
| [How wide and how low can a chandelier hang?](#1-chandelier-diameter-and-foyer-drop) | Proportion rule and vertical clearance | Highest tread, sightlines, support and fittings |
| [How many lumens are needed?](#2-room-lumens-and-alabaster) | Average illuminance and loss factors | Photometry, surface reflectance and maintenance |
| [Two pendants or three?](#3-kitchen-island-pendant-spacing) | Symmetric layout and clear gaps | Shade widths, beam coverage and seating |
| [What length of downrod fits a slope?](#4-sloped-and-vaulted-ceilings) | Right-triangle geometry | Actual pitch, mounting elevation and swivel rating |
| [How far can a wall sconce project?](#5-hallway-sconces-and-ada-3072) | U.S. ADA §307.2 screening | Leading edge, finished wall and circulation path |

## Run locally

No dependencies or network access are required. From this directory, run the suites with Node.js 18+ and Python 3.9+.

```sh
node --test formulas.test.js
python3 -B -m unittest -v test_formulas
```

```js
import { pendantLayout, downrod } from "./formulas.js";

console.log(pendantLayout(84, 10, 3).centers);      // [14, 42, 70] in
console.log(downrod(120, 48, 6, 96, 18, 2).rod);   // 28 in
```

```python
from formulas import pendant_layout, downrod

print(pendant_layout(84, 10, 3)["centers"])       # [14.0, 42.0, 70.0] in
print(downrod(120, 48, 6, 96, 18, 2)["rod"])      # 28.0 in
```

**Unit convention.** Use one length unit throughout each geometry call. Length outputs retain that unit. The photometry functions take matched area and illuminance units. The sconce check requires a unit argument because the standard publishes nominal dimensions in two systems. Use 1 in = 25.4 mm and 1 ft = 0.3048 m for physical conversions. Round only the final displayed result.

## 1. Chandelier diameter and foyer drop

### Diameter for an open room

A common sketch rule assigns one inch of diameter per foot of combined room length and width. In consistent length units the same rule is **D = (L + W) / 12**. This is a visual starting point. Check the widest tier against the actual opening, stair rail, door swing and views from above.

| Room length × width | Starting diameter |
| --- | --- |
| 14 × 16 ft | 2.5 ft = 30 in |
| 4.2672 × 4.8768 m | 0.762 m = 76.2 cm |

`chandelierDiameter(14, 16)` returns feet. To obtain inches directly, pass `chandelierDiameter(168, 192)`. For a dining table, first establish the table footprint and the required clearance above its surface.

### Double-height foyer or stairwell

Measure ceiling mount elevation **H** and the highest walking surface **W** beneath the fixture from the same finished-floor datum. Specify required clear height **C**, fixture body height **B** and fixed hardware depth **F**, including the canopy and connectors outside the body.

```text
Lowest permitted bottom elevation = W + C
Maximum installed drop            = H − W − C
Maximum adjustable suspension     = H − W − C − B − F
```

For a 20 ft foyer, suppose a landing rises 3 ft into the fixture footprint. The example uses an 8 ft clear height chosen for this project. Use the applicable clearance for the actual route.

| Measurement | Imperial | Metric |
| --- | ---: | ---: |
| Mount elevation H | 240 in | 6,096 mm |
| Landing elevation W | 36 in | 914.4 mm |
| Clear height C | 96 in | 2,438.4 mm |
| Body B + fixed fittings F | 54 + 6 in | 1,371.6 + 152.4 mm |
| **Maximum total drop** | **108 in** | **2,743.2 mm** |
| **Maximum chain or rod** | **48 in** | **1,219.2 mm** |

Ignoring the landing would allow 36 in too much chain. A shorter suspension raises the fixture. A negative result means the assembly cannot fit. At zero, check whether the mounting system can actually seat without an adjustable section. Confirm support capacity and minimum assembled height with the installer.

## 2. Room lumens and alabaster

Illuminance measures luminous flux per unit area. For average maintained illuminance **E** over work-plane area **A**, use the [IES lumen method](https://ies.org/definitions/lumen-or-flux-method/).

```text
Flux reaching the plane (lm) = E (fc) × A (ft²) = E (lx) × A (m²)
Initial flux required (lm)   = E × A / (U × M × T)
1 fc = 1 lm/ft² = 1 / 0.09290304 lx ≈ 10.76391 lx
1 lx = 1 lm/m²  = 0.09290304 fc
```

See the [NIST illuminance conversion table](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9). Use decimal fractions in (0, 1] for each loss factor. A default of 1 omits that loss.

- **U** represents the fraction reaching the plane on the chosen lumen basis. Use room utilization with tested luminaire lumens, or the [coefficient of utilization](https://ies.org/definitions/coefficient-of-utilization-cu/) with lamp lumens.
- **M** is the [light loss factor](https://ies.org/definitions/light-loss-factor-llf/) for the maintained condition.
- **T** is the separate effective shade transmission. Set it to 1 when the selected photometry or utilization factor already accounts for the shade.

**Example.** A 12 × 15 ft room at 20 fc requires 3,600 lm on the plane. The equivalent calculation is 16.7225472 m² × 215.2782 lx. With U = 0.60 and M = 0.80, the initial allowance is 7,500 lm before any separate shade loss. These example inputs are project assumptions. Verify uniformity, task lighting and glare separately.

### Alabaster compensation

For preliminary comparison, apply **+45% to +60%** to an otherwise equivalent unshaded baseline **Q**. This range is a sensitivity assumption. Stone thickness, veining, openings and internal reflections affect the actual loss.

| Available data | Calculation | Example with Q = 7,500 lm |
| --- | --- | ---: |
| Preliminary allowance | Q × 1.45 to Q × 1.60 | 10,875–12,000 lm |
| Measured effective transmission T = 0.50 | Q / T | 15,000 lm |
| Finished luminaire photometry | Use its rated output and matching utilization directly | No additional shade factor |

Choose **one** method. The allowance corresponds to roughly 62.5–69.0% transmission under this simple model. A shade transmitting 45% would require a multiplier of 1 / 0.45 ≈ 2.22. Check rated lamp output, thermal limits and the number of fixtures before specifying a higher-output source.

## 3. Kitchen island pendant spacing

Divide the usable island length **L** into **N** equal zones, with N = 2 or 3. Center one fixture in each zone. For an equal shade diameter **D**, measure all centers from the same end. Use the widest projected dimension along the island for a noncircular shade.

```text
First center inset a = L / (2N)                 default equal zones
Center spacing S     = (L − 2a) / (N − 1)       equals L / N by default
Center xᵢ            = a + i × S                i = 0, …, N − 1
Clear gap at rims    = S − D
Clear end margin     = a − D / 2
```

For two pendants the default centers are at ¼ and ¾ of the length. For three they are at ⅙, ½ and ⅚. If electrical boxes fix the two outer centers symmetrically, supply the measured **center** inset as the fourth argument.

**Worked comparison on an 84 in (213.36 cm) island**

| Layout | Centers from left end | Center spacing | Rim gap | End margin |
| --- | --- | ---: | ---: | ---: |
| 2 × 16 in shades | 21, 63 in | 42 in | 26 in | 13 in |
| 2 × 40.64 cm shades | 53.34, 160.02 cm | 106.68 cm | 66.04 cm | 33.02 cm |
| 3 × 10 in shades | 14, 42, 70 in | 28 in | 18 in | 9 in |
| 3 × 25.4 cm shades | 35.56, 106.68, 177.8 cm | 71.12 cm | 45.72 cm | 22.86 cm |

The pair leaves a wider opening at the middle. The trio puts a light directly over it. Mark the rims at full scale, check sightlines and compare the work-plane distributions at the intended mounting height. The model rejects touching or overlapping shades and end overhang. A positive gap alone says nothing about illuminance uniformity.

**When a plan specifies the end margin.** Add half the shade diameter to the clear end margin to obtain the center inset. On the same island with 12 in shades, a 12 in margin gives `pendantLayout(84, 12, 2, 18)` and a 36 in rim gap. A 6 in margin gives `pendantLayout(84, 12, 3, 12)` and an 18 in gap. These layouts use different end margins from the equal-zone default.

## 4. Sloped and vaulted ceilings

Consider one planar slope. Pitch **p/12** means a rise of **p** per 12 units of horizontal run. Measure **H₀** at a reference point and **x** horizontally from there to the junction box, positive uphill and negative downhill. Let **Z** be the desired bottom elevation, **B** the body height and **F** the vertical depth of all fixed components.

```text
Slope angle θ         = atan(p / 12)
Mount elevation H     = H₀ + x × tan(θ) = H₀ + x × p / 12
Installed drop        = H − Z
Vertical downrod R    = H − Z − B − F
```

If the measurement follows the sloping surface, project signed slope distance **s** onto the horizontal first, using **x = s × cos(θ)**. The vertical change is **s × sin(θ)**. The rod hangs plumb. Applying a further cosine correction to its length would count the slope twice. With a measured box elevation, use it as H₀ and set x = 0. On a vault, calculate each face separately.

| Pitch | Angle above horizontal | Rise per 1 ft run | Rise per 1 m run |
| ---: | ---: | ---: | ---: |
| 0/12 | 0.00° | 0 in | 0 mm |
| 1/12 | 4.76° | 1 in | 83.3 mm |
| 2/12 | 9.46° | 2 in | 166.7 mm |
| 3/12 | 14.04° | 3 in | 250 mm |
| 4/12 | 18.43° | 4 in | 333.3 mm |
| 5/12 | 22.62° | 5 in | 416.7 mm |
| 6/12 | 26.57° | 6 in | 500 mm |
| 7/12 | 30.26° | 7 in | 583.3 mm |
| 8/12 | 33.69° | 8 in | 666.7 mm |
| 9/12 | 36.87° | 9 in | 750 mm |
| 10/12 | 39.81° | 10 in | 833.3 mm |
| 11/12 | 42.51° | 11 in | 916.7 mm |
| 12/12 | 45.00° | 12 in | 1,000 mm |

**Example at 6/12.** A box 48 in uphill in plan from a 120 in reference sits at 144 in. To place the bottom at 96 in with an 18 in body and 2 in of hardware, use 144 − 96 − 18 − 2 = **28 in** of effective rod. In millimetres, 3,048 + 1,219.2 × 0.5 − 2,438.4 − 457.2 − 50.8 = **711.2 mm**.

Verify the adapter's permitted angle, thread engagement, available rod combinations and clearance from the downslope ceiling. The calculated length is the exposed vertical contribution of the rod. Use the manufacturer's assembled dimensions to select parts.

## 5. Hallway sconces and ADA §307.2

For a wall sconce projecting into a covered U.S. circulation path, measure the leading edge above the finished floor and the greatest horizontal projection into the path from the finished wall. The electrical box centerline can differ substantially from the leading edge.

| Dimension system | Leading edge height h in the regulated band | Maximum projection |
| --- | --- | ---: |
| Inches | 27 in < h ≤ 80 in | 4 in |
| Millimetres | 685 mm < h ≤ 2,030 mm | 100 mm |
| Centimetres, from the published millimetres | 68.5 cm < h ≤ 203 cm | 10.0 cm |

**4 in = 10.16 cm ≈ 10.2 cm** as a physical conversion. The [2010 ADA Standards, §§204 and 307](https://www.ada.gov/law-and-regs/design-standards/2010-stds/) list 100 mm alongside 4 in. Use the applicable published dimensions consistently. Rounding to 10.2 cm would exceed the listed metric maximum by 2 mm.

At a 60 in leading edge, a 4 in projection returns `within_limit` and 4.25 in returns `exceeds_limit`. At exactly 27 in the result is `outside_band`. Exactly 80 in is included per the [text of §307.2](https://www.access-board.gov/ada/chapter/ch03/#307-protruding-objects). The same comparison uses the published metric endpoints for `mm` and `cm`.

This screen tests one provision for a wall-mounted object. Review scope, exceptions, vertical clearance (§307.4), required clear width (§307.5) and local requirements separately. See the [U.S. Access Board's illustrated guide](https://www.access-board.gov/ada/guides/chapter-3-protruding-objects/) for circulation path examples.

## Function reference

Argument order is identical in the two modules. Optional numeric loss factors default to 1, fixed hardware to 0, and omitted inset to half a zone. The pitch argument is the numerator alone, including fractional values from 0 through 12. Angles are returned in degrees.

| JavaScript | Python | Positional inputs | Output |
| --- | --- | --- | --- |
| `chandelierDiameter` | `chandelier_diameter` | length, width | Diameter |
| `foyerDrop` | `foyer_drop` | mount, walking surface, clearance, body, hardware | `drop`, `suspension` |
| `fcToLux` | `fc_to_lux` | foot-candles | Lux |
| `luxToFc` | `lux_to_fc` | lux | Foot-candles |
| `roomLumens` | `room_lumens` | area, illuminance, utilization, maintenance, transmission | Lumens |
| `alabasterRange` | `alabaster_range` | baseline lumens | Lower and upper estimates in lm |
| `pendantLayout` | `pendant_layout` | length, diameter, count, inset | `centers`, `spacing`, `gap`, `endGap` (Python `end_gap`) |
| `pitchAngle` | `pitch_angle` | pitch | Degrees |
| `downrod` | `downrod` | reference height, run, pitch, bottom height, body, hardware | `angle`, `mount`, `drop`, `rod` |
| `sconceProjection` | `sconce_projection` | leading edge, projection, unit (`in`, `mm`, `cm`) | Projection status |

Use finite numbers. Invalid dimensions, impossible layouts and unsupported units raise exceptions. The modules perform no unit inference. A numeric value of 20 could represent 20 fc or 20 lx, so check the input pair before comparing results.

## Interactive reference calculators

The open-source reference implementations above can be compared with these six web calculators, described by the project as free to use and ad-free. The host sites are commercial. Before comparing outputs, match the units, default allowances and measurement datums.

| Interactive example | Compare with the local calculation |
| --- | --- |
| [Room lumens, color temperature and LED wattage](https://rynixlighting.com/blogs/guides/room-lumens-color-temperature-led-wattage-calculator) | Match the target illuminance and area. Luminous efficacy is a separate input for watts. |
| [Sloped and vaulted ceiling downrod length](https://www.nowmic.com/sloped-vaulted-ceiling-downrod-length-calculator/) | Match the horizontal run, mounting elevation and hardware allowance. |
| [Ceiling height, chandelier clearance and dining tables](https://xplamps.com/blogs/guides/ceiling-height-chandelier-clearance-dining-table-calculator) | Identify whether clearance starts at the floor or the tabletop. |
| [Double-height foyer and oversized chandeliers](https://josenart.com/blogs/guides/double-height-foyer-oversized-chandelier-size-custom-lead-time-calculator) | Compare total drop and suspension above the highest walking surface. |
| [Alabaster, opal glass and linen shade compensation](https://zolivart.com/blogs/guides/alabaster-opal-glass-linen-shade-lumen-compensation-calculator) | Compare effective transmission with the preliminary multiplier. |
| [Hotel lighting and corridor sconce projection](https://www.xiangpailighting.com/hotel-lighting-voltage-ada-compliance-lead-time-estimator/) | Compare the projection screen against the adopted accessibility standard. |

## License

[MIT](LICENSE) covers this repository's source, tests and documentation. The linked sites retain their own terms. No external code is needed to reproduce the calculations.
