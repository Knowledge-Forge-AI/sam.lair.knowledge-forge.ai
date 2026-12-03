import { StudyEditor, type StudyEditorCheck } from "@knowledge-forge-ai/study-components/editor";
import { createStudyRuntimeEditorAdapterFactory } from "@knowledge-forge-ai/study-components/runtime-adapter";
import { STUDY_RUNTIME_ASSET_PATHS } from "@knowledge-forge-ai/study-components/runtime-protocol";

export const SEDGEWICK_RUNNER_ORIGIN = "https://study-runner.knowledge-forge.ai";

const execution = createStudyRuntimeEditorAdapterFactory({
  parentOrigin: "https://sam.lair.knowledge-forge.ai",
  runnerOrigin: SEDGEWICK_RUNNER_ORIGIN,
  assets: STUDY_RUNTIME_ASSET_PATHS,
  limits: {
    maxSourceBytes: 64 * 1024,
    maxInputBytes: 8 * 1024,
    maxOutputBytes: 64 * 1024,
    maxInitMs: 45_000,
    maxProgramMs: 3_000,
  },
});

function isJavaInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value)
    && value >= -(2 ** 31) && value <= 2 ** 31 - 1;
}

const checks: readonly StudyEditorCheck[] = [{
  id: "sedgewick-first-match-linear-reference",
  label: "Matches a left-to-right scan",
  check: ({ input, value }) => {
    if (typeof input !== "object" || input === null || Array.isArray(input)
      || !("key" in input) || !("values" in input) || Object.keys(input).length !== 2) return false;
    const { key, values } = input;
    if (!isJavaInt(key) || !Array.isArray(values) || values.length < 1
      || values.length > 128 || !values.every(isJavaInt)) return false;
    if (values.some((item, index) => index > 0 && item < values[index - 1])) return false;
    return value === values.indexOf(key);
  },
}];

async function loadPythonLanguage(language: "python" | "javascript" | "typescript") {
  if (language !== "python") throw new Error("This lesson supports Python syntax.");
  const { python } = await import("@codemirror/lang-python");
  return python();
}

export function SedgewickFirstMatchInteractive({ source }: { readonly source: string }) {
  return (
    <section className="study-editor-slot study-editor-gate" aria-labelledby="sedgewick-python-editor">
      <h2 id="sedgewick-python-editor">Try first-match search in Python</h2>
      <p>Use a JSON object with a key and an ascending list of 1 to 128 signed 32-bit integers. The result is a zero-based index or −1. Python loads when you press Run.</p>
      <StudyEditor
        source={source}
        input={{ key: 4, values: [1, 4, 4, 4, 9] }}
        language="python"
        loadLanguage={loadPythonLanguage}
        execution={execution}
        pythonEntry={{ entry: "bounded_first_match", revision: "7ade7f51594a3002124cc71a52b06b52a5837fcc" }}
        checks={checks}
        title="Sedgewick first-match Python editor"
      />
    </section>
  );
}
