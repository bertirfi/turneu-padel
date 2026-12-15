// Verificarea formatelor de 4 si 6 echipe (cel mai bun din 3 seturi): node test-sets.js
const assert = require("assert");
const T = require("./public/tournament");

const names = (s, slots) => slots.map((x) => T.teamOf(s, x).name);
const play = (m, ...sets) => T.applySets(m, [sets[0] || null, sets[1] || null, sets[2] || null]);
const find = (s, g, h, a) => s.matches[g].find((m) => m.home === h && m.away === a);

// --- Regulile unui meci
const ok = (...sets) => assert.strictEqual(T.setsError([sets[0] || null, sets[1] || null, sets[2] || null]), null, JSON.stringify(sets));
const bad = (re, ...sets) => assert.match(String(T.setsError([sets[0] || null, sets[1] || null, sets[2] || null])), re, JSON.stringify(sets));
ok(); ok([6, 0]); ok([6, 4], [7, 5]); ok([7, 6], [6, 7], [10, 8]); ok([6, 1], [1, 6], [13, 11]); ok([6, 1], [1, 6], [0, 10]);
for (const st of [[6, 5], [6, 6], [5, 3], [7, 4], [8, 6], [7, 7], [0, 0]]) bad(/Setul 1/, st);
for (const tb of [[10, 9], [9, 7], [12, 9], [11, 8], [10, 10]]) bad(/Maxi tie-break/, [6, 1], [1, 6], tb);
bad(/doar la 1–1/, [6, 1], [6, 2], [10, 5]); // 2-0: nu se joaca maxi tie-break
bad(/doar la 1–1/, [6, 1], null, [10, 5]);
bad(/mai întâi setul 1/, null, [6, 1]);
const m = {};
play(m, [6, 4]); assert.deepStrictEqual([m.s1, m.s2, T.played(m), T.started(m)], [null, null, false, true]);
play(m, [6, 4], [3, 6]); assert.ok(!T.played(m)); // 1-1: meciul nu e decis
play(m, [6, 4], [3, 6], [8, 10]); assert.deepStrictEqual([m.s1, m.s2], [1, 2]);
assert.deepStrictEqual([T.setsText(m, 0), T.setsText(m, 1)], ["6–4, 3–6, 8–10", "4–6, 6–3, 10–8"]);

// ===================== 6 ECHIPE =====================
const s = T.defaultState(6);
assert.strictEqual(T.validateState(s), null);
assert.deepStrictEqual(T.GROUPS.map((g) => [s.teams[g].length, s.matches[g].length]), [[3, 3], [3, 3]]);
assert.strictEqual(T.totalMatches(s), 11);
assert.strictEqual(T.remainingMatches(s).length, 11);
for (const g of T.GROUPS) {
  s.teams[g].forEach((t, i) => (t.name = `${g}${i + 1}`));
  assert.deepStrictEqual(s.matches[g].map((x) => [x.home, x.away].sort().join("-")).sort(), ["0-1", "0-2", "1-2"]);
}

// Grupa A: A1 2V, A2 1V, A3 0V. Punctele din maxi tie-break nu intra in game-averaj.
play(find(s, "A", 0, 1), [6, 4], [3, 6], [10, 2]); // A1 bate A2: game-uri 9-10, desi maxi TB e 10-2
let rows = T.standings(s, "A");
assert.deepStrictEqual(rows.map((r) => [r.idx, r.wins, r.gamesWon, r.gamesLost, r.diff]), [[0, 1, 9, 10, -1], [1, 0, 10, 9, 1], [2, 0, 0, 0, 0]]);
assert.deepStrictEqual([rows[0].setsWon, rows[0].setsLost], [2, 1]);
play(find(s, "A", 1, 2), [6, 2]); // set 1 introdus, meci in desfasurare: clasamentul nu se schimba
assert.deepStrictEqual(T.standings(s, "A").map((r) => [r.idx, r.played]), [[0, 1], [1, 1], [2, 0]]);
assert.strictEqual(T.validateState(s), null);
play(find(s, "A", 1, 2), [6, 2], [6, 3]);
play(find(s, "A", 0, 2), [7, 5], [6, 0]);
assert.deepStrictEqual(T.standings(s, "A").map((r) => r.idx), [0, 1, 2]);
assert.ok(T.groupFinal(s, "A"));

// Grupa B: cate o victorie fiecare, departajare pe game-averaj.
play(find(s, "B", 0, 1), [6, 0], [6, 0]); // B1 +12
play(find(s, "B", 1, 2), [7, 6], [7, 6]); // B2 +2
play(find(s, "B", 0, 2), [4, 6], [4, 6]); // B3 +4
rows = T.standings(s, "B");
assert.deepStrictEqual(rows.map((r) => [r.idx, r.wins, r.diff]), [[0, 1, 8], [2, 1, 2], [1, 1, -10]]);
assert.ok(T.groupFinal(s, "B"));

