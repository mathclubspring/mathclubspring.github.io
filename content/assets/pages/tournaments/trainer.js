import { names, tasks } from "./tasks.js";
import { initialBoard, check, standings, scores } from "./engine.js";

const get = id => document.getElementById(id);
const root = get("tournament");
const picker = get("task");
const board = get("board");
const feedback = get("feedback");
const states = tasks.map(task => ({
  board: initialBoard(task), answers: [], history: [], hints: 0, solved: false
}));
let task, state, current, selected;
let cells = [];

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function selectCell(i, j) {
  selected?.classList.remove("selected");
  selected = cells[i][j];
  selected.classList.add("selected");
  get("guide").textContent = "Очки команды «" + names[i] + "» против «" + names[j] + "»";
}

function move(i, j, key) {
  const [di, dj] = { ArrowLeft: [0,-1], ArrowRight: [0,1], ArrowUp: [-1,0], ArrowDown: [1,0] }[key];
  do {
    i = (i + di + task.size) % task.size;
    j = (j + dj + task.size) % task.size;
  } while (i === j);
  cells[i][j].focus();
}

function inputCell(i, j) {
  const input = document.createElement("input");
  input.type = "text";
  input.inputMode = "none";
  input.autocomplete = "off";
  input.setAttribute("aria-label", names[i] + " против команды «" + names[j] + "»");
  input.dataset.row = i;
  input.dataset.col = j;
  input.addEventListener("focus", () => selectCell(i, j));
  input.addEventListener("click", () => selectCell(i, j));
  input.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.startsWith("Arrow")) {
      event.preventDefault();
      move(i, j, event.key);
    } else if (["Backspace", "Delete", "0", "1", "3"].includes(event.key)) {
      event.preventDefault();
      enter(event.key.length === 1 ? event.key : "");
    } else if (event.key.length === 1) {
      event.preventDefault();
      feedback.textContent = "За матч можно получить только 0, 1 или 3 очка.";
    }
  });
  input.addEventListener("input", () => {
    selectCell(i, j);
    const value = input.value;
    input.value = state.board[i][j] ?? "";
    if (/^[013]?$/.test(value)) enter(value);
    else feedback.textContent = "Введи одно число — 0, 1 или 3.";
  });
  return input;
}

function drawTable() {
  board.replaceChildren();
  const teams = names.slice(0, task.size);
  const header = board.createTHead().insertRow();
  for (const name of ["Команда", ...teams, "Очки"]) {
    const th = element("th", teams.includes(name) ? name[0] : name);
    th.scope = "col";
    th.title = name;
    header.append(th);
  }
  const body = board.createTBody();
  cells = teams.map((name, i) => {
    const row = body.insertRow();
    const label = element("th", name);
    label.scope = "row";
    row.append(label);
    const inputs = teams.map((_, j) => {
      const td = row.insertCell();
      if (i === j) {
        td.className = "diagonal";
        td.textContent = "—";
        return null;
      }
      const input = inputCell(i, j);
      td.append(input);
      return input;
    });
    row.insertCell().className = "points";
    return inputs;
  });
  selected = null;
  get("guide").textContent = "Выбери клетку и нажми число.";
}

function updateBoard() {
  const totals = standings(state.board);
  cells.forEach((row, i) => {
    row.forEach((input, j) => {
      if (!input) return;
      input.value = state.board[i][j] ?? "";
      input.dataset.value = input.value;
    });
    const full = state.board[i].filter(x => x !== null).length === task.size - 1;
    board.tBodies[0].rows[i].lastChild.textContent = full ? totals[i].points : "·";
  });
  get("undo").disabled = !state.history.length;
}

function clearFeedback() {
  feedback.replaceChildren();
  feedback.className = "";
  get("continue").hidden = true;
  root.querySelectorAll(".wrong, .blank").forEach(node => {
    node.classList.remove("wrong", "blank");
    node.removeAttribute("aria-invalid");
  });
}

function updateProgress() {
  get("progress").textContent = "Решено " + states.filter(s => s.solved).length + " из " + tasks.length;
  for (const [i, option] of Array.from(picker.options).entries()) {
    option.text = (states[i].solved ? "✓ " : "") + "№" + tasks[i].number + " · " + tasks[i].year + " год";
  }
}

function changed() {
  clearFeedback();
  state.solved = false;
  updateBoard();
  updateProgress();
}

function enter(text) {
  if (!selected) {
    feedback.textContent = "Сначала выбери клетку в таблице.";
    return;
  }
  const i = Number(selected.dataset.row);
  const j = Number(selected.dataset.col);
  const value = text === "" ? null : Number(text);
  if (value !== null && !scores.includes(value)) return;
  if (state.board[i][j] === value) return;
  state.history.push({ i, j, before: state.board[i][j] });
  state.board[i][j] = value;
  changed();
}

