import { Trigger } from "./model.js";

export class TriggerRuntime {
  constructor({ onLog = () => {}, maxDepth = 24 } = {}) {
    this.triggers = new Map();
    this.actions = new Map();
    this.onLog = onLog;
    this.maxDepth = maxDepth;
  }

  register(trigger) {
    if (!(trigger instanceof Trigger)) throw new TypeError("Ожидался Trigger");
    if (!trigger.id) throw new Error("ID триггера должен быть назначен через put().");
    if (this.triggers.has(String(trigger.id))) throw new Error(`ID «${trigger.id}» уже занят.`);
    this.triggers.set(String(trigger.id), trigger);
  }

  registerAction(id, callback) {
    if (!id || typeof callback !== "function") throw new TypeError("Нужны ID и функция действия.");
    this.actions.set(String(id), callback);
  }

  emit(message, details = {}) {
    this.onLog({ time: new Date().toLocaleTimeString(), message, ...details });
  }

  activate(id, context = {}, state = { depth: 0, visited: new Set() }) {
    if (id == null || id === "") return false;
    const key = String(id);
    if (state.depth >= this.maxDepth || state.visited.has(key)) {
      this.emit(`Цикл/слишком длинная цепочка остановлена на «${key}».`);
      return false;
    }

    const nextState = { depth: state.depth + 1, visited: new Set(state.visited).add(key) };
    let fired = false;
    const trigger = this.triggers.get(key);
    if (trigger) {
      fired = true;
      this.emit(`Активирован триггер ${key}.`);
      if (trigger.triggerId && trigger.triggerId !== key) {
        this.activate(trigger.triggerId, { ...context, sourceTrigger: key }, nextState);
      }
    }

    const action = this.actions.get(key);
    if (action) {
      fired = true;
      this.emit(`Вызвано действие ${key}.`);
      action(context);
    }
    return fired;
  }

  touch(objectId) {
    let matched = false;
    for (const t of this.triggers.values()) {
      const c = t.conditions.touch;
      if (c.enabled && c.putId === String(objectId)) {
        matched = true;
        this.emit(`Touch: касание объекта ${objectId}.`);
        this.activate(t.triggerId, { event: "touch", objectId });
      }
    }
    if (!matched) this.emit(`Touch: для объекта ${objectId} нет активного правила.`);
    return matched;
  }

  action(sourceId) {
    let matched = false;
    for (const t of this.triggers.values()) {
      const c = t.conditions.action;
      if (c.enabled && c.put1 === String(sourceId)) {
        matched = true;
        this.emit(`Action: Put 1 (${c.put1}) → Put 2 (${c.put2}).`);
        this.activate(c.put2, { event: "action", sourceId, sourceTrigger: t.id });
      }
    }
    if (!matched) this.emit(`Action: источник ${sourceId} не подключён.`);
    return matched;
  }

  press(objectId) {
    let matched = false;
    for (const t of this.triggers.values()) {
      const c = t.conditions.press;
      if (c.enabled && c.putId === String(objectId)) {
        matched = true;
        this.emit(`Press: нажатие на ${objectId}.`);
        this.activate(t.triggerId, { event: "press", objectId });
      }
    }
    if (!matched) this.emit(`Press: для объекта ${objectId} нет активного правила.`);
    return matched;
  }
}
