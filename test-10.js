// Verificarea fluxului complet pentru formatul de 10 echipe: node test-10.js
// Numerele din comentarii corespund punctelor din lista de validare a cerintei.
const assert = require("assert");
const T = require("./public/tournament");

const slot = (group, idx) => ({ group, idx });
const names = (s, slots) => slots.map((x) => T.teamOf(s, x).name);

// --- (1, 2) exact 10 echipe, doua grupe de cate 5
const s = T.defaultState(10);
assert.strictEqual(s.format, 10);
assert.strictEqual(T.validateState(s), null);
assert.deepStrictEqual(T.GROUPS.map((g) => s.teams[g].length), [5, 5]);
for (const g of T.GROUPS) s.teams[g].forEach((t, i) => (t.name = `${g}${i + 1}`));
const nine = T.defaultState(10); nine.teams.A.pop();
assert.ok(/numar gresit de echipe/.test(T.validateState(nine)));
const eleven = T.defaultState(10); eleven.teams.B.push({ name: "X", p1: "a", p2: "b" });
assert.ok(/numar gresit de echipe/.test(T.validateState(eleven)));

// --- (3, 4, 5) 20 de meciuri in grupe, fiecare echipa joaca 4, fara duplicate si fara perechi omise
assert.strictEqual(s.matches.A.length + s.matches.B.length, 20);
for (const g of T.GROUPS) {
  const pairs = s.matches[g].map((m) => [m.home, m.away].sort().join("-"));
  assert.strictEqual(new Set(pairs).size, 10, "meciuri duplicate");
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) assert.ok(pairs.includes(`${a}-${b}`), `lipseste perechea ${a}-${b}`);
  for (let t = 0; t < 5; t++) assert.strictEqual(s.matches[g].filter((m) => m.home === t || m.away === t).length, 4);
  assert.ok(s.matches[g].every((m) => m.home !== m.away));
  // nicio echipa nu joaca doua meciuri la rand
  for (let i = 1; i < 10; i++) {
    const prev = s.matches[g][i - 1], cur = s.matches[g][i];
    assert.ok(![cur.home, cur.away].some((t) => t === prev.home || t === prev.away), "doua meciuri consecutive");
  }
}
assert.strictEqual(T.totalMatches(s), 29);
assert.strictEqual(T.remainingMatches(s).length, 29);

// --- (6) clasamentul se actualizeaza dupa fiecare rezultat
const setScore = (g, home, away, s1, s2) => {
  const m = s.matches[g].find((x) => x.home === home && x.away === away);
  assert.ok(m, `meci inexistent ${g} ${home}-${away}`);
  m.s1 = s1; m.s2 = s2;
};
setScore("A", 0, 1, 6, 4);
let rows = T.standings(s, "A");
assert.deepStrictEqual([rows[0].idx, rows[0].wins, rows[0].diff, rows[0].played], [0, 1, 2, 1]);
assert.deepStrictEqual([rows[4].idx, rows[4].losses, rows[4].diff], [1, 1, -2]);
assert.ok(!T.groupFinal(s, "A"));
assert.strictEqual(T.bracket(s).semis[0].slots[0], null); // tabloul asteapta finalul grupelor

// Grupa A: echipa cu indice mai mic castiga mereu 6-3 -> A1 (4V), A2 (3V), A3 (2V), A4 (1V), A5 (0V)
for (const m of s.matches.A) { m.s1 = 6; m.s2 = 3; }
rows = T.standings(s, "A");
assert.deepStrictEqual(rows.map((r) => [r.idx, r.wins, r.played]), [[0, 4, 4], [1, 3, 4], [2, 2, 4], [3, 1, 4], [4, 0, 4]]);
assert.deepStrictEqual(rows.map((r) => r.diff), [12, 6, 0, -6, -12]);
assert.ok(T.groupFinal(s, "A"));

