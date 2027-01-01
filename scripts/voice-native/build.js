'use strict';

// Offline operator tool. Build outside releases, never on bot startup.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const inputs = {
  'duration_predictor.int8.onnx': 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db',
  'text_encoder.int8.onnx': 'c7befd5ea8c3119769e8a6c1486c4edc6a3bc8365c67621c881bbb774b9902ff',
  'unicode_indexer.bin': '8402ca48e5189a8950138580b0fff64db6f072f24ac07cd54ba8b2fbb9883b30',
  'vector_estimator.int8.onnx': '20cd86fa5c6effedfda0e7cffe5b0569ca401c440a0c3a1d72bf39286c0db3fd',
  'vocoder.int8.onnx': 'e923d60f53f95eb1ce235f1dc33ec56d9c057823c96fa6f8acf98f32b0da6152',
  'voice.bin': '67d5209b0ee8ce6c74105ffbe12fe6a7628aea3b4ba2fcb308a4a67938a93ce8'
};
const bundle = 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11';
const runtime = 'onnxruntime-linux-x64-1.32.0';
const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function build(root) {
  const models = path.join(root, bundle);
  const sdk = path.join(root, runtime);
  const target = path.join(root, 'eco-build');
  assert.equal(sha(path.join(root, 'ort-linux.tgz')), 'bb169b7e374731730d2ae406fb39de7be4b315f413a9132efe896261c31bb503');
  for (const [file, digest] of Object.entries(inputs)) assert.equal(sha(path.join(models, file)), digest);
  const license = path.join(root, 'MODEL_LICENSE');
  assert.match(fs.readFileSync(license, 'utf8'), /Use-based restrictions/);
  fs.mkdirSync(target, { mode: 0o755 }); // Never overwrite a previous build.
  const copy = (from, to) => fs.copyFileSync(from, path.join(target, to), fs.constants.COPYFILE_EXCL);
  for (const file of ['voice.bin', 'unicode_indexer.bin', 'README.md', 'LICENSE']) copy(path.join(models, file), file);
  copy(license, 'MODEL_LICENSE');
  copy(path.join(sdk, 'lib/libonnxruntime.so.1.32.0'), 'libonnxruntime.so.1.32.0');
  copy(path.join(sdk, 'LICENSE'), 'ORT-LICENSE');
  copy(path.join(sdk, 'ThirdPartyNotices.txt'), 'ThirdPartyNotices.txt');

  const options = { cwd: root, timeout: 180000, windowsHide: true, stdio: 'ignore' };
  const python = process.env.HENGS_BUILD_PYTHON || 'python3';
  execFileSync(python, ['-I', '-B', '-c', `
from pathlib import Path
import sys
import onnxruntime as rt
if rt.__version__ != "1.32.0":
    raise ValueError()
for part in ("duration_predictor", "text_encoder", "vector_estimator", "vocoder"):
    options = rt.SessionOptions()
    options.intra_op_num_threads = 1
    options.graph_optimization_level = rt.GraphOptimizationLevel.ORT_ENABLE_EXTENDED
    options.optimized_model_filepath = str(Path(sys.argv[2], part + ".ort"))
    options.add_session_config_entry("session.save_model_format", "ORT")
    session = rt.InferenceSession(str(Path(sys.argv[1], part + ".int8.onnx")), options,
                                  providers=["CPUExecutionProvider"])
    del session
`, models, target], options);
  const zig = process.env.HENGS_BUILD_ZIG || 'zig';
  assert.equal(execFileSync(zig, ['version'], { ...options, stdio: 'pipe', encoding: 'utf8' }).trim(), '0.14.1');
  execFileSync(zig, ['cc', '-target', 'x86_64-linux-gnu.2.31', '-std=c11', '-O2', '-Wall', '-Wextra',
    '-Werror', '-s', '-I', path.join(sdk, 'include'), path.join(__dirname, 'voice-eco.c'),
    '-o', path.join(target, 'voice-eco'), '-ldl', '-lm'], options);
  fs.writeFileSync(path.join(target, 'MODEL_CHANGES.txt'),
    'Supertonic 3 INT8 from ' + bundle + '. Converted to memory-mapped ORT 1.32.0. No retraining.\n');
  const lines = fs.readdirSync(target).sort().map(name => sha(path.join(target, name)) + '  ' + name);
  fs.writeFileSync(path.join(target, 'SHA256SUMS'), lines.join('\n') + '\n');
}

if (require.main === module) {
  if (process.argv.length !== 3 || process.argv[2] !== '--build') {
    console.log('node scripts/voice-native/build.js --build');
  } else {
    try {
      build(path.resolve(__dirname, '../../.cloud/evals/local-id-tts'));
      console.log('LAB ECO_BUILD_OK');
    } catch {
      console.error('LAB ECO_BUILD_FAILED');
      process.exitCode = 1;
    }
  }
}
