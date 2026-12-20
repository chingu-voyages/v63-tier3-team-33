import { hasErrors } from "../auth/rules.ts";
import {
  EVENT_SETTINGS_MESSAGES,
  readEventSettingsForm,
  validateEventSettings,
  type EventSettingsErrors,
  type EventSettingsInput,
} from "./event-settings-rules.ts";

export type EventSettingsState = {
  errors?: EventSettingsErrors;
  message?: string;
  values?: EventSettingsInput;
};

export async function processEventSettings(
  formData: FormData,
  save: (values: EventSettingsInput) => Promise<{ ok: boolean }>,
): Promise<{ ok: true } | { ok: false; state: EventSettingsState }> {
  const values = readEventSettingsForm(formData);
  const errors = validateEventSettings(values);
  if (hasErrors(errors)) return { ok: false, state: { errors, values } };
  if (!(await save(values)).ok) {
    return { ok: false, state: { message: EVENT_SETTINGS_MESSAGES.saveFailed, values } };
  }
  return { ok: true };
}
