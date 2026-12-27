// Logica turneului, folosita atat de server (validare) cat si de browser (clasamente, tablou).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Tournament = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const GROUPS = ["A", "B"];

  // Ordinea meciurilor in grupa: fiecare echipa joaca o data cu fiecare.
  // Grupa de 4 (formatele de 4 si 8 echipe): 6 meciuri.
  const PAIRINGS = [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3],
    [0, 3],
    [1, 2],
  ];
  // Grupa de 3 (formatul de 6 echipe): 3 meciuri.
  const PAIRINGS_3 = [
    [0, 1],
    [1, 2],
    [0, 2],
  ];
  // Grupa de 5 (formatul de 10 echipe): 10 meciuri, 5 runde a cate 2 meciuri (o echipa sta in fiecare runda).
  const PAIRINGS_5 = [
    [0, 1],
    [2, 3],
    [0, 4],
    [1, 2],
    [3, 4],
    [0, 2],
    [1, 3],
    [2, 4],
    [0, 3],
    [1, 4],
  ];

  // id = valoarea salvata in state.format; maxScore = limita scorului intr-un singur set (implicit 99).
  // courts = terenurile fiecarei grupe: A pe 1-2, B pe 3-4. Grupa de 3 joaca un singur meci o data, deci ramane pe un teren.
  // semis = cate semifinale din SEMIS se joaca; qualify = cate locuri se evidentiaza in clasamentul grupei.
  // bestOf3 = cel mai bun din 3 seturi (setul 3 = maxi tie-break); headToHead = al treilea criteriu, meciul direct.
  const FORMATS = {
    4: { id: 4, teams: 4, groups: ["A"], perGroup: 4, pairings: PAIRINGS, semis: 0, qualify: 1, bestOf3: true, headToHead: true, courts: { A: [1, 2] }, label: "4 echipe – o singură grupă, campionat" },
    6: { id: 6, teams: 6, groups: GROUPS, perGroup: 3, pairings: PAIRINGS_3, semis: 2, qualify: 2, bestOf3: true, headToHead: true, courts: { A: [1], B: [3] }, label: "6 echipe – 2 grupe de câte 3" },
    8: { id: 8, teams: 8, groups: GROUPS, perGroup: 4, pairings: PAIRINGS, semis: 4, qualify: 2, courts: { A: [1, 2], B: [3, 4] }, label: "8 echipe – 2 grupe de câte 4" },
    // Varianta simplificata: aceleasi grupe, fara semifinale; locurile egale din grupe joaca direct intre ele.
    "8s": { id: "8s", teams: 8, groups: GROUPS, perGroup: 4, pairings: PAIRINGS, semis: 0, qualify: 1, maxScore: 20, courts: { A: [1, 2], B: [3, 4] }, label: "8 echipe simplificat – 2 grupe de câte 4, apoi 4 meciuri de clasament" },
    10: { id: 10, teams: 10, groups: GROUPS, perGroup: 5, pairings: PAIRINGS_5, semis: 4, qualify: 2, courts: { A: [1, 2], B: [3, 4] }, label: "10 echipe – 2 grupe de câte 5" },
  };

  // Faza eliminatorie. Semifinalele 1-2 decid locurile 1-4, semifinalele 3-4 decid locurile 5-8.
  // slots: [grupa, pozitia in clasamentul grupei (0 = locul 1)]. Semifinala n se joaca pe terenul n.
  const SEMIS = [
    { title: "Semifinala 1", tier: "Locurile 1–4", slots: [["A", 0], ["B", 1]] },
    { title: "Semifinala 2", tier: "Locurile 1–4", slots: [["B", 0], ["A", 1]] },
    { title: "Semifinala 3", tier: "Locurile 5–8", slots: [["A", 2], ["B", 3]] },
    { title: "Semifinala 4", tier: "Locurile 5–8", slots: [["B", 2], ["A", 3]] },
  ];
  // Meciurile de clasament, in ordinea locurilor decise (1-2, 3-4, ...), pentru formatele din `formats`.
  // `from` = semifinalele din care vin echipele, `take` = castigatoarele sau invinsele.
  // `direct` = echipe luate direct din clasamentul grupelor; `kind` = eticheta scurta a acestor meciuri.
  // `court` = terenul: locurile 1-2 pe 1, 3-4 pe 2, 5-6 pe 3, 7-8 pe 4. Meciul 9-10 nu are teren liber in paralel cu celelalte: se joaca separat, pe 4.
  const FINALS = [
    { key: "final", title: "Finala", places: "Locurile 1–2", from: [0, 1], take: "winner", court: 1, formats: [6, 8, 10] },
    { key: "third", title: "Meciul pentru locul 3", places: "Locurile 3–4", from: [0, 1], take: "loser", court: 2, formats: [6, 8, 10] },
    { key: "fifth", title: "Meciul pentru locurile 5–6", places: "Locurile 5–6", direct: [["A", 2], ["B", 2]], kind: "Consolare", court: 3, formats: [6] },
    { key: "fifth", title: "Finala locurilor 5–6", places: "Locurile 5–6", from: [2, 3], take: "winner", court: 3, formats: [8, 10] },
    { key: "seventh", title: "Finala locurilor 7–8", places: "Locurile 7–8", from: [2, 3], take: "loser", court: 4, formats: [8, 10] },
    { key: "ninth", title: "Meciul pentru locurile 9–10", places: "Locurile 9–10", direct: [["A", 4], ["B", 4]], kind: "Departajare", court: 4, formats: [10] },
    { key: "final", title: "Meciul pentru locurile 1–2", places: "Locurile 1–2", direct: [["A", 0], ["B", 0]], court: 1, formats: ["8s"] },
    { key: "third", title: "Meciul pentru locurile 3–4", places: "Locurile 3–4", direct: [["A", 1], ["B", 1]], court: 2, formats: ["8s"] },
    { key: "fifth", title: "Meciul pentru locurile 5–6", places: "Locurile 5–6", direct: [["A", 2], ["B", 2]], court: 3, formats: ["8s"] },
    { key: "seventh", title: "Meciul pentru locurile 7–8", places: "Locurile 7–8", direct: [["A", 3], ["B", 3]], court: 4, formats: ["8s"] },
  ];
  const TV_VIEWS = ["auto", "groups", "knockout"];

  // La cel mai bun din 3 seturi, meciul are si `sets` = [set1, set2, maxi tie-break], fiecare [a, b] sau null.
  // s1/s2 raman rezultatul meciului (seturi castigate) si sunt null pana cand meciul e decis.
  const emptyScore = (bestOf3) => (bestOf3 ? { s1: null, s2: null, sets: [null, null, null] } : { s1: null, s2: null });

  function formatOf(state) {
    return FORMATS[state.format] || FORMATS[8];
  }

  function groupsOf(state) {
    return formatOf(state).groups;
  }

  function groupTitle(state, g) {
    return groupsOf(state).length === 1 ? "Grupa unică" : `Grupa ${g}`;
  }

  // Terenul unui meci din grupa, dupa pozitia lui in program (deci nu depinde de scoruri).
  // Perechile din PAIRINGS si PAIRINGS_5 vin in runde de cate doua meciuri fara echipe comune, deci M1-M2, M3-M4, ... se joaca in paralel.
  function courtOf(state, g, matchIndex) {
    const { courts } = formatOf(state);
    return courts[g][matchIndex % courts[g].length];
  }

  function defaultTeamName(format, g, i) {
    return FORMATS[format].groups.length === 1 ? `Echipa ${i + 1}` : `Echipa ${g}${i + 1}`;
  }

  // Meciurile de clasament valabile pentru formatul turneului.
  function finalsOf(state) {
    return FINALS.filter((f) => f.formats.includes(formatOf(state).id));
  }

  function defaultState(format = 8) {
    const fmt = FORMATS[format] || FORMATS[8];
    const teams = { A: [], B: [] };
    const matches = { A: [], B: [] };
    for (const g of fmt.groups) {
      teams[g] = Array.from({ length: fmt.perGroup }, (_, i) => ({
        name: defaultTeamName(fmt.id, g, i),
        p1: `Jucator ${i * 2 + 1}`,
        p2: `Jucator ${i * 2 + 2}`,
      }));
      matches[g] = fmt.pairings.map(([home, away]) => ({ home, away, ...emptyScore(fmt.bestOf3) }));
    }
    const state = {
      version: 3,
      format: fmt.id,
      clubName: "NORTH PADEL",
      title: "Turneu Padel",
      tvView: "auto",
      teams,
      matches,
      manualOrder: { A: null, B: null },
      semis: SEMIS.map(() => emptyScore(fmt.bestOf3)),
    };
    for (const f of FINALS) state[f.key] = emptyScore(fmt.bestOf3);
    return state;
  }

  // Trece turneul la alt format: pastreaza clubul, titlul si echipele existente, reface meciurile (fara scoruri).
  // Echipele care nu mai au loc in grupa lor ocupa locurile ramase libere in celelalte grupe.
  function withFormat(state, format) {
    const fresh = defaultState(format);
    fresh.clubName = state.clubName;
    fresh.title = state.title;
    fresh.tvView = state.tvView;
    const spare = GROUPS.flatMap((g) => state.teams[g].slice(fresh.teams[g].length)).filter(isNamed);
    for (const g of GROUPS) fresh.teams[g] = fresh.teams[g].map((t, i) => state.teams[g][i] || spare.shift() || t);
    return fresh;
  }

  function isNamed(team) {
    return !/^Echipa [AB]?\d+$/.test(team.name);
  }

  // Echipele (cu nume completat) care nu mai incap daca turneul trece la alt format.
  function teamsLostBy(state, format) {
    const next = withFormat(state, format);
    const kept = GROUPS.flatMap((g) => next.teams[g]);
    return GROUPS.flatMap((g) => state.teams[g]).filter((t) => isNamed(t) && !kept.includes(t));
  }

  // Aduce o stare salvata intr-un format de date mai vechi la cel curent, fara a pierde scoruri.
  function migrate(s) {
    if (!s || typeof s !== "object") return s;
    if (Array.isArray(s.semis)) while (s.semis.length < SEMIS.length) s.semis.push(emptyScore());
    for (const f of FINALS) if (!s[f.key]) s[f.key] = emptyScore();
    if (!s.tvView) s.tvView = "auto";
    if (!FORMATS[s.format]) s.format = s.teams && s.teams.A && s.teams.A.length === FORMATS[10].perGroup ? 10 : 8;
    s.version = 3;
    return s;
  }

  function isScore(v) {
    return v === null || (Number.isInteger(v) && v >= 0 && v <= 99);
  }

  // --- Cel mai bun din 3 seturi ---

  // Verifica un set incheiat. index 0-1 = set normal (6-0...6-4, 7-5, 7-6); index 2 = maxi tie-break la 10, diferenta de 2.
  function setError(set, index) {
    if (!Array.isArray(set) || set.length !== 2 || !set.every((v) => Number.isInteger(v) && v >= 0 && v <= 99)) return "Scor invalid";
    const hi = Math.max(...set);
    const lo = Math.min(...set);
    if (index < 2) {
      const ok = (hi === 6 && lo <= 4) || (hi === 7 && (lo === 5 || lo === 6));
      return ok ? null : `Setul ${index + 1}: scor imposibil (6–0 … 6–4, 7–5 sau 7–6)`;
    }
    const ok = hi >= 10 && hi - lo >= 2 && (hi === 10 || hi - lo === 2);
    return ok ? null : "Maxi tie-break: până la 10 puncte, cu diferență de minimum 2";
  }

  // Dupa doua seturi scorul e 1-1, deci se joaca maxi tie-break.
  function needsMaxiTieBreak(sets) {
    return Boolean(sets[0] && sets[1]) && sets[0][0] > sets[0][1] !== sets[1][0] > sets[1][1];
  }

  function setsError(sets) {
    if (!Array.isArray(sets) || sets.length !== 3) return "Seturi invalide";
    for (let i = 0; i < 3; i++) {
      if (sets[i] === null) continue;
      const err = setError(sets[i], i);
      if (err) return err;
    }
    if (sets[1] && !sets[0]) return "Completează mai întâi setul 1";
    if (sets[2] && !needsMaxiTieBreak(sets)) return "Maxi tie-break-ul se joacă doar la 1–1 la seturi";
    return null;
  }

  // Rezultatul meciului (seturi castigate) sau null/null cat timp meciul nu e decis.
  function setsResult(sets) {
    const won = [0, 1].map((side) => sets.filter((st) => st && st[side] > st[1 - side]).length);
    return Math.max(...won) === 2 ? { s1: won[0], s2: won[1] } : { s1: null, s2: null };
  }

  function applySets(m, sets) {
    m.sets = sets;
    Object.assign(m, setsResult(sets));
  }

  function validMatchScores(m, fmt) {
    if (!m || !isScore(m.s1) || !isScore(m.s2)) return "Scor invalid";
    if (fmt.maxScore && Math.max(m.s1, m.s2) > fmt.maxScore) return `Scorul trebuie să fie între 0 și ${fmt.maxScore}`;
    if (fmt.bestOf3) {
      const err = setsError(m.sets);
      if (err) return err;
      const r = setsResult(m.sets);
      return r.s1 === m.s1 && r.s2 === m.s2 ? null : "Rezultatul nu corespunde seturilor";
    }
    if ((m.s1 === null) !== (m.s2 === null)) return "Scorul trebuie completat pentru ambele echipe";
    if (m.s1 !== null && m.s1 === m.s2) return "Un set nu se poate termina la egalitate";
    return null;
  }

  function validateState(s) {
    if (!s || typeof s !== "object") return "Stare invalida";
    if (typeof s.clubName !== "string" || typeof s.title !== "string") return "Titlu invalid";
    if (!TV_VIEWS.includes(s.tvView)) return "Mod de afisare invalid";
    const fmt = FORMATS[s.format];
    if (!fmt) return "Format de turneu invalid";
    const identity = Array.from({ length: fmt.perGroup }, (_, i) => i).join();
    for (const g of GROUPS) {
      const used = fmt.groups.includes(g);
      const teams = s.teams && s.teams[g];
      if (!Array.isArray(teams) || teams.length !== (used ? fmt.perGroup : 0)) return `Grupa ${g}: numar gresit de echipe`;
      for (const t of teams) {
        if (!t || typeof t.name !== "string" || typeof t.p1 !== "string" || typeof t.p2 !== "string")
          return `Grupa ${g}: echipa invalida`;
      }
      const matches = s.matches && s.matches[g];
      if (!Array.isArray(matches) || matches.length !== (used ? fmt.pairings.length : 0)) return `Grupa ${g}: numar gresit de meciuri`;
      for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        if (!m || m.home !== fmt.pairings[i][0] || m.away !== fmt.pairings[i][1]) return `Grupa ${g}: meci invalid`;
        const err = validMatchScores(m, fmt);
        if (err) return `Grupa ${g}, meciul ${i + 1}: ${err}`;
      }
      const order = s.manualOrder && s.manualOrder[g];
      if (order !== null && order !== undefined) {
        const ok = used && Array.isArray(order) && order.length === fmt.perGroup && [...order].sort().join() === identity;
        if (!ok) return `Grupa ${g}: ordine manuala invalida`;
      }
    }
    if (!Array.isArray(s.semis) || s.semis.length !== SEMIS.length) return "Semifinale invalide";
    for (let i = 0; i < SEMIS.length; i++) {
      const err = validMatchScores(s.semis[i], fmt);
      if (err) return `${SEMIS[i].title}: ${err}`;
    }
    for (const f of FINALS) {
      const err = validMatchScores(s[f.key], fmt);
      if (err) return `${f.title}: ${err}`;
    }
    return null;
  }

  function played(m) {
    return m.s1 !== null && m.s2 !== null;
  }

  // Meci incheiat sau, la cel mai bun din 3, cu cel putin un set introdus.
  function started(m) {
    return played(m) || Boolean(m.sets && m.sets.some(Boolean));
  }

  function winnerIndex(m) {
    if (!played(m)) return null;
    return m.s1 > m.s2 ? 0 : 1;
  }

  // Clasamentul unei grupe. Criterii: 1) victorii, 2) game-averaj (game-uri castigate minus pierdute),
  // 3) doar la formatele de 4 si 6: victoriile in meciurile directe dintre echipele egale la primele doua.
  // Egalitatea ramasa NU se departajeaza automat: se marcheaza `tied` si se poate ordona manual.
  function sameRank(x, y) {
    return x.wins === y.wins && x.diff === y.diff && x.h2h === y.h2h;
  }

  function standings(state, g) {
    const fmt = formatOf(state);
    const rows = state.teams[g].map((team, idx) => ({
      idx,
      team,
      played: 0,
      wins: 0,
      losses: 0,
      setsWon: 0,
      setsLost: 0,
      gamesWon: 0,
      gamesLost: 0,
      h2h: 0,
      tied: false,
    }));
    const done = state.matches[g].filter(played);
    for (const m of done) {
      // Game-urile vin din scorul setului unic sau din seturile 1-2; punctele din maxi tie-break NU se numara.
      const games = fmt.bestOf3 ? m.sets.slice(0, 2) : [[m.s1, m.s2]];
      const w = winnerIndex(m);
      [rows[m.home], rows[m.away]].forEach((r, side) => {
        r.played++;
        if (w === side) r.wins++;
        else r.losses++;
        for (const set of games) {
          r.gamesWon += set[side];
          r.gamesLost += set[1 - side];
        }
        // La un singur set, setul este meciul.
        r.setsWon += fmt.bestOf3 ? [m.s1, m.s2][side] : w === side ? 1 : 0;
        r.setsLost += fmt.bestOf3 ? [m.s1, m.s2][1 - side] : w === side ? 0 : 1;
      });
    }
    for (const r of rows) r.diff = r.gamesWon - r.gamesLost;
    if (fmt.headToHead) {
      for (const m of done) {
        const pair = [rows[m.home], rows[m.away]];
        if (pair[0].wins === pair[1].wins && pair[0].diff === pair[1].diff) pair[winnerIndex(m)].h2h++;
      }
    }
    const manual = state.manualOrder[g];
    const rank = (r) => (manual ? manual.indexOf(r.idx) : r.idx);
    rows.sort((x, y) => y.wins - x.wins || y.diff - x.diff || y.h2h - x.h2h || rank(x) - rank(y));
    // Marcheaza egalitatile ramase (fara ordine manuala).
    if (!manual) {
      for (const r of rows) r.tied = rows.some((o) => o !== r && sameRank(o, r));
    }
    return rows;
  }

  function groupComplete(state, g) {
    return state.matches[g].every(played);
  }

  // Grupa e "finala" daca toate meciurile sunt jucate si nu a ramas nicio egalitate nerezolvata
  // (toate locurile conteaza: fiecare duce intr-un meci eliminatoriu anume sau intr-un loc final).
  function groupFinal(state, g) {
    return groupComplete(state, g) && standings(state, g).every((r) => !r.tied);
  }

  // Completeaza un meci eliminatoriu cu starea lui: gata de joc, incheiat, castigatoare, invinsa.
  function resolveMatch(m) {
    m.ready = Boolean(m.slots[0] && m.slots[1]);
    const w = m.ready ? winnerIndex(m.score) : null;
    m.done = w !== null;
    m.winnerSide = w;
    m.winner = w === null ? null : m.slots[w];
    m.loser = w === null ? null : m.slots[1 - w];
    return m;
  }

  // Scorul pe seturi vazut din partea unei echipe, ex. "6–4, 3–6, 10–8". Gol la meciurile cu un singur set.
  function setsText(m, side) {
    return (m.sets || []).filter(Boolean).map((st) => `${st[side]}–${st[1 - side]}`).join(", ");
  }

  // Formatul campionat (4 echipe): fara eliminatorii, clasamentul grupei este clasamentul final.
  function leagueResult(state) {
    const g = groupsOf(state)[0];
    const finalStandings = groupFinal(state, g)
      ? standings(state, g).map((r, i) => ({
          place: i + 1,
          slot: { group: g, idx: r.idx },
          match: "Victorii–înfrângeri",
          score: `${r.wins}–${r.losses}`,
          scoreLabel: "victorii",
          detail: "",
          won: r.wins > r.losses,
        }))
      : null;
    return {
      league: true,
      semis: [],
      finals: [],
      final: null,
      champion: finalStandings ? finalStandings[0].slot : null,
      finalStandings,
      doneCount: state.matches[g].filter(played).length,
      total: state.matches[g].length,
    };
  }

  // Tabloul eliminatoriu. Fiecare slot e {group, idx} sau null daca nu e inca stabilit.
  function bracket(state) {
    const fmt = formatOf(state);
    if (!finalsOf(state).length) return leagueResult(state);
    const qual = {};
    for (const g of fmt.groups) {
      const rows = standings(state, g);
      const final = groupFinal(state, g);
      qual[g] = rows.map((r) => (final ? { group: g, idx: r.idx } : null));
    }
    const groupPlace = ([g, p]) => `Locul ${p + 1} · Grupa ${g}`;
    const semis = SEMIS.slice(0, fmt.semis).map((def, i) =>
      resolveMatch({
        key: `sf${i + 1}`,
        short: `SF${i + 1}`,
        title: def.title,
        tier: def.tier,
        placeholders: def.slots.map(groupPlace),
        slots: def.slots.map(([g, p]) => qual[g][p]),
        score: state.semis[i],
        court: i + 1,
      })
    );
    const finals = finalsOf(state).map((def) =>
      resolveMatch({
        key: def.key,
        short: def.places,
        title: def.title,
        places: def.places,
        fromGroups: Boolean(def.direct),
        kind: def.kind,
        placeholders: def.direct
          ? def.direct.map(groupPlace)
          : def.from.map((i) => `${def.take === "winner" ? "Câștigătoarea" : "Învinsa"} SF${i + 1}`),
        slots: def.direct ? def.direct.map(([g, p]) => qual[g][p]) : def.from.map((i) => semis[i][def.take]),
        score: state[def.key],
        court: def.court,
      })
    );
    const all = [...semis, ...finals];
    const doneCount = all.filter((m) => m.done).length;

    // Clasamentul final: disponibil doar cand toate meciurile eliminatorii sunt incheiate.
    let finalStandings = null;
    if (doneCount === all.length) {
      finalStandings = finals.flatMap((f, i) => {
        const hi = Math.max(f.score.s1, f.score.s2);
        const lo = Math.min(f.score.s1, f.score.s2);
        const common = { match: f.title, scoreLabel: "ultimul meci" };
        return [
          { ...common, place: i * 2 + 1, slot: f.winner, score: `${hi}–${lo}`, detail: setsText(f.score, f.winnerSide), won: true },
          { ...common, place: i * 2 + 2, slot: f.loser, score: `${lo}–${hi}`, detail: setsText(f.score, 1 - f.winnerSide), won: false },
        ];
      });
    }
    return { league: false, semis, finals, final: finals[0], champion: finals[0].winner, finalStandings, doneCount, total: all.length };
  }

  function teamOf(state, slot) {
    return slot ? state.teams[slot.group][slot.idx] : null;
  }

  function remainingMatches(state) {
    const out = [];
    for (const g of groupsOf(state)) {
      state.matches[g].forEach((m, i) => {
        if (!played(m)) out.push({ stage: groupTitle(state, g), n: i + 1, a: state.teams[g][m.home], b: state.teams[g][m.away], court: courtOf(state, g, i) });
      });
    }
    const br = bracket(state);
    for (const m of [...br.semis, ...br.finals]) {
      if (!m.done) out.push({ stage: m.title, n: null, a: teamOf(state, m.slots[0]), b: teamOf(state, m.slots[1]), court: m.court });
    }
    return out;
  }

  // Numarul total de meciuri ale turneului (grupe + eliminatorii) pentru formatul curent.
  function totalMatches(state) {
    const fmt = formatOf(state);
    return fmt.groups.length * fmt.pairings.length + fmt.semis + finalsOf(state).length;
  }

  return {
    GROUPS,
    PAIRINGS,
    FORMATS,
    SEMIS,
    FINALS,
    TV_VIEWS,
    formatOf,
    groupsOf,
    groupTitle,
    courtOf,
    defaultTeamName,
    finalsOf,
    defaultState,
    withFormat,
    teamsLostBy,
    migrate,
    validateState,
    setsError,
    needsMaxiTieBreak,
    applySets,
    setsText,
    standings,
    sameRank,
    groupComplete,
    groupFinal,
    bracket,
    teamOf,
    played,
    started,
    winnerIndex,
    remainingMatches,
    totalMatches,
  };
});
