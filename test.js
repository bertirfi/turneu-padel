// Verificare rapida a logicii turneului: node test.js
const assert = require("assert");
const T = require("./public/tournament");

const s = T.defaultState();
assert.strictEqual(T.validateState(s), null);

// Grupa A: A1 castiga tot, A2 locul 2, A3 si A4 la egalitate (0 victorii fiecare... facem 1-1)
const A = s.matches.A; // perechi: (0,1),(2,3),(0,2),(1,3),(0,3),(1,2)
A[0].s1 = 6; A[0].s2 = 3; // A1 > A2
A[1].s1 = 6; A[1].s2 = 4; // A3 > A4
A[2].s1 = 6; A[2].s2 = 2; // A1 > A3
A[3].s1 = 6; A[3].s2 = 1; // A2 > A4
A[4].s1 = 7; A[4].s2 = 5; // A1 > A4
A[5].s1 = 6; A[5].s2 = 4; // A2 > A3
let rows = T.standings(s, "A");
assert.deepStrictEqual(rows.map((r) => r.wins), [3, 2, 1, 0]);
assert.ok(T.groupFinal(s, "A"));
assert.strictEqual(rows[0].gamesWon, 19);

// Grupa B: B1, B2, B3 cu cate 2 victorii -> departajare pe game-averaj
const B = s.matches.B;
B[0].s1 = 6; B[0].s2 = 4; // B1 > B2
B[1].s1 = 6; B[1].s2 = 4; // B3 > B4
B[2].s1 = 4; B[2].s2 = 6; // B3 > B1
B[3].s1 = 6; B[3].s2 = 0; // B2 > B4
B[4].s1 = 6; B[4].s2 = 0; // B1 > B4
B[5].s1 = 6; B[5].s2 = 0; // B2 > B3
rows = T.standings(s, "B");
assert.deepStrictEqual(rows.map((r) => r.wins), [2, 2, 2, 0]);
// game-averaj: B1 = 16-10 = +6, B2 = 16-6 = +10, B3 = 12-14 = -2
assert.deepStrictEqual(rows.map((r) => [r.idx, r.diff]), [[1, 10], [0, 6], [2, -2], [3, -14]]);
assert.ok(rows.every((r) => !r.tied));
assert.ok(T.groupFinal(s, "B"));
let br = T.bracket(s);
assert.deepStrictEqual(br.semis[0].slots, [{ group: "A", idx: 0 }, { group: "B", idx: 0 }]);
assert.deepStrictEqual(br.semis[1].slots, [{ group: "B", idx: 1 }, { group: "A", idx: 1 }]);

// Egalitate si la victorii si la game-averaj: B1 si B2 -> ordine manuala obligatorie
B[0].s1 = 6; B[0].s2 = 2; // B1 > B2: B1 = 16-8 = +8, B2 = 14-6 = +8
rows = T.standings(s, "B");
assert.deepStrictEqual(rows.map((r) => r.diff), [8, 8, -2, -14]);
assert.ok(rows[0].tied && rows[1].tied && !rows[2].tied && !rows[3].tied);
assert.ok(!T.groupFinal(s, "B"));
assert.strictEqual(T.bracket(s).semis[0].slots[1], null);

// Ordine manuala: B2, B1, B3, B4
s.manualOrder.B = [1, 0, 2, 3];
assert.strictEqual(T.validateState(s), null);
rows = T.standings(s, "B");
assert.deepStrictEqual(rows.map((r) => r.idx), [1, 0, 2, 3]);
assert.ok(T.groupFinal(s, "B"));
br = T.bracket(s);
assert.deepStrictEqual(br.semis[0].slots, [{ group: "A", idx: 0 }, { group: "B", idx: 0 }]);
assert.deepStrictEqual(br.semis[1].slots, [{ group: "B", idx: 1 }, { group: "A", idx: 1 }]);

