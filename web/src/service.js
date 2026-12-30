import { createClient } from "@supabase/supabase-js";
import { messages, outputs } from "./core";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } =
  import.meta.env;
export const db = url && key ? createClient(url, key) : null;
export async function ask(mode, input, session) {
  if (session) {
    const r = await fetch("/api/coach", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + session.access_token,
      },
      body: JSON.stringify({ mode, input }),
    });
    if (!r.ok)
      throw Error(
        "Cloud coach unavailable. Check your session or retry later.",
      );
    return outputs[mode].parse(await r.json());
  }
  if (
    !localStorage.getItem("coach-model") &&
    !confirm(
      "Download the local Qwen model from Hugging Face (about 500 MB)? CPU generation can take several minutes. Your text stays on this device.",
    )
  )
    throw Error("Local model download cancelled.");
  try {
    const { local } = await import("./model");
    const raw = await local(messages(mode, input));
    localStorage.setItem("coach-model", "yes");
    return outputs[mode].parse(
      mode === "chat"
        ? raw
        : JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)),
    );
  } catch {
    throw Error(
      "Local AI could not load or returned an invalid answer. Check your network and memory, then retry with shorter text.",
    );
  }
}
export async function extract(file) {
  if (file.size > 5000000) throw Error("Choose a file smaller than 5 MB.");
  if (/\.txt$/i.test(file.name)) return file.text();
  if (!/\.pdf$/i.test(file.name)) throw Error("Use PDF or TXT.");
  try {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ).default;
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
    });
    const doc = await task.promise;
    try {
      if (doc.numPages > 12) throw Error();
      let value = "";
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        value +=
          (await page.getTextContent()).items.map((i) => i.str).join(" ") +
          "\n";
      }
      if (value.trim().length < 40) throw Error();
      return value;
    } finally {
      await task.destroy();
    }
  } catch {
    throw Error(
      "Use an unlocked, text-based PDF of up to 12 pages, or paste your résumé.",
    );
  }
}
