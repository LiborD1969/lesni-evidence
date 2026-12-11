'use strict';
// D is diameter over bark in cm, L is length in m, bark deduction is in mm.
function calculateVolume(drevina, delka, prumer, oddenek = false) {
  const sp = String(drevina || '').trim().toUpperCase();
  const L = Number(delka), D = Number(prumer);
  if (!Number.isFinite(L) || L <= 0 || !Number.isFinite(D) || D <= 0) return null;
  const special = Boolean(oddenek);
  let bark;
  if (['SM', 'SMR', 'JD'].includes(sp)) bark = 0.57723 + 0.0068968 * Math.pow(D, 1.3123);
  else if (sp === 'MD') bark = special ? 1.7015 + 0.008762 * Math.pow(D, 1.4568) : 0.25017 + 0.0019147 * Math.pow(D, 1.7866);
  else if (sp === 'BO') bark = special && L <= 7.9 ? 1.7015 + 0.008762 * Math.pow(D, 1.4568) : 0.25017 + 0.0019147 * Math.pow(D, 1.7866);
  else if (['BK', 'JV', 'LP', 'OS'].includes(sp)) bark = -0.040877 + 0.16634 * Math.pow(D, 0.56076);
  else if (['DB', 'OL', 'JS', 'BR', 'TP', 'JL'].includes(sp)) bark = 1.2474 + 0.042623 * Math.pow(D, 1.0623);
  else if (sp === 'DG') bark = 0.25017 + 0.0019147 * Math.pow(D, 1.7866);
  else return null; // no coefficients provided for this species
  const withoutBark = D - bark / 10;
  if (withoutBark <= 0) return null;
  const volume = Math.round((withoutBark ** 2 * Math.PI * L / 40000) * 100) / 100;
  return { odecetKury: bark, prumerBezKury: withoutBark, objem: volume };
}
if (typeof module !== 'undefined') module.exports = {calculateVolume};