// Grupa B: B1, B2, B3 cu cate 3 victorii -> departajare pe game-averaj (regula existenta, neschimbata)
setScore("B", 0, 1, 6, 4); // B1 > B2
setScore("B", 1, 2, 6, 0); // B2 > B3
setScore("B", 0, 2, 5, 7); // B3 > B1
setScore("B", 0, 3, 6, 1); setScore("B", 0, 4, 6, 1); // B1 bate B4, B5
setScore("B", 1, 3, 6, 2); setScore("B", 1, 4, 6, 2); // B2 bate B4, B5
setScore("B", 2, 3, 6, 3); setScore("B", 2, 4, 6, 3); // B3 bate B4, B5
setScore("B", 3, 4, 6, 4); // B4 > B5
rows = T.standings(s, "B");
assert.deepStrictEqual(rows.map((r) => r.wins), [3, 3, 3, 1, 0]);
// game-averaj: B1 = 23-13 = +10, B2 = 22-10 = +12, B3 = 19-17 = +2, B4 = 12-22 = -10, B5 = 10-24 = -14
assert.deepStrictEqual(rows.map((r) => [r.idx, r.diff]), [[1, 12], [0, 10], [2, 2], [3, -10], [4, -14]]);
assert.ok(T.groupFinal(s, "B"));
assert.strictEqual(T.validateState(s), null);

// --- (7, 8, 9, 10, 12) calificari si generarea celor 9 meciuri eliminatorii
let br = T.bracket(s);
assert.strictEqual(br.total, 9);
assert.strictEqual(br.semis.length + br.finals.length, 9);
assert.deepStrictEqual(names(s, br.semis[0].slots), ["A1", "B1"]); // 1A - 2B (B1 e locul 2 in grupa B)
assert.deepStrictEqual(names(s, br.semis[1].slots), ["B2", "A2"]); // 1B - 2A
assert.deepStrictEqual(names(s, br.semis[2].slots), ["A3", "B4"]); // 3A - 4B
assert.deepStrictEqual(names(s, br.semis[3].slots), ["B3", "A4"]); // 3B - 4A
const ninth = br.finals.find((f) => f.key === "ninth");
assert.ok(ninth && ninth.ready && ninth.fromGroups, "meciul 9-10 trebuie generat automat dupa grupe");
assert.deepStrictEqual(names(s, ninth.slots), ["A5", "B5"]); // 5A - 5B
assert.deepStrictEqual(br.finals.map((f) => f.key), ["final", "third", "fifth", "seventh", "ninth"]);
assert.strictEqual(T.remainingMatches(s).length, 9);
assert.ok(T.remainingMatches(s).some((m) => m.stage === "Meciul pentru locurile 9–10" && m.a.name === "A5" && m.b.name === "B5"));

// --- (11, 13) semifinale, finale, departajare -> clasament final 1-10
s.semis[0] = { s1: 6, s2: 2 }; // A1 bate B1
s.semis[1] = { s1: 7, s2: 6 }; // B2 bate A2 (tie-break: scor 7-6, introdus ca orice alt scor)
s.semis[2] = { s1: 4, s2: 6 }; // B4 bate A3
s.semis[3] = { s1: 6, s2: 1 }; // B3 bate A4
br = T.bracket(s);
assert.deepStrictEqual(br.finals.slice(0, 4).map((f) => names(s, f.slots)), [["A1", "B2"], ["B1", "A2"], ["B4", "B3"], ["A3", "A4"]]);
s.final = { s1: 6, s2: 4 };   // A1 campioana
s.third = { s1: 3, s2: 6 };   // A2 locul 3
s.fifth = { s1: 6, s2: 3 };   // B4 locul 5
s.seventh = { s1: 2, s2: 6 }; // A4 locul 7
br = T.bracket(s);
assert.deepStrictEqual(br.champion, slot("A", 0));
// Turneul NU e incheiat fara meciul de departajare: clasamentul final ramane ascuns (28 / 29 meciuri).
assert.strictEqual(br.finalStandings, null);
assert.deepStrictEqual([br.doneCount, br.total], [8, 9]);
assert.strictEqual(T.remainingMatches(s).length, 1);

