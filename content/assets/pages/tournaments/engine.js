export const scores = [0, 1, 3];
const opposite = { 0: 3, 1: 1, 3: 0 };

export function initialBoard(task) {
  return Array.from({ length: task.size }, (_, i) =>
    Array.from({ length: task.size }, (_, j) => task.start?.[i][j] ?? null)
  );
}

export function standings(board) {
  const teams = board.map(row => {
    const [losses, draws, wins] = scores.map(value => row.filter(x => x === value).length);
    return { wins, draws, losses, points: 3 * wins + draws };
  });
  for (const team of teams) {
    team.rank = 1 + teams.filter(other => other.points > team.points).length;
  }
  return teams;
}

// Enumerate games, not cells. A filled half of a pair fixes the other half.
export function visitCompletions(board, visit) {
  const table = board.map(row => row.slice());
  const open = [];
  for (let i = 0; i < table.length; i++) {
    for (let j = i + 1; j < table.length; j++) {
      const first = table[i][j];
      const second = table[j][i];
      if (first === null && second === null) open.push([i, j]);
      else if (first === null) table[i][j] = opposite[second];
      else if (second === null) table[j][i] = opposite[first];
      else if (second !== opposite[first]) return;
    }
  }

  function play(index) {
    if (index === open.length) return visit(table, standings(table));
    const [i, j] = open[index];
    for (const value of scores) {
      table[i][j] = value;
      table[j][i] = opposite[value];
      if (play(index + 1)) return true;
    }
    return false;
  }
  play(0);
}

export function check(task, board, answers = []) {
  const conflicts = [];
  const empty = [];
  for (let i = 0; i < board.length; i++) {
    for (let j = 0; j < board.length; j++) {
      if (i === j) continue;
      const value = board[i][j];
      if (value === null) empty.push([i, j]);
      else if (i < j && board[j][i] !== null && opposite[value] !== board[j][i]) {
        conflicts.push([i, j]);
      }
    }
  }
  const result = { conflicts, empty, broken: [], questions: [], possible: false, solved: false, joint: false };
  if (conflicts.length) return result;

  // Keep the distinct sets of conditions that can hold at the same time.
  const combinations = new Set();
  const all = (1 << task.rules.length) - 1;
  let possible = 0;
  visitCompletions(board, (table, teams) => {
    let mask = 0;
    task.rules.forEach((rule, index) => {
      if (rule.test(teams, table)) mask |= 1 << index;
    });
    combinations.add(mask);
    possible |= mask;
    result.possible = mask === all;
    return result.possible;
  });
  let broken = all & ~possible;
  if (!result.possible && !broken) {
    // Every condition works alone. Remove unrelated ones until only a conflict remains.
    result.joint = true;
    broken = all;
    const masks = Array.from(combinations);
    task.rules.forEach((_, index) => {
      const subset = broken & ~(1 << index);
      if (!masks.some(mask => (mask & subset) === subset)) broken = subset;
    });
  }
  task.rules.forEach((_, index) => {
    if (broken & (1 << index)) result.broken.push(index);
  });
  if (empty.length || !result.possible) return result;
  const teams = standings(board);
  task.questions?.forEach((q, i) => {
    if (answers[i] !== q.answer(teams, board)) result.questions.push(i);
  });
  result.solved = !result.questions.length;
  return result;
}
