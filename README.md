# Orario classe 2D · Liceo G. Falcone · A.S. 2026–2027

Pagina statica per GitHub Pages con l'orario settimanale della classe 2D.

## Cos'è dentro

- Tabella orario completa (lunedì–sabato, 8:00–12:00) con intestazione e prima colonna fissate durante lo scorrimento.
- Legenda con **una sola voce per materia**: il colore è definito una sola volta in `styles.css` (`--subject-bg`) e usato da celle, legenda, statistiche e riepilogo giornaliero. Il doppio `LAT` (e il doppio `ING`) dell'immagine originale è stato eliminato.
- Evidenziazione di una materia cliccando sulla legenda (clicca di nuovo o premi `Esc` per annullare).
- Evidenziazione automatica del giorno corrente e della lezione in corso, con riepilogo "La giornata di oggi" aggiornato ogni minuto (disattivabile).
- Ore settimanali per materia calcolate dalla tabella (27 ore totali).
- Tema chiaro/scuro con rispetto delle preferenze di sistema e salvataggio della scelta.
- Download del calendario ricorrente in formato `.ics` e pulsante Stampa/Salva PDF con CSS dedicato.
- Accessibilità: tabella semantica, attributi `scope`, navigazione da tastiera, testi `aria-live`, supporto `prefers-reduced-motion` e link "vai all'orario".

## File

| File | Contenuto |
| --- | --- |
| `index.html` | Struttura, tabella e legenda |
| `styles.css` | Tema, colori materia, responsive e stampa |
| `app.js` | Interazioni, statistiche, giorno corrente, export `.ics` |
| `favicon.svg` | Icona del sito |

Nessuna dipendenza o build step: funziona aprendo `index.html` direttamente.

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

- Le lezioni si modificano direttamente in `index.html`, dentro `<tbody>`: ogni `<span class="lesson" data-subject="...">` è una lezione. Per una cella vuota lascia il `<td class="empty">`.
- I nomi completi delle materie (usati nel riepilogo e nel file `.ics`) sono in `SUBJECT_NAMES` in `app.js`.
- Per cambiare un colore modifica solo la variabile corrispondente all'inizio di `styles.css`: si aggiorna automaticamente in tutta la pagina.
- Le date indicative del calendario `.ics` (`FIRST_MONDAY` e `RRULE_UNTIL`) sono in `app.js`.
