"""Worked examples and boundary checks for the lighting formulas."""

import math
import unittest

import formulas as f


class ChandelierTests(unittest.TestCase):
    def test_diameter_uses_the_room_unit(self):
        self.assertEqual(f.chandelier_diameter(14, 16) * 12, 30)
        self.assertAlmostEqual(f.chandelier_diameter(4.2672, 4.8768), 0.762)

    def test_invalid_room_dimensions(self):
        for dimensions in [(0, 16), (14, -1)]:
            with self.subTest(dimensions=dimensions), self.assertRaises(ValueError):
                f.chandelier_diameter(*dimensions)

    def test_foyer_above_a_raised_walking_surface(self):
        result = f.foyer_drop(240, 36, 96, 54, 6)
        self.assertEqual(result, {"drop": 108, "suspension": 48})
        metric = f.foyer_drop(6096, 914.4, 2438.4, 1371.6, 152.4)
        for key in result:
            self.assertAlmostEqual(metric[key], result[key] * 25.4)

    def test_exact_fit_despite_decimal_roundoff(self):
        self.assertEqual(f.foyer_drop(2.4, 0, 2.1, 0.3)["suspension"], 0)
        self.assertEqual(f.downrod(2.4, 0, 0, 2.1, 0.3)["rod"], 0)

    def test_impossible_fit_or_invalid_foyer_dimension(self):
        for args in [(2.4, 0, 2.1, 0.301), (120, -1, 84, 12), (120, 0, 84, 12, -1)]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                f.foyer_drop(*args)


class PhotometryTests(unittest.TestCase):
    def test_illuminance_conversions(self):
        self.assertAlmostEqual(f.fc_to_lux(1), 10.7639104167)
        self.assertAlmostEqual(f.lux_to_fc(100), 9.290304)
        self.assertEqual(f.fc_to_lux(0), 0)
        self.assertEqual(f.lux_to_fc(0), 0)

    def test_room_lumens_in_both_unit_systems(self):
        self.assertEqual(f.room_lumens(180, 20), 3600)
        self.assertAlmostEqual(f.room_lumens(180, 20, 0.6, 0.8), 7500)
        metric = f.room_lumens(16.7225472, f.fc_to_lux(20), 0.6, 0.8)
        self.assertAlmostEqual(metric, 7500)
        self.assertEqual(f.room_lumens(180, 0), 0)

    def test_measured_transmission(self):
        self.assertAlmostEqual(f.room_lumens(180, 20, 0.6, 0.8, 0.75), 10000)

    def test_alabaster_allowance(self):
        self.assertEqual(f.alabaster_range(7500), (10875, 12000))
        self.assertEqual(f.alabaster_range(0), (0, 0))

    def test_negative_light_or_nonpositive_area(self):
        for function in (f.fc_to_lux, f.lux_to_fc, f.alabaster_range):
            with self.subTest(name=function.__name__), self.assertRaises(ValueError):
                function(-1)
        for inputs in [(0, 50), (-1, 50), (20, -1)]:
            with self.subTest(inputs=inputs), self.assertRaises(ValueError):
                f.room_lumens(*inputs)

    def test_loss_factors_must_be_positive_and_at_most_one(self):
        for key in ("utilization", "maintenance", "transmission"):
            for invalid in (-0.5, 0, 1.01):
                with self.subTest(key=key, x=invalid), self.assertRaises(ValueError):
                    f.room_lumens(180, 20, **{key: invalid})

    def test_unrepresentable_estimates_are_rejected(self):
        with self.assertRaises(ValueError):
            f.room_lumens(1, 1, 1e-200, 1e-200)
        with self.assertRaises(ValueError):
            f.room_lumens(1e308, 20)


