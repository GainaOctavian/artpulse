# Asociația Artpulse — Platformă Web (GitHub Pages)

Site static (HTML/CSS/JS pur, zero build) pentru **Asociația Artpulse**, construit pe direcția vizuală **Grădina de Vară** din Stitch, cu **motor tematic adaptiv în funcție de evenimentul major care urmează în calendar**.

## Funcționalități
- **Atmosferă tematică automată:** la încărcare, site-ul verifică data curentă față de `data/events.json`, identifică următorul eveniment major (`"major": true`) și aplică automat direcția lui pastel (`gradina-vara`, `iarna-colinde`, `toamna-fest`, `opera-lirica`, `cyber-modern`).
- **Previzualizare tematică live:** din bara de sus sau din butonul „Încearcă atmosfera pe site” al oricărui eveniment, poți vedea instant cum se transformă site-ul pentru fiecare tip de spectacol.
- **Calendar interactiv complet (viitoare + arhivă 2024–2027):** filtre pe status și ani, fișă detaliată (ce se întâmplă, cine cântă, unde are loc), export real `.ics` pentru evenimentele viitoare.
- **Zonă donații & linkuri externe placeholder:** structurată pentru Formular 230 (3,5%), donații online, sponsorizări companii (`CIF 49512780` cu buton de copiere).

## Cum adaugi un eveniment nou
Deschide `data/events.json` și adaugă un obiect nou (cu `date` în format `YYYY-MM-DD`, `major: true/false` și `theme` ales dintre `gradina-vara`, `iarna-colinde`, `toamna-fest`, `opera-lirica`, `cyber-modern`).

## Cum înlocuiești pozele
Vezi `assets/images/README.md`.

## Publicare pe GitHub Pages
1. Inițializează repo-ul Git în acest folder și urcă-l pe GitHub.
2. În **Settings → Pages**, alege **Deploy from a branch** → `main` / `/ (root)`.
