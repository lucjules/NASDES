'use strict';
/* =====================================================================
   15zqb. À CHAQUE SPORT SON HISTOIRE (lot 16, docs/SCENES.md) : DONNÉES SEULEMENT. Le moteur est dans 13h-recit.js (Recit.next, Recit.scene).
   recitSport(cat, { lieu, chef, win, pod, depart, avance }) :
     lieu : où se passent les moments de ce sport ('@sport') ; chef : celui qui te parle ici, à la place d'Odile (clé de HIST_WHO) ;
     depart : la scène d'arrivée dans ce sport (une fois, à la première manche) ; avance : ce qui te fait avancer (après un bon résultat) ;
     win, pod : ses mots à ta première victoire, à ton premier podium.
   Un personnage nouveau : HIST_WHO (nom, rôle, portrait de secours) et HIST_LOOK (son vrai visage).
   ===================================================================== */
HT('au téléphone', 'on the phone');
const RECIT_SPORT = {}, LIEU_SPORT = { kart: 'tilleuls' };
const recitSport = (cat, o) => { RECIT_SPORT[cat] = o; LIEU_SPORT[cat] = o.lieu; };
const persoSport = (k, n, r, look, f) => { HIST_WHO[k] = { n, r, f: Object.assign({ skin: '#d8a982', hair: '#3a2a20', hs: 'short', top: '#3a4a5a', acc: '' }, f) }; HIST_LOOK[k] = look; };

/* ---------- Formule régionale : un simulateur, un contrat posé sur la table ---------- */
Object.assign(HIST_AT, { simu: ['#0b1020', '#2a3a5c'], espoirs: ['#28405e', '#d8c8a8'] });
Object.assign(HIST_PLACES, { simu: HT('Le simulateur', 'The simulator'), espoirs: HT('Le paddock des Espoirs', 'The Espoirs paddock') });
recitSport('freg', {
  lieu: 'paddock', chef: 'ines',
  depart: [
    { at: 'simu', d: { cam: 'ecran', avec: ['ines'] }, t: HT('Une salle sans fenêtre. Trois écrans, un baquet, un volant couvert de boutons. Tes mains sont moites avant le premier virage.', 'A room with no windows. Three screens, a seat, a wheel covered in buttons. Your palms are sweating before the first corner.') },
    { w: 'ines', at: 'simu', d: { cam: 'deux', g: 'bras_croises', v: { sourire: 0.1, haut: 0.2 } }, t: HT('Inès Rocher. Tu m\'as fait vingt tours. Je n\'ai pas regardé le meilleur. J\'ai regardé le pire.', 'Inès Rocher. You gave me twenty laps. I didn\'t look at the best one. I looked at the worst.') },
    { at: 'simu', d: { cam: 'contrat', avec: ['ines'] }, t: HT('Sur la table, un contrat d\'une saison en Formule régionale. Ton nom est déjà imprimé. Sans faute.', 'On the table, a one-season Regional Formula contract. Your name is already printed. Spelled right.') },
    { w: 'hero', at: 'simu', ask: [
      { t: HT('Où est-ce que je signe ?', 'Where do I sign?'), fx: { rep: 1 }, then: [{ w: 'ines', at: 'simu', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.45 } }, t: HT('En bas. Et lis le reste, un jour. Il y a des choses drôles page quatre.', 'At the bottom. And read the rest some day. There are funny bits on page four.') }] },
      { t: HT('Qui d\'autre voit mes chronos ?', 'Who else sees my lap times?'), fx: { rep: 1 }, then: [{ w: 'ines', at: 'simu', d: { cam: 'gros', g: 'parle', v: { sourire: 0.25, haut: 0.3 } }, t: HT('Toutes les équipes d\'au-dessus. C\'est pour ça que tu es là. Et moi aussi.', 'Every team above us. That\'s why you\'re here. Me too.') }] }
    ] },
    { at: 'paddock', d: { cam: 'camions', avec: ['ines'] }, t: HT('Le paddock est calme. {nk} monoplaces, des camions alignés au cordeau, et deux visages connus derrière la barrière.', 'The paddock is quiet. {nk} single-seaters, trucks parked in a perfect line, and two familiar faces behind the barrier.') }
  ],
  avance: [
    { d: { cam: 'large', avec: ['ines'] }, t: HT('Devant ton auvent, deux personnes à badge regardent ta voiture. Elles notent ton numéro, et repartent sans un mot.', 'Outside your awning, two people with badges look at your car. They write down your number and leave without a word.') },
    { w: 'ines', d: { cam: 'gros', g: 'parle', v: { sourire: 0.35 } }, t: HT('Une équipe de Formule Espoirs. Il leur manque un volant pour l\'an prochain. Ne change rien. Surtout pas maintenant.', 'A Formula Espoirs team. They need a driver for next year. Don\'t change a thing. Especially not now.') }
  ],
  win: { w: 'ines', d: { cam: 'deux', avec: ['lou'], g: 'tablette', v: { sourire: 0.6 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Première victoire. J\'ai tracé la courbe de ta saison. Elle monte. J\'aime bien les courbes qui montent.', 'First win. I plotted the curve of your season. It goes up. I like curves that go up.') },
  pod: [{ w: 'ines', d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.6 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Premier podium. Garde la coupe, je garde les données. On verra qui les relit le plus souvent.', 'First podium. You keep the trophy, I keep the data. Let\'s see who looks at theirs more often.') }]
});

