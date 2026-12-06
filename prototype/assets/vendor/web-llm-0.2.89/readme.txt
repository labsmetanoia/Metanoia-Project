WebLLM 0.2.89 (npm @mlc-ai/web-llm, https://github.com/mlc-ai/web-llm), Apache License 2.0 (license.txt).
web-llm.mjs is the package's lib/index.js, unchanged except for the source-map comment. It bundles
Apache TVM web runtime, web-tokenizers and XGrammar (Apache License 2.0) and loglevel (MIT).

The *-webgpu.wasm files are the compiled model libraries for Qwen3 1.7B published by the MLC project
(https://github.com/mlc-ai/binary-mlc-llm-libs, web-llm-models/v0_2_87/base), Apache License 2.0.
They are served from this site so that only the model weights come from Hugging Face.

Model weights (not stored here): https://huggingface.co/mlc-ai/Qwen3-1.7B-q4f16_1-MLC and
https://huggingface.co/mlc-ai/Qwen3-1.7B-q4f32_1-MLC, converted from Qwen3-1.7B by the Qwen team,
Apache License 2.0. They are downloaded by the member's browser, once, after the member agrees.

Used by js/mt-ai-worker.mjs. To upgrade, replace the folder with a new versioned one and update
the path in js/mt-ai-worker.mjs and js/mt-ai-local.js.