function showHints() {
  const opened = task.hints.slice(0, state.hints);
  get("hints").replaceChildren(...opened.map(h => element("p", h.question)));
  get("hint").textContent = opened.length === task.hints.length
    ? "Скрыть подсказки" : opened.length ? "Ещё подсказка" : "Подсказка";
  board.querySelectorAll(".hinted").forEach(input => input.classList.remove("hinted"));
  if (opened.length) {
    const [i, j] = opened.at(-1).pair;
    cells[i][j].classList.add("hinted");
    cells[j][i].classList.add("hinted");
  }
}

function drawQuestions() {
  get("questions").replaceChildren();
  task.questions?.forEach((q, i) => {
    const label = element("label", q.text);
    const select = document.createElement("select");
    select.add(new Option("Выбери ответ", ""));
    q.options.forEach(answer => select.add(new Option(answer, answer)));
    select.value = state.answers[i] ?? "";
    select.addEventListener("change", () => {
      state.answers[i] = select.value;
      changed();
    });
    label.append(select);
    get("questions").append(label);
  });
}

function mark(node, style = "wrong") {
  node.classList.add(style);
  node.setAttribute("aria-invalid", "true");
}

function validate() {
  clearFeedback();
  const result = check(task, state.board, state.answers);
  state.solved = result.solved;
  updateProgress();
  feedback.className = result.solved ? "success" : "error";
  const messages = [];
  if (result.conflicts.length) {
    for (const [i, j] of result.conflicts) {
      mark(cells[i][j]);
      mark(cells[j][i]);
      messages.push(names[i] + " — " + names[j] + ". Проверь обе клетки.");
    }
    messages.push("В одной игре возможны только пары 3 и 0, 0 и 3 или 1 и 1.");
  } else {
    result.broken.forEach(index => mark(get("rules").children[index]));
    if (result.broken.length) {
      messages.push(result.joint
        ? "При таких результатах выделенные условия нельзя выполнить одновременно."
        : "Проверь выделенные условия.");
      if (task.start) {
        cells.forEach((row, i) => row.forEach((input, j) => {
          if (input && state.board[i][j] !== task.start[i][j]) mark(input);
        }));
      }
    }
    if (result.empty.length) {
      result.empty.forEach(([i, j]) => mark(cells[i][j], "blank"));
      messages.push("Заполни пустые клетки. Осталось " + result.empty.length + ".");
    }
    for (const index of result.questions) mark(get("questions").children[index]);
    if (result.questions.length) messages.push("Таблица верна. Проверь ответы на выделенные вопросы.");
  }
  if (result.solved) {
    messages.push("Верно! Все условия выполнены.");
    const teams = standings(state.board);
    const order = teams.map((_, i) => i).sort((a, b) => teams[b].points - teams[a].points);
    messages.push(order.map(i => teams[i].rank + ". " + names[i] + " (" + teams[i].points + ")").join(" · "));
    get("continue").hidden = current === tasks.length - 1;
  }
  feedback.replaceChildren(...messages.map(text => element("p", text)));
}

function openTask() {
  const index = tasks.findIndex(t => "#" + t.year === location.hash);
  current = Math.max(0, index);
  task = tasks[current];
  state = states[current];
  picker.selectedIndex = current;
  get("prev").disabled = current === 0;
  get("next").disabled = current === tasks.length - 1;
  get("note").hidden = !task.note;
  get("note").textContent = task.note ?? "";
  get("rules").replaceChildren(...task.rules.map(rule => element("li", rule.text)));
  drawTable();
  drawQuestions();
  updateBoard();
  showHints();
  clearFeedback();
  updateProgress();
  if (state.solved) validate();
}

function go(index) {
  if (!tasks[index]) return;
  location.hash = tasks[index].year;
  if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
}

tasks.forEach(task => picker.add(new Option("", task.year)));
picker.addEventListener("change", () => go(picker.selectedIndex));
get("prev").onclick = () => go(current - 1);
get("next").onclick = get("continue").onclick = () => go(current + 1);
get("hint").onclick = () => {
  state.hints = (state.hints + 1) % (task.hints.length + 1);
  showHints();
};
get("check").onclick = validate;
get("undo").onclick = () => {
  const { i, j, before } = state.history.pop();
  state.board[i][j] = before;
  selectCell(i, j);
  changed();
};
get("reset").onclick = () => {
  state.board = initialBoard(task);
  state.answers = [];
  state.history = [];
  state.hints = 0;
  state.solved = false;
  openTask();
};
root.querySelectorAll("[data-score]").forEach(button => {
  button.onclick = () => enter(button.dataset.score);
});
window.addEventListener("hashchange", openTask);
root.hidden = false;
openTask();
