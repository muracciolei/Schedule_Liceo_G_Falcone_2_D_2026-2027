# Orario classe 2D · Liceo G. Falcone · A.S. 2026–2027

Pagina statica per GitHub Pages con l'orario della classe 2D, progettata **mobile-first**.

## Cos'è dentro

- **Vista Giorno** (predefinita su smartphone): schede orarie da 8:00 a 13:00, con colore della materia, nome esteso e ore libere. Si cambia giorno con le tab `Lun…Sab`, rimaste fissate in alto durante lo scorrimento; freccia sinistra/destra da tastiera.
- **Vista Settimana**: tabella completa lunedì–sabato (predefinita su desktop, selezionabile anche su mobile) con intestazione e prima colonna fissate.
- Il giorno di oggi viene aperto automaticamente; una barra in alto mostra la lezione in corso, la prossima o la fine delle lezioni, aggiornata ogni minuto (evidenziazione disattivabile).
- Legenda con **una sola voce per materia**: il colore è definito una sola volta in `styles.css` (`--subject-bg`) e usato da schede, tabella, legenda e statistiche. Il doppio `LAT` (e il doppio `ING`) dell'immagine originale è stato eliminato. Toccando una materia la si evidenzia; se non è nel giorno aperto si salta al primo giorno in cui compare.
- Ore settimanali per materia calcolate dalla tabella (27 ore totali).
- Tema chiaro/scuro con rispetto delle preferenze di sistema e salvataggio della scelta.
- Download del calendario ricorrente in formato `.ics` e pulsante Stampa/Salva PDF con CSS dedicato.
- **Installabile come app** (PWA): manifest, icone 192/512 e service worker che tiene l'orario disponibile offline.
- Accessibilità: tabella semantica, attributi `scope`, `role="tablist"`, navigazione da tastiera, testi `aria-live`, supporto `prefers-reduced-motion` e link "vai all'orario".

## File

| File | Contenuto |
| --- | --- |
| `index.html` | Struttura, vista giorno, tabella e legenda |
| `styles.css` | Mobile-first: tema, colori materia, breakpoint, stampa |
| `app.js` | Viste, schede giorno, statistiche, giorno corrente, export `.ics` |
| `manifest.webmanifest` | Metadati da installare come app |
| `sw.js` | Cache offline dell'app shell |
| `icon-192.png`, `icon-512.png` | Icone installazione |
| `favicon.svg` | Icona del sito |

Nessuna dipendenza o build step: funziona aprendo `index.html` direttamente (l'installazione PWA richiede HTTPS o localhost).

## Pubblicazione su GitHub Pages

Il sito è già pubblicato. Il workflow `.github/workflows/deploy.yml` copia
automaticamente i file del sito dal branch `main` al branch `gh-pages` a ogni push,
che è la fonte configurata di GitHub Pages.

1. Fai il push delle modifiche sul branch `main`.
2. Il workflow **Deploy orario 2D su GitHub Pages** aggiorna `gh-pages`.
3. Dopo un paio di minuti l'indirizzo è:
   `https://muracciolei.github.io/Schedule_Liceo_G_Falcone_2_D_2026-2027/`

Se in futuro devi riattivare Pages da zero: **Settings → Pages → Build and
deployment → Deploy from a branch → gh-pages / (root) → Save**.

Esempio di push da questa cartella:

```bash
git init -b main
git remote add origin https://github.com/muracciolei/Schedule_Liceo_G_Falcone_2_D_2026-2027.git
git add .
git commit -m "Aggiungi pagina orario classe 2D"
git push -u origin main
```

## Modifiche all'orario

- Le lezioni si modificano direttamente in `index.html`, dentro `<tbody>`: ogni `<span class="lesson" data-subject="...">` è una lezione. Per una cella vuota lascia il `<td class="empty">`. La vista Giorno, le statistiche e il file `.ics` si generano automaticamente da questa tabella: non vanno modificati a mano.
- I nomi completi delle materie (usati nel riepilogo e nel file `.ics`) sono in `SUBJECT_NAMES` in `app.js`.
- Per cambiare un colore modifica solo la variabile corrispondente all'inizio di `styles.css`: si aggiorna automaticamente in tutta la pagina.
- Le date indicative del calendario `.ics` (`FIRST_MONDAY` e `RRULE_UNTIL`) sono in `app.js`.
