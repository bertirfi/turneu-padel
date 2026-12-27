// Verificarea formatului simplificat de 8 echipe (4 meciuri de clasament, scor 0-20): node test-8s.js
const assert = require("assert");
const T = require("./public/tournament");
const names = (s, slots) => slots.map((x) => T.teamOf(s, x).name);

const s = T.defaultState("8s");
assert.strictEqual(T.validateState(s), null);
assert.strictEqual(s.format, "8s");
// Grupele sunt identice cu cele din formatul actual de 8 echipe.
const std = T.defaultState(8);
assert.deepStrictEqual([s.teams, s.matches], [std.teams, std.matches]);
assert.deepStrictEqual([T.totalMatches(s), T.totalMatches(std)], [16, 20]);
assert.strictEqual(T.remainingMatches(s).length, 16);
for (const g of T.GROUPS) s.teams[g].forEach((t, i) => (t.name = `${g}${i + 1}`));

// Scoruri: orice intreg 0-20, fara egalitate, in grupe si in faza finala.
const tryScore = (a, b) => [(x, m) => (x.matches.A[0] = { ...x.matches.A[0], ...m }), (x, m) => (x.seventh = m)].map((put) => {
  const x = T.defaultState("8s"); put(x, { s1: a, s2: b }); return T.validateState(x);
});
for (const [a, b] of [[7, 3], [8, 6], [10, 8], [12, 10], [15, 14], [20, 18], [0, 20], [1, 0]]) assert.deepStrictEqual(tryScore(a, b), [null, null], `${a}-${b}`);
for (const [a, b] of [[21, 3], [3, 21], [99, 0]]) for (const e of tryScore(a, b)) assert.match(e, /între 0 și 20/);
for (const [a, b] of [[-1, 3], [7.5, 3]]) for (const e of tryScore(a, b)) assert.match(e, /Scor invalid/);
for (const e of tryScore(10, 10)) assert.match(e, /egalitate/);
for (const e of tryScore(10, null)) assert.match(e, /ambele echipe/);

// Grupa A: A1 3V, A2 2V, A3 1V, A4 0V. Grupa B: B1, B2, B3 cu cate 2 victorii, departajate de game-averaj.
const set = (g, h, a, s1, s2) => Object.assign(s.matches[g].find((m) => m.home === h && m.away === a), { s1, s2 });
set("A", 0, 1, 12, 10); set("A", 0, 2, 8, 6); set("A", 0, 3, 20, 18); set("A", 1, 2, 15, 14); set("A", 1, 3, 10, 8);
assert.ok(T.bracket(s).finals.every((m) => !m.ready)); // grupa neterminata: niciun meci final
set("A", 2, 3, 7, 3);
set("B", 0, 1, 12, 10); set("B", 1, 2, 20, 5); set("B", 0, 2, 6, 9); set("B", 0, 3, 11, 4); set("B", 1, 3, 9, 8); set("B", 2, 3, 13, 12);
assert.deepStrictEqual(T.standings(s, "A").map((r) => r.team.name), ["A1", "A2", "A3", "A4"]);
assert.deepStrictEqual(T.standings(s, "B").map((r) => [r.team.name, r.wins, r.diff]), [["B2", 2, 14], ["B1", 2, 6], ["B3", 2, -11], ["B4", 0, -9]]);
// Acelasi algoritm ca in formatul actual: aceleasi scoruri dau acelasi clasament.
for (const g of T.GROUPS) assert.deepStrictEqual(T.standings(s, g), T.standings({ ...s, format: 8 }, g));

// Cele 4 meciuri de clasament, toate gata simultan; fara semifinale.
let br = T.bracket(s);
assert.deepStrictEqual([br.league, br.semis.length, br.finals.length, br.total], [false, 0, 4, 4]);
assert.deepStrictEqual(br.finals.map((m) => [m.places, m.ready, ...names(s, m.slots)]), [
  ["Locurile 1–2", true, "A1", "B2"],
  ["Locurile 3–4", true, "A2", "B1"],
  ["Locurile 5–6", true, "A3", "B3"],
  ["Locurile 7–8", true, "A4", "B4"],
]);
// Rezultatele pot fi introduse in orice ordine.
s.seventh = { s1: 20, s2: 19 }; s.third = { s1: 8, s2: 11 }; s.final = { s1: 14, s2: 16 };
br = T.bracket(s);
assert.deepStrictEqual([br.finalStandings, br.doneCount, T.remainingMatches(s).length], [null, 3, 1]);
s.fifth = { s1: 9, s2: 7 };
br = T.bracket(s);
assert.strictEqual(T.validateState(s), null);
assert.deepStrictEqual(br.finalStandings.map((r) => r.place), [1, 2, 3, 4, 5, 6, 7, 8]);
assert.deepStrictEqual(names(s, br.finalStandings.map((r) => r.slot)), ["B2", "A1", "B1", "A2", "A3", "B3", "A4", "B4"]);
assert.deepStrictEqual([br.finalStandings[0].score, br.finalStandings[1].score], ["16–14", "14–16"]);
assert.strictEqual(T.teamOf(s, br.champion).name, "B2");
// Corectarea unui scor recalculeaza clasamentul, stergerea lui il ascunde.
s.final = { s1: 17, s2: 16 };
assert.deepStrictEqual(names(s, T.bracket(s).finalStandings.slice(0, 2).map((r) => r.slot)), ["A1", "B2"]);
s.final = { s1: null, s2: null };
assert.strictEqual(T.bracket(s).finalStandings, null);

