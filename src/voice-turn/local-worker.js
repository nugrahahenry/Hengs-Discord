'use strict';

// This entry point runs only in the disposable child, never in the gateway process.
const path = require('node:path');
const fs = require('node:fs');

const bundle = 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11';
const files = {
  durationPredictor: 'duration_predictor.int8.onnx', textEncoder: 'text_encoder.int8.onnx',
  vectorEstimator: 'vector_estimator.int8.onnx', vocoder: 'vocoder.int8.onnx',
  ttsJson: 'tts.json', unicodeIndexer: 'unicode_indexer.bin', voiceStyle: 'voice.bin',
};

function installation(root) {
  const runtime = path.join(root, 'node_modules', 'sherpa-onnx-node');
  const pkg = JSON.parse(fs.readFileSync(path.join(runtime, 'package.json'), 'utf8'));
  if (pkg.name !== 'sherpa-onnx-node' || pkg.version !== '2.0.4') throw Error('LOCAL_RUNTIME');
  const supertonic = {};
  for (const [key, name] of Object.entries(files)) {
    const file = path.join(root, bundle, name);
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || !stat.size) throw Error('LOCAL_MODEL');
    supertonic[key] = file;
  }
  return { runtime, supertonic };
}

if (require.main === module && process.send) {
  const { runtime, supertonic } = installation(process.cwd());
  const { OfflineTts } = require(runtime);
  const engine = new OfflineTts({
    model: { supertonic, numThreads: 1, debug: 0, provider: 'cpu' }, maxNumSentences: 1,
  });
  process.on('disconnect', () => process.exit(0));
  process.on('message', text => {
    if (typeof text !== 'string' || !text.trim() || text.length > 240) process.exit(1);
    const audio = engine.generate({
      text, generationConfig: { sid: 8, speed: 1.09, numSteps: 5, extra: { lang: 'id' } },
    });
    if (audio.sampleRate !== 44100 || !(audio.samples instanceof Float32Array)
        || !audio.samples.length || audio.samples.length > 15 * 44100) process.exit(1);
    process.send(audio.samples);
  });
}

module.exports = { installation };
