// AVIS DES VISITEURS (pages Bien-être et Accessibilité)
// - Avis rapide, en un clic, à la fin d'une séance de bien-être et dans la fenêtre « Accessibilité » de chaque œuvre :
//   « Cela vous a-t-il été utile ? » (4 visages), puis un commentaire facultatif.
// - Questionnaire court en bas des deux pages (section « Votre avis »).
// - Témoignages choisis par l'association (temoignages.json, modifiable dans Pages CMS), affichés seulement s'il y en a.
// Les avis sont envoyés par Web3Forms à l'adresse de l'association (fonction envoyerWeb3Forms de signalement.js).
// Ils sont anonymes : aucune question sur la santé, pas de nom ni d'adresse ; l'intention choisie pour une séance
// de bien-être (stress, deuil…) n'est pas envoyée. Un prénom n'est demandé que si la personne accepte la publication.
// Les textes sont en français ; i18n.js les traduit (clés dans i18n-dico.js).

const AVIS_PARTIES = { wb: 'Bien-être', acc: 'Accessibilité' };
const AVIS_NOTES = [['😞', 'Pas utile'], ['😐', 'Un peu utile'], ['🙂', 'Utile'], ['😊', 'Très utile']];
const AVIS_BASE = document.currentScript ? document.currentScript.src.replace(/avis\.js.*$/, '') : '';
let avisNumero = 0;
const avisEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const avisLangue = () => (typeof langue === 'string' ? langue : 'fr');

// ---------- Avis rapide : partie ('wb' ou 'acc'), contexte (œuvre, durée…), question affichée
function avisRapideHTML(partie, contexte, question) {
  const id = 'avis-q-' + (++avisNumero);
  return `<div class="avis-rapide" data-partie="${avisEsc(partie)}" data-contexte="${avisEsc(contexte)}">
  <p class="avis-q" id="${id}">${avisEsc(question)}</p>
  <div class="avis-emojis" role="group" aria-labelledby="${id}">${AVIS_NOTES.map(([em, mot], i) =>
    `<button type="button" aria-pressed="false" aria-label="${avisEsc(mot)}" title="${avisEsc(mot)}" onclick="avisNoteRapide(this,${i + 1})"><span aria-hidden="true">${em}</span></button>`).join('')}</div>
  <div class="avis-suite" hidden>
    <label for="${id}-c">Un mot pour nous aider à l'améliorer ? (facultatif)</label>
    <textarea id="${id}-c" rows="2" maxlength="1000"></textarea>
    <button type="button" class="avis-btn" onclick="avisCommentaireRapide(this)">Envoyer</button>
  </div>
  <p class="avis-etat" role="status" aria-live="polite"></p>
</div>`;
}
function avisChampsRapides(bloc, note, commentaire) {
  const [em, mot] = AVIS_NOTES[note - 1];
  return {
    subject: 'Avis rapide — ' + AVIS_PARTIES[bloc.dataset.partie] + ' — Jaune-Rouge-Bleu',
    'Partie': AVIS_PARTIES[bloc.dataset.partie],
    'Utile ?': em + ' ' + mot + ' (' + note + '/4)',
    'Commentaire': commentaire || '—',
    'Œuvre ou séance': bloc.dataset.contexte || '—',
    'Langue du site': avisLangue()
  };
}
// Un clic sur un visage envoie l'avis tout de suite ; un commentaire peut suivre
// (les boutons ne sont pas désactivés : le focus clavier reste sur le bouton choisi, et Échap ferme encore la fenêtre)
function avisNoteRapide(b, note) {
  const bloc = b.closest('.avis-rapide'), etat = bloc.querySelector('.avis-etat');
  if (bloc.dataset.envoi) return; // un seul avis par bloc
  bloc.dataset.envoi = '1';
  bloc.querySelectorAll('.avis-emojis button').forEach(x => x.setAttribute('aria-pressed', x === b));
  bloc.dataset.note = note;
  etat.className = 'avis-etat'; etat.textContent = 'Envoi en cours…';
  envoyerWeb3Forms(avisChampsRapides(bloc, note, '')).then(() => {
    etat.className = 'avis-etat ok'; etat.textContent = 'Merci pour votre avis !';
    bloc.querySelector('.avis-suite').hidden = false;
  }).catch(() => {
    delete bloc.dataset.envoi; bloc.querySelectorAll('.avis-emojis button').forEach(x => x.setAttribute('aria-pressed', 'false'));
    etat.className = 'avis-etat err'; etat.textContent = 'L\'envoi n\'a pas fonctionné. Réessayez un peu plus tard.';
  });
}
function avisCommentaireRapide(b) {
  const bloc = b.closest('.avis-rapide'), etat = bloc.querySelector('.avis-etat'), zone = bloc.querySelector('textarea');
  const texte = zone.value.trim(); if (!texte) { zone.focus(); return; }
  b.disabled = true; etat.className = 'avis-etat'; etat.textContent = 'Envoi en cours…';
  envoyerWeb3Forms(avisChampsRapides(bloc, +bloc.dataset.note || 3, texte)).then(() => {
    bloc.querySelector('.avis-suite').hidden = true;
    etat.className = 'avis-etat ok'; etat.textContent = 'Merci ! Votre commentaire a bien été envoyé.';
  }).catch(() => { b.disabled = false; etat.className = 'avis-etat err'; etat.textContent = 'L\'envoi n\'a pas fonctionné. Réessayez un peu plus tard.'; });
}

