// Logica turneului, folosita atat de server (validare) cat si de browser (clasamente, tablou).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Tournament = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const GROUPS = ["A", "B"];
  const TEAMS_PER_GROUP = 4;
  // Ordinea meciurilor: fiecare echipa joaca o data cu fiecare, fara doua meciuri consecutive.
  const PAIRINGS = [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3],
    [0, 3],
    [1, 2],
  ];

  // Faza eliminatorie. Semifinalele 1-2 decid locurile 1-4, semifinalele 3-4 decid locurile 5-8.
  // slots: [grupa, pozitia in clasamentul grupei (0 = locul 1)].
  const SEMIS = [
    { title: "Semifinala 1", tier: "Locurile 1–4", slots: [["A", 0], ["B", 1]] },
    { title: "Semifinala 2", tier: "Locurile 1–4", slots: [["B", 0], ["A", 1]] },
    { title: "Semifinala 3", tier: "Locurile 5–8", slots: [["A", 2], ["B", 3]] },
    { title: "Semifinala 4", tier: "Locurile 5–8", slots: [["B", 2], ["A", 3]] },
  ];
  // Meciurile de clasament: `from` = semifinalele din care vin echipele, `take` = castigatoarele sau invinsele.
  const FINALS = [
    { key: "final", title: "Finala", places: "Locurile 1–2", from: [0, 1], take: "winner" },
    { key: "third", title: "Meciul pentru locul 3", places: "Locurile 3–4", from: [0, 1], take: "loser" },
    { key: "fifth", title: "Finala locurilor 5–6", places: "Locurile 5–6", from: [2, 3], take: "winner" },
    { key: "seventh", title: "Finala locurilor 7–8", places: "Locurile 7–8", from: [2, 3], take: "loser" },
  ];
  const TV_VIEWS = ["auto", "groups", "knockout"];

  const emptyScore = () => ({ s1: null, s2: null });

  function defaultState() {
    const teams = {};
    const matches = {};
    for (const g of GROUPS) {
      teams[g] = Array.from({ length: TEAMS_PER_GROUP }, (_, i) => ({
        name: `Echipa ${g}${i + 1}`,
        p1: `Jucator ${i * 2 + 1}`,
        p2: `Jucator ${i * 2 + 2}`,
      }));
      matches[g] = PAIRINGS.map(([home, away]) => ({ home, away, s1: null, s2: null }));
    }
    const state = {
      version: 2,
      clubName: "NORTH PADEL",
      title: "Turneu Padel",
      tvView: "auto",
      teams,
      matches,
      manualOrder: { A: null, B: null },
      semis: SEMIS.map(emptyScore),
    };
    for (const f of FINALS) state[f.key] = emptyScore();
    return state;
  }

  // Aduce o stare salvata intr-un format mai vechi (2 semifinale + finala) la formatul curent, fara a pierde scoruri.
  function migrate(s) {
    if (!s || typeof s !== "object") return s;
    if (Array.isArray(s.semis)) while (s.semis.length < SEMIS.length) s.semis.push(emptyScore());
    for (const f of FINALS) if (!s[f.key]) s[f.key] = emptyScore();
    if (!s.tvView) s.tvView = "auto";
    s.version = 2;
    return s;
  }

  function isScore(v) {
    return v === null || (Number.isInteger(v) && v >= 0 && v <= 99);
  }

  function validMatchScores(m) {
    if (!m || !isScore(m.s1) || !isScore(m.s2)) return "Scor invalid";
    if ((m.s1 === null) !== (m.s2 === null)) return "Scorul trebuie completat pentru ambele echipe";
    if (m.s1 !== null && m.s1 === m.s2) return "Un set nu se poate termina la egalitate";
    return null;
  }

  function validateState(s) {
    if (!s || typeof s !== "object") return "Stare invalida";
    if (typeof s.clubName !== "string" || typeof s.title !== "string") return "Titlu invalid";
    if (!TV_VIEWS.includes(s.tvView)) return "Mod de afisare invalid";
    for (const g of GROUPS) {
      const teams = s.teams && s.teams[g];
      if (!Array.isArray(teams) || teams.length !== TEAMS_PER_GROUP) return `Grupa ${g}: numar gresit de echipe`;
      for (const t of teams) {
        if (!t || typeof t.name !== "string" || typeof t.p1 !== "string" || typeof t.p2 !== "string")
          return `Grupa ${g}: echipa invalida`;
      }
      const matches = s.matches && s.matches[g];
      if (!Array.isArray(matches) || matches.length !== PAIRINGS.length) return `Grupa ${g}: numar gresit de meciuri`;
      for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        if (!m || m.home !== PAIRINGS[i][0] || m.away !== PAIRINGS[i][1]) return `Grupa ${g}: meci invalid`;
        const err = validMatchScores(m);
        if (err) return `Grupa ${g}, meciul ${i + 1}: ${err}`;
      }
      const order = s.manualOrder && s.manualOrder[g];
      if (order !== null && order !== undefined) {
        const ok =
          Array.isArray(order) &&
          order.length === TEAMS_PER_GROUP &&
          [...order].sort().join() === [0, 1, 2, 3].join();
        if (!ok) return `Grupa ${g}: ordine manuala invalida`;
      }
    }
    if (!Array.isArray(s.semis) || s.semis.length !== SEMIS.length) return "Semifinale invalide";
    for (let i = 0; i < SEMIS.length; i++) {
      const err = validMatchScores(s.semis[i]);
      if (err) return `${SEMIS[i].title}: ${err}`;
    }
    for (const f of FINALS) {
      const err = validMatchScores(s[f.key]);
      if (err) return `${f.title}: ${err}`;
    }
    return null;
  }

  function played(m) {
    return m.s1 !== null && m.s2 !== null;
  }

  function winnerIndex(m) {
    if (!played(m)) return null;
    return m.s1 > m.s2 ? 0 : 1;
  }

  // Clasamentul unei grupe. Criterii: 1) victorii, 2) game-averaj (game-uri castigate minus pierdute).
  // Egalitate la ambele NU se departajeaza automat: se marcheaza `tied` si se poate ordona manual.
  function sameRank(x, y) {
    return x.wins === y.wins && x.diff === y.diff;
  }

  function standings(state, g) {
    const rows = state.teams[g].map((team, idx) => ({
      idx,
      team,
      played: 0,
      wins: 0,
      losses: 0,
      gamesWon: 0,
      gamesLost: 0,
      tied: false,
    }));
    for (const m of state.matches[g]) {
      if (!played(m)) continue;
      const h = rows[m.home];
      const a = rows[m.away];
      h.played++;
      a.played++;
      h.gamesWon += m.s1;
      h.gamesLost += m.s2;
      a.gamesWon += m.s2;
      a.gamesLost += m.s1;
      if (m.s1 > m.s2) {
        h.wins++;
        a.losses++;
      } else {
        a.wins++;
        h.losses++;
      }
    }
    for (const r of rows) r.diff = r.gamesWon - r.gamesLost;
    const manual = state.manualOrder[g];
    const rank = (r) => (manual ? manual.indexOf(r.idx) : r.idx);
    rows.sort((x, y) => y.wins - x.wins || y.diff - x.diff || rank(x) - rank(y));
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
  // (toate cele 4 locuri conteaza: 1-2 merg in semifinalele 1-4, 3-4 in semifinalele 5-8).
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

  // Tabloul eliminatoriu. Fiecare slot e {group, idx} sau null daca nu e inca stabilit.
  function bracket(state) {
    const qual = {};
    for (const g of GROUPS) {
      const rows = standings(state, g);
      const final = groupFinal(state, g);
      qual[g] = rows.map((r) => (final ? { group: g, idx: r.idx } : null));
    }
    const semis = SEMIS.map((def, i) =>
      resolveMatch({
        key: `sf${i + 1}`,
        short: `SF${i + 1}`,
        title: def.title,
        tier: def.tier,
        placeholders: def.slots.map(([g, p]) => `Locul ${p + 1} · Grupa ${g}`),
        slots: def.slots.map(([g, p]) => qual[g][p]),
        score: state.semis[i],
      })
    );
    const finals = FINALS.map((def) =>
      resolveMatch({
        key: def.key,
        short: def.places,
        title: def.title,
        places: def.places,
        placeholders: def.from.map((i) => `${def.take === "winner" ? "Câștigătoarea" : "Învinsa"} SF${i + 1}`),
        slots: def.from.map((i) => semis[i][def.take]),
        score: state[def.key],
      })
    );
    const all = [...semis, ...finals];
    const doneCount = all.filter((m) => m.done).length;

    // Clasamentul final 1-8: disponibil doar cand toate cele 8 meciuri eliminatorii sunt incheiate.
    let finalStandings = null;
    if (doneCount === all.length) {
      finalStandings = finals.flatMap((f, i) => {
        const hi = Math.max(f.score.s1, f.score.s2);
        const lo = Math.min(f.score.s1, f.score.s2);
        return [
          { place: i * 2 + 1, slot: f.winner, match: f.title, score: `${hi}–${lo}`, won: true },
          { place: i * 2 + 2, slot: f.loser, match: f.title, score: `${lo}–${hi}`, won: false },
        ];
      });
    }
    return { semis, finals, final: finals[0], champion: finals[0].winner, finalStandings, doneCount, total: all.length };
  }

  function teamOf(state, slot) {
    return slot ? state.teams[slot.group][slot.idx] : null;
  }

  function remainingMatches(state) {
    const out = [];
    for (const g of GROUPS) {
      state.matches[g].forEach((m, i) => {
        if (!played(m)) out.push({ stage: `Grupa ${g}`, n: i + 1, a: state.teams[g][m.home], b: state.teams[g][m.away] });
      });
    }
    const br = bracket(state);
    for (const m of [...br.semis, ...br.finals]) {
      if (!m.done) out.push({ stage: m.title, n: null, a: teamOf(state, m.slots[0]), b: teamOf(state, m.slots[1]) });
    }
    return out;
  }

  return {
    GROUPS,
    TEAMS_PER_GROUP,
    PAIRINGS,
    SEMIS,
    FINALS,
    TV_VIEWS,
    defaultState,
    migrate,
    validateState,
    standings,
    sameRank,
    groupComplete,
    groupFinal,
    bracket,
    teamOf,
    played,
    winnerIndex,
    remainingMatches,
  };
});
