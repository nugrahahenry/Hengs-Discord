"""Offline conversion of the operator-verified Supertonic bundle."""
from pathlib import Path
import sys

PARTS = ("duration_predictor", "text_encoder", "vector_estimator", "vocoder")
# Counts and upper bounds tied to the source digests in build.js.
COMPACT = {"text_encoder": (36, 18_000_000), "vector_estimator": (5, 67_000_000)}


def pack_channels(weights):
    """Quantize each output channel independently, checking reconstruction."""
    import numpy as np

    if (weights.ndim != 3 or weights.dtype != np.float32 or weights.shape[2] != 1
            or not weights.size or not np.isfinite(weights).all()):
        raise ValueError("WEIGHT_LAYOUT")
    scales = np.maximum(np.max(np.abs(weights), axis=(1, 2)) / np.float32(127),
                        np.float32(1e-10))
    expanded = scales[:, None, None]
    packed = np.rint(weights / expanded).clip(-127, 127).astype(np.int8)
    delta = weights.astype(np.float64) - packed * expanded
    energy = np.sum(np.square(weights, dtype=np.float64))
    if not energy or np.sum(delta * delta) > 0.015**2 * energy:
        raise ValueError("WEIGHT_ERROR")
    return packed, scales


def compact_source(source, part):
    import numpy as np
    import onnx
    from onnx import helper, numpy_helper

    if onnx.__version__ != "1.20.1" or np.__version__ != "2.6.0":
        raise ValueError("COMPACT_SDK")
    model = onnx.load(source, load_external_data=False)
    graph = model.graph
    kernels = {node.input[1] for node in graph.node if node.op_type == "Conv"}
    transforms = []
    for tensor in list(graph.initializer):
        if (tensor.name not in kernels or tensor.data_type != onnx.TensorProto.FLOAT
                or len(tensor.raw_data) < 128 * 1024):
            continue
        values, scales = pack_channels(numpy_helper.to_array(tensor))
        prefix = f"compact_{len(transforms)}"
        params = [
            numpy_helper.from_array(values, prefix + "q"),
            numpy_helper.from_array(scales, prefix + "s"),
            numpy_helper.from_array(np.zeros_like(scales, dtype=np.int8), prefix + "z"),
        ]
        transforms.append(helper.make_node(
            "DequantizeLinear", [p.name for p in params], [tensor.name], axis=0))
        graph.initializer.remove(tensor)
        graph.initializer.extend(params)
    if len(transforms) != COMPACT[part][0]:
        raise ValueError("UNEXPECTED_GRAPH")
    original = list(graph.node)
    del graph.node[:]
    graph.node.extend(transforms + original)
    onnx.checker.check_model(model)
    return model.SerializeToString()


def convert(models, target, mode):
    import onnxruntime as rt

    if rt.__version__ != "1.32.0" or mode not in ("standard", "compact"):
        raise ValueError("BUILD_CONFIG")
    for part in PARTS:
        source = models / (part + ".int8.onnx")
        output = target / (part + ".ort")
        if output.exists() or output.is_symlink():
            raise FileExistsError("OUTPUT_EXISTS")
        options = rt.SessionOptions()
        options.intra_op_num_threads = 1
        options.graph_optimization_level = rt.GraphOptimizationLevel.ORT_ENABLE_EXTENDED
        options.optimized_model_filepath = str(output)
        options.add_session_config_entry("session.save_model_format", "ORT")
        compact = mode == "compact" and part in COMPACT
        data = compact_source(source, part) if compact else str(source)
        session = rt.InferenceSession(data, options, providers=["CPUExecutionProvider"])
        del session, data
        if compact and output.stat().st_size > COMPACT[part][1]:
            raise ValueError("UNCOMPACTED_MODEL")


if __name__ == "__main__":
    convert(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
