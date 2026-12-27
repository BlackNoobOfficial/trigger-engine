export const STORAGE_KEY = "creators-trigger-project-v3";
export const SCHEMA_VERSION = 1;

export class Trigger {
  constructor({ id = null, triggerId = null, conditions } = {}) {
    this.kind = "trigger";
    this.id = id;
    this.triggerId = triggerId;
    this.conditions = {
      touch: { enabled: false, putId: null, ...(conditions?.touch ?? {}) },
      action: { enabled: false, put1: null, put2: null, ...(conditions?.action ?? {}) },
      press: { enabled: false, putId: null, ...(conditions?.press ?? {}) }
    };
  }
}

/** Назначение ID и соединений выполняется операцией put(). */
export function put(target, field, value) {
  if (!target || target.kind !== "trigger" || !target.conditions) {
    throw new TypeError("put(): target должен быть объектом Trigger");
  }
  const normalized = value == null || value === "" ? null : String(value).trim();
  const setters = {
    id: () => target.id = normalized,
    triggerId: () => target.triggerId = normalized,
    touch: () => target.conditions.touch.putId = normalized,
    action1: () => target.conditions.action.put1 = normalized,
    action2: () => target.conditions.action.put2 = normalized,
    press: () => target.conditions.press.putId = normalized
  };
  if (!setters[field]) throw new Error(`Неизвестное поле put: ${field}`);
  setters[field]();
  return target;
}

export function validateProject(project) {
  const errors = [];
  if (!project || !Array.isArray(project.triggers)) return ["Файл проекта повреждён: нет списка triggers."];
  const ids = new Set();
  for (const [i, t] of project.triggers.entries()) {
    if (!t.id) errors.push(`Триггер №${i + 1}: не назначен ID.`);
    else if (ids.has(String(t.id))) errors.push(`Повторяется ID «${t.id}».`);
    else ids.add(String(t.id));
    if (!t.conditions?.touch || !t.conditions?.action || !t.conditions?.press) {
      errors.push(`Триггер ${t.id ?? i + 1}: отсутствуют настройки событий.`);
    }
  }
  return errors;
}

export function serializeProject(triggers) {
  return {
    schemaVersion: SCHEMA_VERSION,
    kind: "creators-trigger-project",
    savedAt: new Date().toISOString(),
    triggers: triggers.map(t => ({
      kind: "trigger", id: t.id, triggerId: t.triggerId,
      conditions: structuredClone(t.conditions)
    }))
  };
}

export function deserializeProject(data) {
  if (data?.kind !== "creators-trigger-project" || !Array.isArray(data.triggers)) {
    throw new Error("Это не файл проекта Creators Trigger.");
  }
  const triggers = data.triggers.map(raw => new Trigger(raw));
  const errors = validateProject({ triggers });
  if (errors.length) throw new Error(errors.join("\\n"));
  return triggers;
}
