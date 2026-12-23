# Asociația Artpulse — Platformă Web (GitHub Pages)

Site static (HTML/CSS/JS pur, zero build) pentru **Asociația Artpulse**, construit pe direcția vizuală **Grădina de Vară** din Stitch, cu **motor tematic adaptiv în funcție de evenimentul major care urmează în calendar**.

## Funcționalități
- **Atmosferă tematică automată:** la încărcare, site-ul verifică data curentă față de `data/events.json`, identifică următorul eveniment major (`"major": true`) și aplică automat direcția lui pastel (`gradina-vara`, `iarna-colinde`, `toamna-fest`, `opera-lirica`, `recital-cameral`, `cyber-modern`).
- **Previzualizare tematică live:** din bara de sus sau din butonul „Încearcă atmosfera pe site” al oricărui eveniment, poți vedea instant cum se transformă site-ul pentru fiecare tip de spectacol.
- **Calendar interactiv complet (viitoare + arhivă 2024–2027):** filtre pe status și ani, fișă detaliată (ce se întâmplă, cine cântă, unde are loc), export real `.ics` pentru evenimentele viitoare.
- **Pagină pentru fiecare eveniment** (`eveniment.html?id=...`), cu link de distribuit, imagine proprie pentru Facebook și WhatsApp și date pentru Google.
- **Versiune în engleză** (`?lang=en`, butonul „EN” din antet). Traducerile sunt în `data/en.json` și se editează din admin, tab-ul „Engleză”. Un text netradus apare în română.
- **Abonare la calendar** (`calendar.ics`): evenimentele noi apar singure în telefon.
- **Afișe generate** din tema fiecărui eveniment (`js/art.js`), până există fotografii.
- **Funcții pregătite, oprite:** anunț sus pe pagină, campanie de fonduri, newsletter, pagină de confidențialitate. Se pornesc din admin, tab-ul „Pagini & Funcții”.
- **Zonă donații & linkuri externe placeholder:** structurată pentru Formular 230 (3,5%), donații online, sponsorizări companii (`CIF 49512780` cu buton de copiere).

## Cum adaugi un eveniment nou
Deschide `data/events.json` și adaugă un obiect nou (cu `date` în format `YYYY-MM-DD`, `major: true/false` și `theme` ales dintre `gradina-vara`, `iarna-colinde`, `toamna-fest`, `opera-lirica`, `recital-cameral`, `cyber-modern`).

## Cum înlocuiești pozele
Vezi `assets/images/README.md`.

## Panou de administrare (`/admin/`)
Pentru persoanele non-tehnice, panoul de administrare este disponibil la `/admin/` (iar ulterior poate fi mapat pe subdomeniul `admin.<domeniu>` printr-un redirect/CNAME DNS):
- Adăugare, editare, duplicare și ștergere evenimente cu previzualizare live.
- Selector vizual pentru direcția pastel a fiecărui eveniment + bifă „Eveniment major”.
- Pozele încărcate sunt micșorate automat la 1920 px și apar în fișa evenimentului. Linkurile de bilete sau galerie apar ca buton doar dacă sunt completate.
- Fiecare eveniment poate avea linkul postării de pe Facebook; pe site apare ca buton, doar dacă este completat.
- IBAN-ul este verificat la salvare; pe site apare numai un IBAN valid.
- Dacă site-ul a fost modificat din altă parte între timp, panoul te avertizează înainte să publici.
- **Previzualizează site:** deschide homepage-ul cu modificările locale (`?draft=1`) înainte de publicare.
- **Publică pe site:** conectare cu un GitHub Fine-Grained Token (salvat doar în browserul administratorului) care salvează totul într-un singur commit: datele, pozele, calendarul și paginile de distribuit. După o editare de mână în `data/`, rulează `node tools/build.mjs`.

## Rulare și verificare locală
- `python tools/serve.py`, apoi `http://artpulse.localhost:4173`.
- `node tests/check.mjs` verifică datele, funcțiile comune și contrastul temelor.

## Note domeniu & predare către ONG
- **Domeniu `.ro` recomandat:** [rotld.ro](https://rotld.ro) (ex. `artpulse.ro` sau `asociatiaartpulse.ro`, ~50–65 lei/an) sau `.org` pe Cloudflare Registrar / Porkbun (~45–50 lei/an, fără upsell-uri).
- La mutarea pe domeniul propriu, înlocuiește adresa `gainaoctavian.github.io/artpulse` din etichetele `og:` ale celor 5 pagini.
- **Email oficial ONG:** **Google Workspace for Nonprofits** (gratuit pentru ONG-uri, ex. `contact@artpulse.ro`).

## Publicare pe GitHub Pages
1. Repo: `https://github.com/GainaOctavian/artpulse`
2. În **Settings → Pages**, alege **Deploy from a branch** → `main` / `/ (root)`.