s.ninth = { s1: 4, s2: 6 }; // B5 bate A5 -> B5 locul 9, A5 locul 10
assert.strictEqual(T.validateState(s), null);
br = T.bracket(s);
assert.strictEqual(T.remainingMatches(s).length, 0);
assert.deepStrictEqual(br.finalStandings.map((r) => r.place), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
assert.deepStrictEqual(names(s, br.finalStandings.map((r) => r.slot)), ["A1", "B2", "A2", "B1", "B4", "B3", "A4", "A3", "B5", "A5"]);
assert.strictEqual(new Set(names(s, br.finalStandings.map((r) => r.slot))).size, 10); // fiecare echipa are un loc
assert.deepStrictEqual([br.finalStandings[8].score, br.finalStandings[9].score], ["6–4", "4–6"]);

// Rezultatul de departajare inversat schimba automat locurile 9 si 10; sters, ascunde clasamentul.
s.ninth = { s1: 6, s2: 0 };
assert.deepStrictEqual(names(s, T.bracket(s).finalStandings.slice(8).map((r) => r.slot)), ["A5", "B5"]);
s.ninth = { s1: null, s2: null };
assert.strictEqual(T.bracket(s).finalStandings, null);

// --- (14) regulile de scor neschimbate: set egal respins, scor partial respins
const bad = T.defaultState(10);
bad.ninth = { s1: 6, s2: 6 };
assert.ok(/egalitate/.test(T.validateState(bad)));
bad.ninth = { s1: 6, s2: null };
assert.ok(/ambele echipe/.test(T.validateState(bad)));
// egalitate la victorii si game-averaj -> EGAL, ordine manuala (aceeasi regula ca la 8 echipe)
const tie = T.defaultState(10);
for (const m of tie.matches.A) { m.s1 = 6; m.s2 = 3; }
const mA = (h, a) => tie.matches.A.find((x) => x.home === h && x.away === a);
Object.assign(mA(0, 2), { s1: 3, s2: 6 }); // A3 bate A1 -> A1, A2, A3 au cate 3 victorii si +6
rows = T.standings(tie, "A");
assert.deepStrictEqual(rows.map((r) => [r.wins, r.diff, r.tied]), [[3, 6, true], [3, 6, true], [3, 6, true], [1, -6, false], [0, -12, false]]);
assert.strictEqual(T.bracket(tie).finals.find((f) => f.key === "ninth").slots[0], null); // tabloul asteapta ordinea manuala
assert.ok(!T.groupFinal(tie, "A"));
tie.manualOrder.A = [1, 0, 2, 3, 4];
assert.strictEqual(T.validateState(tie), null);
assert.ok(T.groupFinal(tie, "A"));
assert.deepStrictEqual(T.standings(tie, "A").map((r) => r.idx), [1, 0, 2, 3, 4]);
tie.manualOrder.A = [0, 1, 2, 3]; // permutare de 4 intr-o grupa de 5
assert.ok(/ordine manuala/.test(T.validateState(tie)));

// --- (15) formatul de 8 echipe ramane neschimbat
const e = T.defaultState(); // implicit: 8 echipe
assert.strictEqual(e.format, 8);
assert.deepStrictEqual(T.GROUPS.map((g) => [e.teams[g].length, e.matches[g].length]), [[4, 6], [4, 6]]);
assert.deepStrictEqual(e.matches.A.map((m) => [m.home, m.away]), [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]);
assert.deepStrictEqual(T.finalsOf(e).map((f) => f.key), ["final", "third", "fifth", "seventh"]);
assert.deepStrictEqual([T.bracket(e).total, T.totalMatches(e)], [8, 20]);
// un scor rătăcit la meciul 9-10 nu influenteaza formatul de 8
for (const g of T.GROUPS) for (const m of e.matches[g]) { m.s1 = 6; m.s2 = 3; }
e.semis = e.semis.map(() => ({ s1: 6, s2: 1 }));
for (const k of ["final", "third", "fifth", "seventh"]) e[k] = { s1: 6, s2: 2 };
assert.strictEqual(T.bracket(e).finalStandings.length, 8);

// Schimbarea formatului: pastreaza clubul, titlul si echipele existente; scorurile se reseteaza.
const up = T.withFormat(e, 10);
assert.strictEqual(T.validateState(up), null);
assert.deepStrictEqual([up.format, up.teams.A.length, up.matches.A.length], [10, 5, 10]);
assert.deepStrictEqual(up.teams.A.slice(0, 4), e.teams.A);
assert.ok(up.matches.A.every((m) => m.s1 === null) && up.semis.every((m) => m.s1 === null));
const down = T.withFormat(s, 8);
assert.strictEqual(T.validateState(down), null);
assert.deepStrictEqual(down.teams.B.map((t) => t.name), ["B1", "B2", "B3", "B4"]);

// Migrare: o stare veche fara camp `format` ramane turneu de 8 echipe, cu scorurile intacte.
const old = JSON.parse(JSON.stringify(e));
delete old.format; delete old.ninth; old.version = 2;
const mig = T.migrate(old);
assert.strictEqual(T.validateState(mig), null);
assert.strictEqual(mig.format, 8);
assert.deepStrictEqual(mig.final, e.final);
assert.strictEqual(T.bracket(mig).finalStandings.length, 8);

console.log("OK: formatul de 10 echipe - toate verificarile au trecut (29 de meciuri, locurile 1-10)");