/* ---------- Formule Espoirs : le même paddock que les grands, de l'autre côté du grillage ---------- */
persoSport('keller', 'Armand Keller', HT('Recruteur', 'Talent scout'), { sexe: 'h', age: 54, taille: 1.8, cheveux: 'peigne', chev: 'gris', visage: { fin: 0.3, nezLong: 0.4 }, tenue: { type: 'costume', c1: 0x2a2f3a, c2: 0x7a1f2b }, acc: [{ type: 'badge' }] }, { hair: '#8a8a8a', hs: 'swept', top: '#2a2f3a', age: 1 });
recitSport('fesp', {
  lieu: 'espoirs', chef: 'ines',
  depart: [
    { d: { cam: 'grillage', avec: ['ines', 'keller'] }, t: HT('De l\'autre côté du grillage, les camions du Grand Prix. On entend leurs moteurs. Ta voiture est à trente mètres des leurs, et à une marche.', 'On the other side of the fence, the Grand Prix trucks. You can hear their engines. Your car is thirty metres from theirs, and one step away.') },
    { w: 'ines', d: { cam: 'deux', g: 'parle', v: { sourire: 0.15 } }, t: HT('{nk} voitures identiques. Personne ici n\'a d\'excuse. C\'est fait exprès.', '{nk} identical cars. Nobody here has an excuse. That\'s the whole idea.') },
    { w: 'keller', d: { cam: 'epaule', g: 'tablette', v: { sourire: 0.2, haut: 0.3 } }, t: HT('Armand Keller. Je cherche un pilote pour l\'équipe d\'au-dessus. Fais comme si je n\'étais pas là.', 'Armand Keller. I\'m looking for a driver for the team above. Pretend I\'m not here.') },
    { w: 'hero', ask: [
      { t: HT('Et si je gagne ?', 'And if I win?'), fx: { rep: 1 }, then: [{ w: 'keller', d: { cam: 'gros', g: 'mains_dos', v: { sourire: 0.4 } }, t: HT('Alors je reviendrai. Avec un stylo.', 'Then I\'ll be back. With a pen.') }] },
      { t: HT('Quelle équipe ?', 'Which team?'), fx: { rep: 1 }, then: [{ w: 'keller', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.3 } }, t: HT('Celle dont tu entends les moteurs.', 'The one whose engines you can hear.') }] }
    ] }
  ],
  avance: [
    { w: 'keller', d: { cam: 'deux', avec: ['ines'], g: 'parle', v: { sourire: 0.25 } }, t: HT('J\'ai montré tes tours à ma patronne. Elle n\'a rien dit. Chez elle, c\'est un compliment.', 'I showed your laps to my boss. She said nothing. From her, that\'s a compliment.') },
    { d: { cam: 'gros', avec: ['ines', 'keller'], qui: { h: { g: 'tient_devant', obj: 'licence', v: { haut: 0.5, sourire: 0.4 }, vers: [0, 1.0, 0.4] } } }, t: HT('Il te tend une carte de visite. Au dos, un numéro écrit à la main, et un seul mot : « Dimanche. »', 'He hands you a business card. On the back, a handwritten number, and a single word: "Sunday."') }
  ],
  win: { w: 'ines', d: { cam: 'deux', avec: ['lou'], g: 'poing', v: { sourire: 0.7 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Victoire. Derrière le grillage, trois ingénieurs de Grand Prix ont levé la tête. Trois. J\'ai compté.', 'A win. Behind the fence, three Grand Prix engineers looked up. Three. I counted.') },
  pod: [{ w: 'ines', d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.6 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Premier podium, juste sous celui des grands. Regarde bien : il n\'y a qu\'un escalier entre les deux.', 'First podium, right below the big one. Look closely: there\'s only one staircase between them.') }]
});
