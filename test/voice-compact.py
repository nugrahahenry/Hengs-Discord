"""Offline tests for the optional Compact build SDK."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

import numpy as np
import onnx

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "voice-native" / "convert.py"
SPEC = importlib.util.spec_from_file_location("eco_convert", SCRIPT)
convert = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(convert)


class CompactTests(unittest.TestCase):
    def test_independent_channels_and_zeros(self):
        weights = np.array([[1, -1], [0.001, -0.001], [0, 0]], dtype=np.float32)[:, :, None]
        original = weights.copy()
        quantized, scales = convert.pack_channels(weights)
        self.assertEqual(quantized.dtype, np.int8)
        self.assertEqual(scales.dtype, np.float32)
        self.assertTrue((scales > 0).all())
        np.testing.assert_array_equal(quantized[:, :, 0], [[127, -127], [127, -127], [0, 0]])
        np.testing.assert_allclose(quantized * scales[:, None, None], original)
        np.testing.assert_array_equal(weights, original)

    def test_reject_layout_nonfinite_and_unreliable_reconstruction(self):
        for weights in (np.ones((2, 2, 1)), np.ones((2, 2), np.float32),
                        np.ones((2, 2, 3), np.float32), np.ones((0, 2, 1), np.float32),
                        np.full((2, 2, 1), np.nan, np.float32),
                        np.full((2, 2, 1), np.inf, np.float32)):
            with self.assertRaisesRegex(ValueError, "WEIGHT_LAYOUT"):
                convert.pack_channels(weights)
        outlier = np.full((1, 1024, 1), 0.003, dtype=np.float32)
        outlier[0, 0, 0] = 1
        for weights in (outlier, np.zeros_like(outlier)):
            with self.assertRaisesRegex(ValueError, "WEIGHT_ERROR"):
                convert.pack_channels(weights)

    def test_changed_graph_does_not_silently_produce_a_standard_build(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "fixture.onnx"
            graph = onnx.helper.make_graph([], "empty", [], [])
            onnx.save(onnx.helper.make_model(graph), source)
            with self.assertRaisesRegex(ValueError, "UNEXPECTED_GRAPH"):
                convert.compact_source(source, "text_encoder")

    def test_invalid_mode_and_existing_artifacts_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            existing = root / "duration_predictor.ort"
            existing.write_bytes(b"original")
            with self.assertRaisesRegex(ValueError, "BUILD_CONFIG"):
                convert.convert(root, root, "typo")
            for mode in ("standard", "compact"):
                with self.assertRaisesRegex(FileExistsError, "OUTPUT_EXISTS"):
                    convert.convert(root, root, mode)
            self.assertEqual(existing.read_bytes(), b"original")


if __name__ == "__main__":
    unittest.main()