// Faza eliminatorie. Ordine grupe: A = A1,A2,A3,A4; B (manual) = B2,B1,B3,B4.
const slot = (group, idx) => ({ group, idx });
br = T.bracket(s);
assert.deepStrictEqual(br.semis[2].slots, [slot("A", 2), slot("B", 3)]); // 3A - 4B
assert.deepStrictEqual(br.semis[3].slots, [slot("B", 2), slot("A", 3)]); // 3B - 4A
s.semis[0] = { s1: 6, s2: 3 }; // A1 bate B1
s.semis[1] = { s1: 2, s2: 6 }; // A2 bate B2
s.semis[2] = { s1: 6, s2: 1 }; // A3 bate B4
s.semis[3] = { s1: 4, s2: 6 }; // A4 bate B3
br = T.bracket(s);
assert.deepStrictEqual(br.finals.map((f) => f.slots), [
  [slot("A", 0), slot("A", 1)], // finala
  [slot("B", 0), slot("B", 1)], // locurile 3-4
  [slot("A", 2), slot("A", 3)], // locurile 5-6
  [slot("B", 3), slot("B", 2)], // locurile 7-8
]);
assert.strictEqual(br.finalStandings, null);
s.final = { s1: 7, s2: 6 };
assert.deepStrictEqual(T.bracket(s).champion, slot("A", 0));
assert.strictEqual(T.bracket(s).finalStandings, null); // campioana e cunoscuta, clasamentul final inca nu
s.third = { s1: 3, s2: 6 };
s.fifth = { s1: 6, s2: 2 };
s.seventh = { s1: 6, s2: 0 };
assert.strictEqual(T.validateState(s), null);
br = T.bracket(s);
assert.deepStrictEqual(br.finalStandings.map((r) => r.slot), [
  slot("A", 0), slot("A", 1), slot("B", 1), slot("B", 0), slot("A", 2), slot("A", 3), slot("B", 3), slot("B", 2),
]);
assert.deepStrictEqual(br.finalStandings.map((r) => r.place), [1, 2, 3, 4, 5, 6, 7, 8]);
assert.deepStrictEqual([br.finalStandings[0].score, br.finalStandings[1].score], ["7–6", "6–7"]);
assert.strictEqual(T.remainingMatches(s).length, 0);

// Un scor eliminatoriu sters ascunde din nou clasamentul final; refacut, reapare.
s.fifth = { s1: null, s2: null };
assert.strictEqual(T.bracket(s).finalStandings, null);
assert.strictEqual(T.remainingMatches(s).length, 1);
s.fifth = { s1: 6, s2: 2 };

// Un scor modificat recalculeaza clasamentul: B1 castiga SF1 -> joaca finala in locul lui A1.
s.semis[0] = { s1: 3, s2: 6 };
br = T.bracket(s);
assert.deepStrictEqual(br.finalStandings.slice(0, 4).map((r) => r.slot), [slot("B", 0), slot("A", 1), slot("B", 1), slot("A", 0)]);

// Ordinea manuala nu poate rasturna criteriile automate (victorii, apoi game-averaj)
s.manualOrder.B = [3, 2, 1, 0];
assert.deepStrictEqual(T.standings(s, "B").map((r) => r.idx), [1, 0, 2, 3]);
// Fara ordine manuala, egalitatea din B blocheaza din nou tabloul si clasamentul final
s.manualOrder.B = null;
assert.strictEqual(T.bracket(s).finalStandings, null);

// Migrare din formatul vechi (2 semifinale + finala): scorurile se pastreaza
const old = T.defaultState();
old.version = 1; old.semis = [{ s1: 2, s2: 6 }, { s1: 6, s2: 4 }]; old.final = { s1: 6, s2: 4 };
delete old.third; delete old.fifth; delete old.seventh; delete old.tvView;
assert.ok(T.validateState(old));
const up = T.migrate(old);
assert.strictEqual(T.validateState(up), null);
assert.deepStrictEqual(up.semis, [{ s1: 2, s2: 6 }, { s1: 6, s2: 4 }, { s1: null, s2: null }, { s1: null, s2: null }]);
assert.deepStrictEqual([up.final, up.third, up.tvView], [{ s1: 6, s2: 4 }, { s1: null, s2: null }, "auto"]);

// Validare: set la egalitate respins
const bad = T.defaultState();
bad.matches.A[0] = { home: 0, away: 1, s1: 6, s2: 6 };
assert.ok(/egalitate/.test(T.validateState(bad)));

console.log("OK: toate verificarile au trecut");
