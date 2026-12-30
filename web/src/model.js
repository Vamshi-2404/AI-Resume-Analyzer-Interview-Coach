import { env, pipeline } from "@huggingface/transformers";
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
let embed;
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
