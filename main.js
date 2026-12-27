import { Trigger, put, serializeProject, deserializeProject, validateProject, STORAGE_KEY } from "./model.js";
import { TriggerRuntime } from "./runtime.js";
import "./style.css";

const $ = (s, root = document) => root.querySelector(s);
const app = $("#app");
let triggers = [];
let selectedId = null;
let logs = [];
let runtime;

function log(entry) {
  logs.unshift(entry);
  logs = logs.slice(0, 60);
  renderLog();
}
function escapeHtml(v) {
  return String(v ?? "—").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function selected() { return triggers.find(t => t.id === selectedId) ?? null; }
function makeRuntime() {
  runtime = new TriggerRuntime({ onLog: log });
  for (const t of triggers) runtime.register(t);
  runtime.registerAction("move_demo", () => runtime.emit("Демо-действие MOVE выполнено."));
  runtime.registerAction("weapon_demo", () => runtime.emit("Демо-действие WEAPON выполнено."));
  runtime.registerAction("door_demo", () => runtime.emit("Демо-действие DOOR выполнено."));
}
function newTrigger() {
  let n = 1;
  while (triggers.some(t => t.id === `trigger_${n}`)) n++;
  const t = new Trigger();
  put(t, "id", `trigger_${n}`);
  put(t, "triggerId", "move_demo");
  put(t, "touch", "block_demo");
  put(t, "action1", "signal_demo");
  put(t, "action2", "move_demo");
  put(t, "press", "weapon_demo");
  t.conditions.touch.enabled = true;
  t.conditions.action.enabled = true;
  t.conditions.press.enabled = true;
  triggers.push(t);
  selectedId = t.id;
  makeRuntime();
  saveLocal();
  render();
}
function saveLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeProject(triggers)));
    $("#save-status") && ($("#save-status").textContent = "Сохранено в браузере");
  } catch (e) {
    $("#save-status") && ($("#save-status").textContent = "Не удалось сохранить");
  }
}
function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    triggers = deserializeProject(JSON.parse(raw));
    selectedId = triggers[0]?.id ?? null;
    return true;
  } catch (e) {
    console.warn("Не удалось загрузить локальный проект:", e);
    return false;
  }
}
function downloadProject() {
  const errors = validateProject({ triggers });
  if (errors.length) return alert(errors.join("\\n"));
  const blob = new Blob([JSON.stringify(serializeProject(triggers), null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "creators-trigger-project.json"; a.click();
  URL.revokeObjectURL(url);
  log({time:new Date().toLocaleTimeString(),message:"Проект экспортирован в JSON."});
}
function importProject(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      triggers = deserializeProject(JSON.parse(reader.result));
      selectedId = triggers[0]?.id ?? null;
      makeRuntime(); saveLocal(); render();
      log({time:new Date().toLocaleTimeString(),message:"Проект успешно импортирован."});
    } catch (e) { alert(`Не удалось импортировать проект:\\n${e.message}`); }
  };
  reader.readAsText(file);
}
function removeSelected() {
  if (!selected()) return;
  if (!confirm(`Удалить ${selectedId}?`)) return;
  triggers = triggers.filter(t => t.id !== selectedId);
  selectedId = triggers[0]?.id ?? null;
  makeRuntime(); saveLocal(); render();
}
function renderLog() {
  const node = $("#log-list");
  if (!node) return;
  node.innerHTML = logs.length ? logs.map(e => `<div class="log-row"><time>${escapeHtml(e.time)}</time><span>${escapeHtml(e.message)}</span></div>`).join("") : `<p class="muted">Событий пока нет.</p>`;
}
function inspector(t) {
  if (!t) return `<div class="empty"><div class="empty-icon">◇</div><h3>Предмет не выбран</h3><p>Создай триггер, чтобы настроить события.</p></div>`;
  const toggle = (key, title, description) => `<section class="event-card"><div class="event-head"><div><b class="event-title">${title}</b><p>${description}</p></div><label class="switch"><input type="checkbox" data-enable="${key}" ${t.conditions[key].enabled?"checked":""}><span></span></label></div></section>`;
  return `<div class="readonly-grid"><label>ID предмета<output>${escapeHtml(t.id)}</output></label><label>ID триггера<output>${escapeHtml(t.triggerId)}</output></label></div>
    <div class="rule-title"><div><small>EVENT CONFIGURATION</small><h3>Триггеры</h3></div><span class="tag">3 типа</span></div>
    ${toggle("touch",'<img class="event-icon" src="/assets/creators/touch.png" alt="">Касание · Touch',"Срабатывает при касании объекта с заданным ID.")}
    <div class="put-line"><span>PUT ID</span><code>${escapeHtml(t.conditions.touch.putId)}</code></div>
    ${toggle("action",'<img class="event-icon" src="/assets/creators/action.png" alt="">Действие · Action',"Сигнал от источника Put 1 направляется в цель Put 2.")}
    <div class="readonly-grid compact"><label>Пут 1 · Источник<output>${escapeHtml(t.conditions.action.put1)}</output></label><label>Пут 2 · Цель<output>${escapeHtml(t.conditions.action.put2)}</output></label></div>
    ${toggle("press",'<img class="event-icon" src="/assets/creators/press.png" alt="">Нажатие · Press/Click',"Срабатывает при нажатии на экран или игровой объект.")}
    <div class="put-line"><span>PUT ID</span><code>${escapeHtml(t.conditions.press.putId)}</code></div>
    <div class="notice">ID и соединения отображаются здесь только для чтения. Назначай их через операцию <code>put()</code> в исходном коде или при создании/настройке объекта редактором.</div>
    <button id="delete-trigger" class="danger">Удалить триггер</button>`;
}
function render() {
  app.innerHTML = `<header><div><div class="eyebrow">GAME EDITOR / CREATOR OBJECTS</div><h1>Креаторы</h1><p class="subtitle">Редактор событийных блоков</p></div>
    <div class="toolbar"><span id="save-status">Автосохранение включено</span><button id="import-btn" class="secondary">Импорт</button><button id="export-btn" class="secondary">Экспорт JSON</button><button id="add-btn" class="primary">＋ Новый триггер</button><input id="file-input" type="file" accept=".json,application/json" hidden></div></header>
    <main><aside class="panel sidebar"><div class="panel-title"><span>БИБЛИОТЕКА</span></div><div class="category-label">CREATORS</div><div class="library-item"><img class="library-sprite" src="/assets/creators/trigger-idle.png" alt=""><div><b>Триггер</b><small>Событийный объект</small></div></div><div class="panel-title list-title"><span>ЭЛЕМЕНТЫ ПРОЕКТА</span><span>${triggers.length}</span></div>
    <div id="trigger-list">${triggers.map(t=>`<button class="trigger-row ${t.id===selectedId?"selected":""}" data-select="${escapeHtml(t.id)}"><img src="/assets/creators/trigger-idle.png" alt="">${escapeHtml(t.id)}</button>`).join("")}</div></aside>
    <section class="panel inspector"><div class="topline"><div><div class="eyebrow">INSPECTOR</div><h2>Настройки предмета</h2></div><span class="tag">CREATOR</span></div>${inspector(selected())}</section>
    <aside class="panel runtime"><div class="topline"><div><div class="eyebrow">EVENT TESTER</div><h2>Проверка событий</h2></div><span class="live">● LIVE</span></div>
    <p class="muted">Тестовые сигналы для проверки логики проекта.</p>
    <button class="test-btn" data-test="touch"><span class="test-label"><img src="/assets/creators/touch.png" alt="">Касание · Touch</span><code>block_demo</code></button>
    <button class="test-btn" data-test="action"><span class="test-label"><img src="/assets/creators/action.png" alt="">Действие · Action</span><code>signal_demo</code></button>
    <button class="test-btn" data-test="press"><span class="test-label"><img src="/assets/creators/press.png" alt="">Нажатие · Press</span><code>weapon_demo</code></button>
    <div class="log-heading"><h3>Журнал событий</h3><button id="clear-log" class="text-btn">Очистить</button></div><div id="log-list"></div></aside></main>
    <footer><span>CREATORS TRIGGER ENGINE · v4.0</span><span>Проект автоматически сохраняется в этом браузере</span></footer>`;
  $("#add-btn").onclick = newTrigger;
  $("#export-btn").onclick = downloadProject;
  $("#import-btn").onclick = () => $("#file-input").click();
  $("#file-input").onchange = e => { if(e.target.files[0]) importProject(e.target.files[0]); e.target.value=""; };
  $("#trigger-list").querySelectorAll("[data-select]").forEach(b=>b.onclick=()=>{selectedId=b.dataset.select;render();});
  $("#delete-trigger")?.addEventListener("click", removeSelected);
  app.querySelectorAll("[data-enable]").forEach(input=>input.onchange=()=>{
    const t=selected(); if(!t)return;
    t.conditions[input.dataset.enable].enabled=input.checked;
    saveLocal();
  });
  app.querySelectorAll("[data-test]").forEach(b=>b.onclick=()=>{
    const type=b.dataset.test;
    if(type==="touch") runtime.touch("block_demo");
    if(type==="action") runtime.action("signal_demo");
    if(type==="press") runtime.press("weapon_demo");
  });
  $("#clear-log").onclick=()=>{logs=[];renderLog();};
  renderLog();
}

if (!loadLocal()) {
  const demo = new Trigger();
  put(demo,"id","trigger_1"); put(demo,"triggerId","move_demo");
  put(demo,"touch","block_demo"); put(demo,"action1","signal_demo");
  put(demo,"action2","move_demo"); put(demo,"press","weapon_demo");
  demo.conditions.touch.enabled=true; demo.conditions.action.enabled=true; demo.conditions.press.enabled=true;
  triggers=[demo]; selectedId=demo.id;
}
makeRuntime();
render();
saveLocal();
