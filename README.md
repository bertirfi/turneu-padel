# Turneu Padel – tablou live

Aplicatie pentru un turneu de padel cu 8 echipe (2 grupe x 4), faza eliminatorie completa (locurile 1–8) si clasament final.
Ecranul TV se actualizeaza singur la fiecare 2 secunde; administrarea se face de pe laptop.

## Adrese

| Rol | Adresa |
|-----|--------|
| Ecran TV (afisare) | `https://turneu-padel.vercel.app/` |
| Administrare (laptop) | `https://turneu-padel.vercel.app/admin` |

**Parola de administrare:** pagina `/admin` cere la prima deschidere parola din variabila de mediu `ADMIN_PASSWORD`
(setata in Vercel; local in `.env.local`). Browserul o tine minte. Fara variabila (rulare locala), nu se cere parola.

**Pe televizor:** deschide adresa TV in browserul televizorului (sau pe un laptop / Chromecast / Fire Stick legat prin HDMI)
si pune pagina pe ecran complet (`F11`). Nu e nevoie de screen share.

## Cum se foloseste

1. In `/admin`, completeaza numele echipelor si ale jucatorilor (se salveaza automat).
2. Introdu scorul fiecarui meci din grupe (un singur set, ex. `6 – 4`). Clasamentele se recalculeaza instant.
3. Clasamentul se face dupa victorii, apoi dupa **game-averaj** (game-uri castigate minus pierdute, coloana „+/−”).
   Daca doua echipe sunt egale la ambele, aplicatia afiseaza **EGAL** si nu decide singura:
   foloseste sagetile din sectiunea „Clasamente si ordine manuala” pentru a stabili ordinea.
4. Cand ambele grupe au clasament final, cele 4 semifinale se completeaza automat:
   locurile 1–4: SF1 (1A–2B), SF2 (1B–2A); locurile 5–8: SF3 (3A–4B), SF4 (3B–4A).
5. Dupa semifinale se completeaza automat: finala (castigatoarele SF1/SF2), meciul pentru locul 3 (invinsele SF1/SF2),
   finala locurilor 5–6 (castigatoarele SF3/SF4) si finala locurilor 7–8 (invinsele SF3/SF4).
6. **Final Tournament Standings** (locurile 1–8, cu podium) apare doar dupa ce toate cele 8 meciuri eliminatorii au scor.
   Daca un scor este sters sau modificat, clasamentul se ascunde sau se recalculeaza automat.
7. Ecranul TV trece singur de la pagina grupelor la pagina eliminatoriilor; din admin poti forta una dintre pagini.
8. Pentru o editie noua: „Sterge toate scorurile” (pastreaza echipele) sau „Reseteaza complet turneul”.

## Rulare locala (fara internet, in club)

```bash
node server.js
```

Afiseaza adresele din reteaua locala pentru TV si admin. Datele se salveaza in `data/tournament.json`.

## Structura

- `public/index.html` – ecranul TV (1920x1080, 16:9)
- `public/admin.html` – panoul de administrare
- `public/tournament.js` – logica turneului (clasamente, tablou, validare), folosita si de server
- `api/state.js` – API-ul (`GET`/`POST /api/state`), ruleaza ca functie Vercel
- `lib/storage.js` – stocare: Upstash Redis pe Vercel, fisier JSON local
- `test.js` – verificare rapida a logicii (`npm test`)
