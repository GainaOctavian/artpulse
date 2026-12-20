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

## Panou de administrare (`/admin/`)
Pentru persoanele non-tehnice, panoul de administrare este disponibil la `/admin/` (iar ulterior poate fi mapat pe subdomeniul `admin.<domeniu>` printr-un redirect/CNAME DNS):
- Adăugare, editare, duplicare și ștergere evenimente cu previzualizare live.
- Selector vizual pentru direcția pastel a fiecărui eveniment + bifă „Eveniment major”.
- **Previzualizează site:** deschide homepage-ul cu modificările locale (`?draft=1`) înainte de publicare.
- **Publică pe site:** conectare cu un GitHub Fine-Grained Token (salvat doar în browserul administratorului) care actualizează direct `data/events.json` și imaginile noi în `assets/images/`.

## Note domeniu & predare către ONG
- **Domeniu `.ro` recomandat:** [rotld.ro](https://rotld.ro) (ex. `artpulse.ro` sau `asociatiaartpulse.ro`, ~50–65 lei/an) sau `.org` pe Cloudflare Registrar / Porkbun (~45–50 lei/an, fără upsell-uri).
- **Email oficial ONG:** **Google Workspace for Nonprofits** (gratuit pentru ONG-uri, ex. `contact@artpulse.ro`).

## Publicare pe GitHub Pages
1. Repo: `https://github.com/GainaOctavian/artpulse`
2. În **Settings → Pages**, alege **Deploy from a branch** → `main` / `/ (root)`.