// Calificari: SF1 1A-2B, SF2 1B-2A, consolare 3A-3B
let br = T.bracket(s);
assert.deepStrictEqual([br.semis.length, br.finals.map((f) => f.key), br.total], [2, ["final", "third", "fifth"], 5]);
assert.deepStrictEqual(names(s, br.semis[0].slots), ["A1", "B3"]);
assert.deepStrictEqual(names(s, br.semis[1].slots), ["B1", "A2"]);
assert.deepStrictEqual(names(s, br.finals[2].slots), ["A3", "B2"]);
assert.ok(br.finals[2].ready && br.finals[2].fromGroups && !br.finals[0].ready);
play(s.semis[0], [6, 4], [6, 7], [7, 10]); // B3 in finala
play(s.semis[1], [6, 3], [6, 3]); // B1 in finala
br = T.bracket(s);
assert.deepStrictEqual(names(s, br.finals[0].slots), ["B3", "B1"]);
assert.deepStrictEqual(names(s, br.finals[1].slots), ["A1", "A2"]);
play(s.final, [2, 6], [6, 4], [12, 10]); // B3 campioana
play(s.third, [1, 6], [2, 6]); // A2 locul 3
assert.strictEqual(T.bracket(s).finalStandings, null);
play(s.fifth, [6, 4]); // meci neterminat
assert.strictEqual(T.bracket(s).finalStandings, null);
play(s.fifth, [6, 4], [7, 5]); // A3 locul 5
br = T.bracket(s);
assert.deepStrictEqual(br.finalStandings.map((r) => r.place), [1, 2, 3, 4, 5, 6]);
assert.deepStrictEqual(names(s, br.finalStandings.map((r) => r.slot)), ["B3", "B1", "A2", "A1", "A3", "B2"]);
assert.deepStrictEqual([br.finalStandings[0].score, br.finalStandings[0].detail, br.finalStandings[1].detail], ["2–1", "2–6, 6–4, 12–10", "6–2, 4–6, 10–12"]);
assert.strictEqual(T.remainingMatches(s).length, 0);
assert.strictEqual(T.validateState(s), null);
// corectarea unei semifinale recalculeaza tot
play(s.semis[0], [6, 4], [6, 1]);
assert.deepStrictEqual(names(s, T.bracket(s).finals[0].slots), ["A1", "B1"]);

// Egalitate circulara perfecta: nici meciul direct nu decide -> EGAL, ordine manuala
const c = T.defaultState(6);
play(find(c, "A", 0, 1), [6, 4], [6, 4]); play(find(c, "A", 1, 2), [6, 4], [6, 4]); play(find(c, "A", 0, 2), [4, 6], [4, 6]);
assert.ok(T.standings(c, "A").every((r) => r.tied && r.h2h === 1));
assert.ok(!T.groupFinal(c, "A"));
c.manualOrder.A = [2, 0, 1];
assert.strictEqual(T.validateState(c), null);
assert.deepStrictEqual(T.standings(c, "A").map((r) => r.idx), [2, 0, 1]);

// Serverul respinge un rezultat care nu corespunde seturilor
const x = T.defaultState(6);
x.final = { s1: 2, s2: 0, sets: [[6, 1], null, null] };
assert.match(T.validateState(x), /nu corespunde seturilor/);
x.final = { s1: 6, s2: 4 };
assert.match(T.validateState(x), /Seturi invalide/);

// ===================== 4 ECHIPE =====================
const q = T.defaultState(4);
assert.strictEqual(T.validateState(q), null);
assert.deepStrictEqual([q.teams.A.length, q.teams.B.length, q.matches.A.length, q.matches.B.length], [4, 0, 6, 0]);
assert.deepStrictEqual([T.totalMatches(q), T.remainingMatches(q).length], [6, 6]);
assert.deepStrictEqual(q.teams.A.map((t) => t.name), ["Echipa 1", "Echipa 2", "Echipa 3", "Echipa 4"]);
for (let t = 0; t < 4; t++) assert.strictEqual(q.matches.A.filter((y) => y.home === t || y.away === t).length, 3);
// T1 si T2 termina cu 2 victorii si acelasi game-averaj; T2 a castigat meciul direct -> T2 pe locul 1
play(find(q, "A", 0, 1), [4, 6], [4, 6]); // T2 bate T1: T1 -4, T2 +4
play(find(q, "A", 0, 2), [6, 2], [6, 2]); // T1 +8
play(find(q, "A", 0, 3), [6, 4], [6, 4]); // T1 +4  => T1 total +8
play(find(q, "A", 1, 2), [6, 0], [6, 2]); // T2 +10
play(find(q, "A", 1, 3), [3, 6], [3, 6]); // T2 -6  => T2 total +8
br = T.bracket(q);
assert.deepStrictEqual([br.league, br.finalStandings, br.champion, br.doneCount, br.total], [true, null, null, 5, 6]);
play(find(q, "A", 2, 3), [6, 4], [6, 4]); // T3 bate T4
rows = T.standings(q, "A");
assert.deepStrictEqual(rows.slice(0, 2).map((r) => [r.idx, r.wins, r.diff, r.h2h, r.tied]), [[1, 2, 8, 1, false], [0, 2, 8, 0, false]]);
br = T.bracket(q);
assert.deepStrictEqual(br.finalStandings.map((r) => [r.place, r.slot.idx]), rows.map((r, i) => [i + 1, r.idx]));
assert.deepStrictEqual([br.champion.idx, br.semis.length, br.finals.length, T.remainingMatches(q).length], [1, 0, 0, 0]);
assert.strictEqual(T.validateState(q), null);

// ===================== SCHIMBAREA FORMATULUI =====================
for (const from of [4, 6, 8, 10]) for (const to of [4, 6, 8, 10]) {
  const a = T.defaultState(from);
  for (const g of T.GROUPS) a.teams[g].forEach((t, i) => (t.name = `${g}-${i}`));
  const b = T.withFormat(a, to);
  assert.strictEqual(T.validateState(b), null, `${from} -> ${to}`);
  const kept = T.GROUPS.flatMap((g) => b.teams[g]).filter((t) => /^[AB]-/.test(t.name)).length;
  assert.ok(to < from || kept === from, `${from} -> ${to} pierde echipe desi au loc`);
  assert.strictEqual(T.teamsLostBy(a, to).length, from - kept);
}

console.log("OK: formatele de 4 si 6 echipe - toate verificarile au trecut (6, respectiv 11 meciuri)");