class PendantTests(unittest.TestCase):
    def test_two_and_three_shades_on_an_84_inch_island(self):
        pair = f.pendant_layout(84, 16, 2)
        trio = f.pendant_layout(84, 10, 3)
        self.assertEqual(
            pair, {"centers": [21, 63], "spacing": 42, "gap": 26, "end_gap": 13}
        )
        self.assertEqual(
            trio, {"centers": [14, 42, 70], "spacing": 28, "gap": 18, "end_gap": 9}
        )
        metric = f.pendant_layout(213.36, 25.4, 3)
        for cm, inches in zip(metric["centers"], trio["centers"]):
            self.assertAlmostEqual(cm, inches * 2.54)

    def test_custom_inset_is_measured_to_center(self):
        result = f.pendant_layout(240, 30, 3, inset=40)
        self.assertEqual(result["centers"], [40, 120, 200])
        self.assertEqual(result["gap"], 50)
        self.assertEqual(result["end_gap"], 25)
        self.assertEqual(f.pendant_layout(240, 30, 2, inset=15)["end_gap"], 0)

    def test_rim_setback_plus_radius_gives_center_inset(self):
        pair = f.pendant_layout(84, 12, 2, inset=12 + 6)
        trio = f.pendant_layout(84, 12, 3, inset=6 + 6)
        self.assertEqual((pair["centers"], pair["gap"]), ([18, 66], 36))
        self.assertEqual((trio["centers"], trio["gap"]), ([12, 42, 72], 18))

    def test_reject_touching_overlapping_or_overhanging_shades(self):
        for args in [(1.8, 0.6, 3), (84, 29, 3), (84, 16, 2, 7)]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                f.pendant_layout(*args)

    def test_invalid_layout_dimensions_and_counts(self):
        cases = [(0, 10, 2), (84, 0, 3), (84, 10, 2, 0), (84, 10, 2.5), (84, 10, 4)]
        for args in cases:
            with self.subTest(args=args), self.assertRaises(ValueError):
                f.pendant_layout(*args)


class DownrodTests(unittest.TestCase):
    def test_every_integer_pitch_from_flat_to_12_in_12(self):
        for pitch in range(13):
            with self.subTest(pitch=pitch):
                angle = f.pitch_angle(pitch)
                self.assertAlmostEqual(math.tan(math.radians(angle)), pitch / 12)
                result = f.downrod(120, 48, pitch, 96, 18, 2)
                self.assertEqual(result["rod"], 4 + 4 * pitch)

    def test_uphill_mount_in_inches_and_millimetres(self):
        result = f.downrod(120, 48, 6, 96, 18, 2)
        self.assertAlmostEqual(result["angle"], 26.5650511771)
        metric = f.downrod(3048, 1219.2, 6, 2438.4, 457.2, 50.8)
        for key, inches in [("mount", 144), ("drop", 48), ("rod", 28)]:
            self.assertEqual(result[key], inches)
            self.assertAlmostEqual(metric[key], inches * 25.4)

    def test_downhill_run_and_fractional_pitch(self):
        self.assertEqual(f.downrod(156, -48, 4.5, 96, 18, 2)["rod"], 22)

    def test_out_of_range_pitch_or_insufficient_drop(self):
        for pitch in (-0.01, 12.01):
            with self.subTest(pitch=pitch), self.assertRaises(ValueError):
                f.pitch_angle(pitch)
        with self.assertRaises(ValueError):
            f.downrod(120, -48, 6, 96, 18)


class SconceTests(unittest.TestCase):
    def test_nominal_limits_and_height_boundaries(self):
        limits = [("in", 27, 80, 4), ("mm", 685, 2030, 100), ("cm", 68.5, 203, 10)]
        for unit, low, high, limit in limits:
            for edge, depth, expected in [
                (low, limit + 1, "outside_band"),
                (low + 0.01, limit, "within_limit"),
                (high, limit, "within_limit"),
                (high, limit + 0.01, "exceeds_limit"),
                (high + 0.01, limit + 1, "outside_band"),
            ]:
                with self.subTest(unit=unit, edge=edge, depth=depth):
                    self.assertEqual(f.sconce_projection(edge, depth, unit), expected)

    def test_rounded_inch_conversion_is_not_the_metric_limit(self):
        self.assertEqual(f.sconce_projection(150, 10.2, "cm"), "exceeds_limit")
        self.assertEqual(f.sconce_projection(1500, 101.6, "mm"), "exceeds_limit")

    def test_invalid_units_or_dimensions(self):
        for args in [(60, 4, "ft"), (-1, 4, "in"), (120, -1, "cm")]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                f.sconce_projection(*args)


class NumericInputTests(unittest.TestCase):
    def test_nonfinite_and_nonnumeric_inputs(self):
        for value in (math.nan, math.inf, -math.inf, True, "12", None):
            with self.subTest(value=value), self.assertRaises(TypeError):
                f.downrod(120, value, 6, 96, 18)


if __name__ == "__main__":
    unittest.main()