// ---------- Questionnaire en bas de page
const AVIS_USAGES = {
  wb: { titre: 'Dans quel cadre l\'avez-vous utilisé ? (facultatif)', choix: ['Pour moi', 'En famille', 'En classe', 'Au travail (soin, accompagnement…)', 'Autre'] },
  acc: { titre: 'Quelles fonctions avez-vous essayées ? (facultatif)', choix: ['Description audio', 'Musique des couleurs', 'Partition visuelle', 'Vibrations', 'Menu « Aa » (texte plus grand, contraste)', 'Lecture de la page à voix haute', 'Sous-titres du diaporama'] }
};
// Phrases entières (une clé de traduction chacune dans i18n-dico.js)
const AVIS_TEXTES = {
  wb: { intro: 'Qu\'avez-vous pensé de l\'espace Bien-être ? Vos réponses nous aident à l\'améliorer pour qu\'il soit vraiment utile. Deux minutes suffisent.',
    utile: 'Dans l\'ensemble, cet espace vous a-t-il été utile ?', reco: 'Recommanderiez-vous l\'espace Bien-être à quelqu\'un ?' },
  acc: { intro: 'Qu\'avez-vous pensé de nos outils d\'accessibilité ? Vos réponses nous aident à les améliorer pour qu\'ils soient vraiment utiles. Deux minutes suffisent.',
    utile: 'Dans l\'ensemble, ces outils vous ont-ils été utiles ?', reco: 'Recommanderiez-vous nos outils d\'accessibilité à quelqu\'un ?' }
};
function avisFormulaireHTML(partie) {
  const p = 'avis-' + partie, u = AVIS_USAGES[partie];
  const T = AVIS_TEXTES[partie];
  return `<h3>Votre avis nous aide</h3>
<p class="avis-intro">${avisEsc(T.intro)}</p>
<form class="avis-form" id="${p}-form" novalidate data-partie="${partie}">
  <fieldset class="avis-emojis-f"><legend>${avisEsc(T.utile)}</legend>
    <div class="avis-emojis">${AVIS_NOTES.map(([em, mot], i) =>
      `<label><input type="radio" name="note" value="${i + 1}"><span aria-hidden="true">${em}</span><span class="avis-mot">${avisEsc(mot)}</span></label>`).join('')}</div>
  </fieldset>
  <label for="${p}-utile">Qu'est-ce qui vous a été utile ou agréable ?</label>
  <textarea id="${p}-utile" name="utile" rows="3" maxlength="2000"></textarea>
  <label for="${p}-manque">Qu'est-ce qui manque, ou vous a gêné ?</label>
  <textarea id="${p}-manque" name="manque" rows="3" maxlength="2000"></textarea>
  <fieldset><legend>${avisEsc(u.titre)}</legend>
    <div class="avis-cases">${u.choix.map(c => `<label><input type="checkbox" name="usage" value="${avisEsc(c)}"> <span>${avisEsc(c)}</span></label>`).join('')}</div>
  </fieldset>
  <fieldset><legend>${avisEsc(T.reco)}</legend>
    <div class="avis-cases avis-ligne">${['Oui', 'Peut-être', 'Non'].map(c => `<label><input type="radio" name="reco" value="${c}"> <span>${c}</span></label>`).join('')}</div>
  </fieldset>
  <label class="avis-publier"><input type="checkbox" name="publier" onchange="this.form.querySelector('.avis-prenom').hidden=!this.checked"> <span>J'accepte que mon avis soit publié sur le site, s'il est choisi par l'association.</span></label>
  <div class="avis-prenom" hidden><label for="${p}-prenom">Prénom ou initiales à afficher (facultatif)</label>
    <input type="text" id="${p}-prenom" name="prenom" maxlength="40" autocomplete="off"></div>
  <input type="checkbox" class="sig-piege" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true">
  <p class="avis-note">Votre avis est anonyme. Merci de ne pas y écrire d'informations sur votre santé, ni vos coordonnées. <a href="${AVIS_BASE}mentions-legales/#signalements">Données personnelles</a></p>
  <button type="submit" class="avis-btn">Envoyer mon avis</button>
  <p class="avis-etat" role="status" aria-live="polite"></p>
</form>`;
}
function avisEnvoyerFormulaire(f) {
  const partie = f.dataset.partie, etat = f.querySelector('.avis-etat'), btn = f.querySelector('button[type=submit]');
  const v = n => (f.elements[n] && f.elements[n].value || '').trim();
  const note = (f.querySelector('input[name=note]:checked') || {}).value;
  const reco = (f.querySelector('input[name=reco]:checked') || {}).value;
  const usages = [...f.querySelectorAll('input[name=usage]:checked')].map(x => x.value);
  if (!note && !v('utile') && !v('manque')) { etat.className = 'avis-etat err'; etat.textContent = 'Choisissez un visage ou écrivez quelques mots avant d\'envoyer.'; return; }
  const fini = () => {
    f.reset(); f.querySelector('.avis-prenom').hidden = true;
    etat.className = 'avis-etat ok'; etat.textContent = 'Merci beaucoup ! Votre avis a bien été envoyé.';
    btn.disabled = false;
  };
  if (f.elements.botcheck.checked) { fini(); return; } // robot : rien n'est envoyé
  btn.disabled = true; etat.className = 'avis-etat'; etat.textContent = 'Envoi en cours…';
  const publier = f.elements.publier.checked;
  envoyerWeb3Forms({
    subject: 'Avis — ' + AVIS_PARTIES[partie] + ' — Jaune-Rouge-Bleu',
    'Partie': AVIS_PARTIES[partie],
    'Utile ?': note ? AVIS_NOTES[note - 1].join(' ') + ' (' + note + '/4)' : '—',
    'Ce qui a été utile': v('utile') || '—',
    'Ce qui manque ou gêne': v('manque') || '—',
    [AVIS_USAGES[partie].titre.replace(/ \(facultatif\)$/, '')]: usages.join(', ') || '—',
    'Recommanderait': reco || '—',
    'Publication acceptée': publier ? 'Oui' : 'Non',
    'Prénom à afficher': publier ? (v('prenom') || '(sans prénom)') : '—',
    'Langue du site': avisLangue()
  }).then(fini).catch(() => {
    btn.disabled = false; etat.className = 'avis-etat err';
    etat.textContent = 'L\'envoi n\'a pas fonctionné. Vérifiez votre connexion et réessayez un peu plus tard.';
  });
}

