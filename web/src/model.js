import { env, pipeline } from "@huggingface/transformers";
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
let generator, embed;
export async function local(messages) {
  generator ??= await pipeline(
    "text-generation",
    "onnx-community/Qwen2.5-0.5B-Instruct",
    { dtype: "q4", device: "wasm" },
  );
  const result = await generator(messages, {
    max_new_tokens: 280,
    do_sample: false,
    return_full_text: false,
  });
  return result[0].generated_text.at(-1).content;
}
export async function similarity(resume, job) {
  embed ??= await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
    dtype: "q8",
  });
  const chunks = (s) => s.match(/[\s\S]{1,600}/g);
  const vectors = async (s) =>
    (await embed(chunks(s), { pooling: "mean", normalize: true })).tolist();
  const a = await vectors(resume),
    b = await vectors(job);
  return Math.min(
    100,
    Math.round(
      (100 *
        b.reduce(
          (sum, y) =>
            sum +
            Math.max(
              0,
              ...a.map((x) => x.reduce((v, w, i) => v + w * y[i], 0)),
            ),
          0,
        )) /
        b.length,
    ),
  );
}
