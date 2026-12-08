import { paintIcon } from './draha-art.js';

const TIPS = [
  [['plank', 'start', 'goal'], 'Stavba', 'Vyber díl a ťukni na volné pole. Táhni za díl, když ho chceš přemístit. Ťuknutím otočíš domeček, rampu nebo jiný šikmý díl. Koš díl odebere.'],
  [['ramp', 'steep', 'stairs'], 'Do kopce', 'Mírná rampa a schody vedou o řadu výš nebo níž. Na strmou rampu potřebuje křeček rozjezd z kopce těsně před ní.'],
  [['gap', 'plank'], 'Mezery a pády', 'Křeček přeskočí jedno prázdné pole. Na díl až o dvě řady níž umí seskočit. Při delším pádu nebo bez místa na doskok ho chytí podestýlka.'],
  [['spring', 'slide'], 'Delší skok', 'Po pružině nebo skluzavce přeskočí dvě prázdná pole. Pružina ho dostane i o řadu výš. Po skluzavce to jde jen dolů.'],
  [['bridge', 'seesaw'], 'Lávka a houpačka', 'Lávka se pod tlapkami prohne. Na houpačku křeček vleze shora. Uprostřed ji sklopí k dolní řadě.'],
  [['ladder', 'wheel', 'lift'], 'O dvě řady výš', 'Po žebříku leze jen nahoru. Kolečko dej těsně před výtah k jeho spodní plošině. Křeček roztočí kolečko a výtah ho pak vyveze.'],
  [['tunnel', 'bend', 'pipe'], 'Tunel, oblouk a trubka', 'Papírovým tunelem i průhlednou trubkou křeček proleze z obou stran, proutěný oblouk přeběhne. Směr určuje šipka na domečku.'],
  [['goal'], 'Semínko a výzvy', 'Když dojde k cíli, sní semínko. Ve výzvách je domeček i semínko na pevném místě. Čím méně dílů použiješ, tím víc hvězd získáš.'],
];

export function fillHelp(dialog) {
  dialog.setAttribute('aria-labelledby', 'draha-help-title');
  dialog.innerHTML = `
    <form method="dialog">
      <h3 id="draha-help-title">Jak to funguje</h3>
      <div class="draha-help-list">
        ${TIPS.map(([parts, title, text]) => `<section class="draha-tip">
          <div class="draha-tip-art">${parts.map(type => `<canvas width="64" height="64" data-tip="${type}" aria-hidden="true"></canvas>`).join('')}</div>
          <div><h4>${title}</h4><p>${text}</p></div>
        </section>`).join('')}
      </div>
      <div class="draha-dialog-actions"><button value="close">Zavřít</button></div>
    </form>`;
  for (const canvas of dialog.querySelectorAll('[data-tip]')) paintIcon(canvas, canvas.dataset.tip);
}