// ---------- Témoignages choisis par l'association (temoignages.json)
function afficherTemoignages(liste) {
  [['wb', 'Bien-être'], ['acc', 'Accessibilité']].forEach(([cle, partie]) => {
    const z = document.getElementById('temoignages-' + cle); if (!z) return;
    const t = (Array.isArray(liste) ? liste : []).filter(x => x && x.partie === partie && x.texte);
    z.hidden = !t.length; if (!t.length) return;
    z.innerHTML = '<h3>Ce qu\'en disent les visiteurs</h3><div class="temoignages">' + t.map(x =>
      `<figure class="temoignage"><blockquote>« ${avisEsc(x.texte)} »</blockquote>${x.prenom ? `<figcaption>${avisEsc(x.prenom)}</figcaption>` : ''}</figure>`).join('') + '</div>';
  });
}

(function installerAvis() {
  ['wb', 'acc'].forEach(partie => {
    const z = document.getElementById('avis-' + partie); if (!z) return;
    z.innerHTML = avisFormulaireHTML(partie);
    z.querySelector('form').addEventListener('submit', e => { e.preventDefault(); avisEnvoyerFormulaire(e.target); });
  });
  if (document.getElementById('temoignages-wb') || document.getElementById('temoignages-acc'))
    fetch(AVIS_BASE + 'temoignages.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(afficherTemoignages).catch(() => {});
})();
