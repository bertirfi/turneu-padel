# Turneu Padel – tablou live

Aplicatie pentru un turneu de padel cu cinci formate, alese din admin („Formatul turneului”):

| Format | Grupe | Meciuri in grupe | Eliminatorii | Total | Clasament final |
|--------|-------|------------------|--------------|-------|-----------------|
| 4 echipe | 1 x 4 (campionat) | 6 | – | 6 | locurile 1–4 (clasamentul grupei) |
| 6 echipe | 2 x 3 | 6 | 5 (inclusiv meciul 5–6) | 11 | locurile 1–6 |
| 8 echipe | 2 x 4 | 12 | 8 | 20 | locurile 1–8 |
| 8 echipe simplificat | 2 x 4 | 12 | 4 meciuri de clasament | 16 | locurile 1–8 |
| 10 echipe | 2 x 5 | 20 | 9 (inclusiv departajarea 9–10) | 29 | locurile 1–10 |

**8 si 10 echipe:** un singur set; clasament dupa victorii, apoi game-averaj.

**8 echipe simplificat:** aceleasi grupe si acelasi clasament ca la 8 echipe, dar scorul este orice numar intreg intre 0 si 20
(fara egalitate). Nu exista semifinale: dupa grupe se joaca simultan 1A–1B (locurile 1–2), 2A–2B (3–4), 3A–3B (5–6), 4A–4B (7–8).

**Terenuri (toate formatele):** fiecare meci are un teren, afisat ca „COURT 1–4” pe TV si in admin.

| Faza | Teren |
|------|-------|
| Grupe | grupa A pe 1–2, grupa B pe 3–4; meciurile aceleiasi runde (M1–M2, M3–M4, …) se joaca in paralel |
| Grupe la 4 echipe | grupa unica pe 1–2 |
| Grupe la 6 echipe | grupa de 3 joaca un singur meci o data: grupa A pe 1, grupa B pe 3 |
| Semifinale | semifinala n pe terenul n (locurile 1–4 pe 1–2, locurile 5–8 pe 3–4) |
| Meciuri finale | locurile 1–2 pe 1, 3–4 pe 2, 5–6 pe 3, 7–8 pe 4 |
| Meciul 9–10 (10 echipe) | pe 4; nu are teren liber in paralel cu semifinalele sau cu finalele, deci se joaca separat |

Terenul depinde doar de pozitia meciului in program (`courts` din `FORMATS`, `court` din `FINALS` si `courtOf` in `tournament.js`),
deci nu se schimba cand se introduc scoruri.

**4 si 6 echipe:** cel mai bun din 3 seturi. Seturile 1–2 se termina 6–0 … 6–4, 7–5 sau 7–6; la 1–1 se joaca maxi tie-break
la 10 puncte, cu diferenta de minimum 2. Scorul se introduce pe seturi, iar fiecare set apare imediat pe TV.
Clasament dupa victorii, apoi game-averaj (fara punctele din maxi tie-break), apoi meciul direct.
La 6 echipe, locurile 3 din grupe joaca automat meciul pentru locurile 5–6.

In orice format, egalitatea ramasa dupa toate criteriile se marcheaza **EGAL** si se rezolva manual.
La 10 echipe, locurile 5 din grupe joaca automat meciul de departajare pentru locurile 9–10.
Schimbarea formatului pastreaza echipele existente si sterge scorurile.

Ecranul TV se actualizeaza singur la fiecare 2 secunde; administrarea se face de pe laptop.

## Adrese

| Rol | Adresa |
|-----|--------|
| Ecran TV (afisare) | `https://turneu-padel.vercel.app/` |
| Administrare (laptop) | `https://turneu-padel.vercel.app/admin` |

**Acces la administrare:** pagina `/admin` este deschisa, fara parola: oricine are adresa poate modifica turneul.
Pentru a cere din nou parola, adauga variabila de mediu `ADMIN_PASSWORD` in Vercel si fa un redeploy.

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
   In formatul de 10 echipe se adauga meciul pentru locurile 9–10 (5A–5B), generat automat odata cu semifinalele.
6. **Final Tournament Standings** (cu podium) apare doar dupa ce toate meciurile eliminatorii au scor
   (8 la formatul de 8 echipe, 9 la formatul de 10).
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
- `test.js`, `test-10.js`, `test-sets.js`, `test-8s.js` – verificarea logicii pentru formatele de 8, de 10, de 4 si 6, respectiv 8 simplificat (`npm test`)