// Egalitate completa in grupa: meciurile asteapta ordinea manuala, ca in formatul actual.
const c = T.defaultState("8s");
for (const g of T.GROUPS) c.matches[g].forEach((m) => Object.assign(m, { s1: 12, s2: 10 }));
Object.assign(c.matches.A.find((m) => m.home === 0 && m.away === 2), { s1: 10, s2: 12 }); // A1, A2, A3 cu 2V si +2
assert.ok(!T.groupFinal(c, "A") && T.bracket(c).finals.every((m) => !m.ready));
c.manualOrder.A = [2, 0, 1, 3];
assert.ok(T.groupFinal(c, "A"));
assert.strictEqual(T.validateState(c), null);

// Terenuri: grupa A pe 1-2, grupa B pe 3-4; fiecare runda umple terenurile grupei, fara echipe care joaca simultan.
const k = T.defaultState("8s");
const program = () => T.GROUPS.map((g) => k.matches[g].map((_, i) => T.courtOf(k, g, i)));
assert.deepStrictEqual(program(), [[1, 2, 1, 2, 1, 2], [3, 4, 3, 4, 3, 4]]);
for (const g of T.GROUPS) for (let i = 0; i < 6; i += 2) {
  const pair = k.matches[g].slice(i, i + 2);
  assert.strictEqual(new Set(pair.flatMap((m) => [m.home, m.away])).size, 4, `grupa ${g}, runda ${i / 2 + 1}`);
}
const finalCourts = (x) => T.bracket(x).finals.map((m) => [m.places, m.court]);
const expected = [["Locurile 1–2", 1], ["Locurile 3–4", 2], ["Locurile 5–6", 3], ["Locurile 7–8", 4]];
assert.deepStrictEqual(finalCourts(k), expected); // cunoscute inainte de terminarea grupelor
assert.deepStrictEqual(finalCourts(s), expected); // si neschimbate dupa introducerea scorurilor
for (const g of T.GROUPS) k.matches[g].forEach((m) => Object.assign(m, { s1: 15, s2: 14 }));
assert.deepStrictEqual(program(), [[1, 2, 1, 2, 1, 2], [3, 4, 3, 4, 3, 4]]);
assert.deepStrictEqual(T.remainingMatches(T.defaultState("8s")).map((m) => m.court), [1, 2, 1, 2, 1, 2, 3, 4, 3, 4, 3, 4, 1, 2, 3, 4]);
// Celelalte formate urmeaza aceeasi regula: programul complet de terenuri (grupe, semifinale, meciuri finale).
const courtPlan = {
  4: [1, 2, 1, 2, 1, 2],
  6: [1, 1, 1, 3, 3, 3, /* semifinale */ 1, 2, /* finala, 3-4, 5-6 */ 1, 2, 3],
  8: [1, 2, 1, 2, 1, 2, 3, 4, 3, 4, 3, 4, /* semifinale */ 1, 2, 3, 4, /* finale */ 1, 2, 3, 4],
  10: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4, /* semifinale */ 1, 2, 3, 4, /* finale + 9-10 */ 1, 2, 3, 4, 4],
};
for (const f of [4, 6, 8, 10]) {
  const x = T.defaultState(f);
  assert.deepStrictEqual(T.remainingMatches(x).map((m) => m.court), courtPlan[f], `terenuri, formatul ${f}`);
  // Doua meciuri din aceeasi runda (terenuri diferite ale grupei) nu au echipe comune.
  for (const g of T.groupsOf(x)) for (let i = 0; i + 1 < x.matches[g].length; i += 2) {
    if (T.courtOf(x, g, i) === T.courtOf(x, g, i + 1)) continue;
    const pair = x.matches[g].slice(i, i + 2);
    assert.strictEqual(new Set(pair.flatMap((m) => [m.home, m.away])).size, 4, `formatul ${f}, grupa ${g}, runda ${i / 2 + 1}`);
  }
}

// Trecerea intre formatul actual si cel simplificat pastreaza toate echipele.
for (const [from, to] of [[8, "8s"], ["8s", 8], ["8s", 10], ["8s", 4], [4, "8s"], [6, "8s"], [10, "8s"]]) {
  const x = T.withFormat(T.defaultState(from), to);
  assert.deepStrictEqual([x.format, T.validateState(x)], [to, null]);
}
assert.deepStrictEqual(T.withFormat(s, 8).teams, s.teams);
assert.deepStrictEqual(T.teamsLostBy(s, 8), []);
// Datele salvate trec neschimbate prin migrare.
assert.deepStrictEqual(T.migrate(JSON.parse(JSON.stringify(s))), s);

console.log("OK: formatul simplificat de 8 echipe - toate verificarile au trecut (16 meciuri, locurile 1-8)");
