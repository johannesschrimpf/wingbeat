/** What went wrong, in a form that can be shown in any language. */
import type { Status } from "./api";
import { fill, texts } from "./language";

export interface Problem {
  /** In English, for problems that have no text in `texts/`. */
  message: string;
  /** Name of the text in `texts/`, under `problems`. */
  code?: string | null;
  values?: Record<string, string | number>;
}

export function explain({ message, code, values = {} }: Problem): string {
  if (!code || !Object.hasOwn(texts.problems, code)) return message;
  const names: Record<string, string> = texts.settingNames;
  const { setting } = values;
  try {
    return fill(texts.problems[code as keyof typeof texts.problems], {
      ...values,
      ...(setting !== undefined && { setting: names[setting] ?? setting }),
    });
  } catch {
    return message; // The program does not send the value that the text needs.
  }
}

/** Why the sound card or the simulator does not deliver a signal. */
export function inputProblem({ message, message_code, message_values }: Status): string {
  const reason = explain({ message: message ?? "", code: message_code, values: message_values });
  return `${reason} ${texts.common.tryingAgain}`;
}
