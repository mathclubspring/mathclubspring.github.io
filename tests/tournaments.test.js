import test from "node:test";
import assert from "node:assert/strict";
import { tasks } from "../content/assets/pages/tournaments/tasks.js";
import { check, initialBoard, visitCompletions } from "../content/assets/pages/tournaments/engine.js";

test("accepts every valid table, including ties and the seven solutions of 2020", () => {
  for (const task of tasks.filter(t => !t.start)) {
    let count = 0;
    visitCompletions(initialBoard(task), (board, teams) => {
      if (!task.rules.every(rule => rule.test(teams, board))) return;
      assert.equal(check(task, board).solved, true);
      if (task.year === 2017) assert.deepEqual(teams.map(t => t.rank), [4, 2, 2, 1]);
      count++;
    });
    assert.equal(count, task.year === 2020 ? 7 : 1, String(task.year));
  }
});

test("distinguishes missing cells, incompatible pairs and impossible conditions", () => {
  const task = tasks.find(t => t.year === 2015);
  const board = initialBoard(task);
  board[0][1] = 3;
  assert.equal(check(task, board).empty.length, 11);
  assert.equal(check(task, board).possible, true);
  board[1][0] = 1;
  board[2][3] = board[3][2] = 0;
  assert.deepEqual(check(task, board).conflicts, [[0, 1], [2, 3]]);
  board[1][0] = 0;
  board[2][3] = 3;
  board[0][2] = 0;
  assert.deepEqual(check(task, board).broken, [0]);
  board[2][1] = 3;
  assert.deepEqual(check(task, board).broken, [0, 2]);
});

test("finds a joint contradiction even if each condition alone is still possible", () => {
  const task = tasks.find(t => t.year === 2016);
  const board = initialBoard(task);
  board[0][2] = 1;
  const result = check(task, board);
  assert.equal(result.joint, true);
  assert.deepEqual(result.broken, [0, 1]);
});

test("accepts either one-cell repair with the corresponding answers only", () => {
  const task = tasks.find(t => t.year === 2014);
  const board = initialBoard(task);
  assert.deepEqual(check(task, board).conflicts, [[0, 3]]);
  board[0][3] = 0;
  assert.equal(check(task, board, ["Никто", "Груша", "2"]).solved, true);
  board[0][3] = 3;
  board[3][0] = 0;
  assert.deepEqual(check(task, board, ["Никто", "Груша", "2"]).questions, [0, 1]);
  assert.equal(check(task, board, ["Вишня", "Никто", "2"]).solved, true);
});
