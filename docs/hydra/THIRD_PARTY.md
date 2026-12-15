# Third-party speech components

## Nemotron 3.5 ASR Streaming 0.6B

- Upstream model: NVIDIA Nemotron 3.5 ASR Streaming 0.6B.
- Exported model: `csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-1120ms-int8-2026-06-11`.
- Revision: `cba1c96ca5ef0e8393b50584ae153a79145dc492`.
- Licence: OpenMDW-1.1. Model card: https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b
- Licence text: https://github.com/OpenMDW/OpenMDW/blob/main/1.1/LICENSE.OpenMDW-1.1

Pinned files:

| File | SHA-256 |
| --- | --- |
| encoder.int8.onnx | 2fff2166acaa535bd969fb223c1f0783d71029f143cb298bc54c2afe85abf772 |
| decoder.int8.onnx | 19f9c98fc6d0a2c33a65a43b36fdb2e914c26c0aa9764be3aebc502a1e982fb0 |
| joiner.int8.onnx | 4101c7c679a0bc30483794b27a059e34e79232aa2068d78d51231a22c8b0d7ce |
| tokens.txt | 729cc103155bafa785f9cd45746cd41cabe97eab7182fc04d594129587958f8a |
| silero_vad.onnx | 9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6 |

## sherpa-onnx

- Runtime version: 2.0.1.
- Packages: `sherpa-onnx-node` and `sherpa-onnx-win-x64` from the npm registry.
- Licence: Apache-2.0. Source: https://github.com/k2-fsa/sherpa-onnx

The model and runtime are downloaded during CI and packaged in the installer. They are not committed to git.
