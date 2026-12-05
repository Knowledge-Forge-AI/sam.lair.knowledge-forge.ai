import { useMemo } from "react";
import { StudyEditor, type StudyEditorCheck } from "@knowledge-forge-ai/study-components/editor";
import type { StudyEditorExecutionAdapterFactory } from "@knowledge-forge-ai/study-components/editor-execution";
import { createStudyRuntimeEditorAdapterFactory } from "@knowledge-forge-ai/study-components/runtime-adapter";
import { STUDY_RUNTIME_ASSET_PATHS } from "@knowledge-forge-ai/study-components/runtime-protocol";

export const SEDGEWICK_RUNNER_ORIGIN = "https://study-runner.knowledge-forge.ai";

const runtime = createStudyRuntimeEditorAdapterFactory({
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

function validateInput(input: unknown):
  { readonly valid: true; readonly key: number; readonly values: number[] }
  | { readonly valid: false; readonly message: string } {
  if (typeof input !== "object" || input === null || Array.isArray(input)
    || !("key" in input) || !("values" in input) || Object.keys(input).length !== 2) {
    return { valid: false, message: "Provide an object with key and values fields." };
  }
  const { key, values } = input;
  if (!Array.isArray(values) || values.length < 1 || values.length > 128) {
    return { valid: false, message: "Provide a nonempty list of at most 128 values." };
  }
  if (!isJavaInt(key) || !values.every(isJavaInt)) {
    return { valid: false, message: "The key and every value must be signed 32-bit integers." };
  }
  if (values.some((item, index) => index > 0 && item < values[index - 1])) {
    return { valid: false, message: "Sort the values in ascending order before searching." };
  }
  return { valid: true, key, values };
}

const checks: readonly StudyEditorCheck[] = [{
  id: "sedgewick-first-match-linear-reference",
  label: "Matches a left-to-right scan",
  check: ({ input, value }) => {
    const validated = validateInput(input);
    return validated.valid && value === validated.values.indexOf(validated.key);
  },
}];

function executionForStarter(source: string): StudyEditorExecutionAdapterFactory {
  return {
    createController(request, observers) {
      if (request.source !== source) return runtime.createController(request, observers);
      const validated = validateInput(request.input);
      if (validated.valid) return runtime.createController(request, observers);

      // Report a lesson-owned input error without starting the Python worker.
      const { runToken, sourceRevision, inputRevision } = request;
      let stopped = false;
      const stop = () => { stopped = true; };
      return {
        stop,
        dispose: stop,
        async start() {
          const identity = { runToken, sourceRevision, inputRevision, stdout: "" };
          return stopped
            ? { ...identity, kind: "stopped", stderr: "" }
            : { ...identity, kind: "error", code: "INVALID_INPUT", stderr: validated.message };
        },
      };
    },
  };
}

async function loadPythonLanguage(language: "python" | "javascript" | "typescript") {
  if (language !== "python") throw new Error("This lesson supports Python syntax.");
  const { python } = await import("@codemirror/lang-python");
  return python();
}

export function SedgewickFirstMatchInteractive({ source }: { readonly source: string }) {
  const execution = useMemo(() => executionForStarter(source), [source]);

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
