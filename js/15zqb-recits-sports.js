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

/* ---------- Grand Prix : le garage blanc, un contrat que l'on signe sans parler ---------- */
Object.assign(HIST_AT, { boxgp: ['#3a78c8', '#e4eef4'] });
Object.assign(HIST_PLACES, { boxgp: HT('Les garages du Grand Prix', 'The Grand Prix garages') });
persoSport('maud', 'Maud Lenoir', HT('Stratège de l\'énergie', 'Energy strategist'), { sexe: 'f', age: 33, taille: 1.68, peau: 'asief', cheveux: 'chignon', chev: 'noir', visage: { fin: 0.2, pommettes: 0.3 }, tenue: { type: 'polo', c1: 0x1a2440, c2: 0x3ad8f0, pant: 0x20242c }, coiffe: [{ type: 'audio' }] }, { skin: '#e8c8a4', hair: '#15151a', hs: 'bun', top: '#1a2440', acc: 'headset' });
recitSport('gp', {
  lieu: 'boxgp', chef: 'ines',
  depart: [
    { at: 'simu', d: { cam: 'contrat', avec: ['ines'] }, t: HT('Le contrat fait quarante pages. La première dit : Grand Prix. Tu n\'as pas lu les autres.', 'The contract is forty pages long. The first one says: Grand Prix. You haven\'t read the others.') },
    { w: 'ines', at: 'simu', d: { cam: 'deux', g: 'bras_croises', v: { sourire: 0.35 } }, t: HT('Inès Rocher, ton ingénieure. Page douze : tu me dis toujours la vérité sur la voiture. Même quand c\'est toi, le problème.', 'Inès Rocher, your engineer. Page twelve: you always tell me the truth about the car. Even when the problem is you.') },
    { at: 'boxgp', d: { cam: 'garage', avec: ['ines'] }, t: HT('Un garage blanc comme une clinique. Personne ne court, personne ne crie. {nk} voitures, et des gens qui comptent en millièmes.', 'A garage as white as a clinic. Nobody runs, nobody shouts. {nk} cars, and people who count in thousandths.') },
    { w: 'hero', at: 'boxgp', ask: [
      { t: HT('Où est ma voiture ?', 'Where\'s my car?'), fx: { rep: 1 }, then: [{ w: 'ines', at: 'boxgp', d: { cam: 'epaule', g: 'pointe', v: { sourire: 0.45 } }, t: HT('Derrière toi. Ne touche pas l\'aileron avant : il coûte plus cher que mon appartement.', 'Behind you. Don\'t touch the front wing: it costs more than my flat.') }] },
      { t: HT('Et si je me trompe ?', 'And if I make a mistake?'), fx: { rep: 1 }, then: [{ w: 'ines', at: 'boxgp', d: { cam: 'epaule', g: 'parle', v: { sourire: 0.3 } }, t: HT('Tout le monde se trompe. Ici, on le voit sur huit écrans. C\'est la seule différence.', 'Everyone makes mistakes. Here, you see them on eight screens. That\'s the only difference.') }] }
    ] }
  ],
  avance: [
    { w: 'solene', d: { cam: 'deux', avec: ['ines'], g: 'mains_dos', v: { sourire: 0.15 } }, t: HT('Solène Kervran. Je dirige l\'équipe d\'en face depuis vingt ans. J\'ai regardé ta course. Deux fois.', 'Solène Kervran. I\'ve run the team across the way for twenty years. I watched your race. Twice.') },
    { w: 'ines', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.4, haut: 0.4 } }, t: HT('Elle ne traverse jamais la voie des stands. Jamais. Continue comme ça.', 'She never crosses the pit lane. Never. Keep going like this.') }
  ],
  win: { w: 'ines', d: { cam: 'deux', avec: ['lou'], g: 'main_coeur', v: { sourire: 0.8, haut: 0.2 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Une victoire en Grand Prix. J\'avais préparé une phrase. Je l\'ai oubliée.', 'A Grand Prix win. I had a line ready. I forgot it.') },
  pod: [{ w: 'ines', d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.6 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Premier podium. Tu as du champagne dans les oreilles, et trois ingénieurs qui pleurent derrière les écrans.', 'First podium. You\'ve got champagne in your ears, and three engineers crying behind the screens.') }]
});

/* ---------- Formule électrique : une ville qui ferme ses rues pour toi ---------- */
recitSport('fe', {
  lieu: 'ville', chef: 'maud',
  depart: [
    { d: { cam: 'rue', avec: ['maud'] }, t: HT('Hier, il y avait des bus ici. Ce soir, des ouvriers poussent des blocs de béton, et l\'avenue devient une piste.', 'Yesterday there were buses here. Tonight, workers push concrete blocks into place, and the avenue becomes a track.') },
    { w: 'maud', d: { cam: 'deux', g: 'tablette', v: { sourire: 0.3 } }, t: HT('Maud Lenoir. Je m\'occupe de ta batterie. Toi, tu t\'occupes des murs. De ne pas les toucher, surtout.', 'Maud Lenoir. I look after your battery. You look after the walls. Mostly by not touching them.') },
    { d: { cam: 'voiture', avec: ['maud'] }, t: HT('La voiture attend sous son dais. Pas un bruit. Juste un câble vert, et un chiffre qui monte.', 'The car waits under its canopy. Not a sound. Just a green cable, and a number going up.') },
    { w: 'maud', d: { cam: 'gros', g: 'parle', v: { fronce: 0.15, sourire: 0.15 } }, t: HT('Le pilote parfait passe la ligne avec un pour cent. Deux pour cent, il a été trop lent. Zéro, il finit à pied.', 'The perfect driver crosses the line with one per cent. Two per cent, they were too slow. Zero, they\'re walking.') },
    { w: 'hero', ask: [
      { t: HT('Un pour cent. D\'accord.', 'One per cent. All right.'), fx: { rep: 1 }, then: [{ w: 'maud', d: { cam: 'epaule', g: 'pouce', v: { sourire: 0.5 } }, t: HT('Tout le monde dit ça avant la première course.', 'Everyone says that before their first race.') }] },
      { t: HT('Et combien de murs ?', 'And how many walls?'), fx: { rep: 1 }, then: [{ w: 'maud', d: { cam: 'epaule', g: 'pointe', v: { sourire: 0.5, haut: 0.3 } }, t: HT('Un seul. Il fait tout le tour.', 'Just one. It goes all the way round.') }] }
    ] }
  ],
  avance: [
    { w: 'maud', d: { cam: 'deux', g: 'montre', v: { sourire: 0.7, haut: 0.4 } }, t: HT('Regarde. Un virgule zéro. Tu as passé la ligne avec un pour cent. J\'encadre la courbe.', 'Look. One point zero. You crossed the line with one per cent. I\'m framing that curve.') },
    { d: { cam: 'rue', avec: ['maud'] }, t: HT('Les ouvriers rouvrent la rue. L\'un d\'eux te demande une photo devant son bloc de béton.', 'The workers reopen the street. One of them asks for a photo in front of his concrete block.') }
  ],
  win: { w: 'maud', d: { cam: 'deux', avec: ['lou'], g: 'acclame', v: { sourire: 0.9, haut: 0.4 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Première victoire, et la batterie presque vide. Presque. C\'est le plus beau mot de ce métier.', 'First win, and the battery nearly empty. Nearly. It\'s the most beautiful word in this job.') },
  pod: [{ w: 'maud', d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.7 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Premier podium, au milieu d\'un carrefour. Demain matin, il y aura un feu rouge à la place des marches.', 'First podium, in the middle of a crossroads. Tomorrow morning there\'ll be a traffic light where the steps are.') }]
});

/* ---------- Stock-car : le petit ovale de ta ville, ton nom peint à la main ---------- */
Object.assign(HIST_AT, { ovalesoir: ['#2c4278', '#ffb070'] });
Object.assign(HIST_PLACES, { ovalesoir: HT('L\'ovale, au crépuscule', 'The oval, at dusk') });
persoSport('dolly', 'Dolly Carver', HT('Chef d\'équipe', 'Crew chief'), { sexe: 'f', age: 51, taille: 1.67, corpulence: 0.25, cheveux: 'queue', chev: 0x9a7a4a, visage: { joues: 0.2, pommettes: 0.3 }, tenue: { type: 'chemisette', motif: 1, c1: 0x7a4a2a, c2: 0xe8dcc0, pant: 0x33507a }, coiffe: [{ type: 'audio' }] }, { skin: '#e0b48c', hair: '#d8b45a', hs: 'long', top: '#7a4a2a', acc: 'headset' });
recitSport('stock', {
  lieu: 'ovale', chef: 'marcel',
  depart: [
    { at: 'garage', d: { cam: 'voiture', avec: ['marcel'] }, t: HT('Une stock-car, dans un hangar en tôle. Sur la portière, ton nom. Peint au pinceau. La dernière lettre est encore fraîche.', 'A stock car, in a tin shed. On the door, your name. Painted by hand. The last letter is still wet.') },
    { w: 'marcel', at: 'garage', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.5 } }, t: HT('Marcel Aubry. J\'ai peint ton nom en grand. Comme ça, si tu tapes le mur, tout le monde saura qui c\'était.', 'Marcel Aubry. I painted your name nice and big. That way, if you hit the wall, everyone will know who it was.') },
    { at: 'ovale', d: { cam: 'tribunes', avec: ['marcel'] }, t: HT('Vendredi soir, l\'ovale de la ville. Le boulanger est là, le facteur aussi. {nk} voitures, et des tribunes qui crient des prénoms.', 'Friday night, the town oval. The baker is here, so is the postman. {nk} cars, and stands that shout first names.') },
    { w: 'hero', at: 'ovale', ask: [
      { t: HT('Et là-haut, c\'est qui ?', 'And up there, who\'s that?'), fx: { rep: 1 }, then: [{ w: 'marcel', at: 'ovale', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.25, haut: 0.3 } }, t: HT('Des gens de Varenne Sport. La grande équipe. Ils viennent manger des frites. Et regarder.', 'People from Varenne Sport. The big team. They come for the chips. And to watch.') }] },
      { t: HT('Un conseil pour le premier virage ?', 'Any tip for turn one?'), fx: { marcel: 1 }, then: [{ w: 'marcel', at: 'ovale', d: { cam: 'gros', g: 'parle', v: { sourire: 0.4 } }, t: HT('Tourne à gauche. Pour le reste, tu as toute la soirée.', 'Turn left. For the rest, you\'ve got all night.') }] }
    ] }
  ],
  avance: [
    { d: { cam: 'pylone', avec: ['marcel', 'helene'] }, t: HT('Ton numéro est resté en haut du pylône un bon moment. Tout en haut des tribunes, quelqu\'un a rangé ses jumelles et descend l\'escalier.', 'Your number stayed near the top of the pylon for a good while. At the very top of the stands, someone puts away their binoculars and comes down the stairs.') },
    { w: 'helene', d: { cam: 'deux', g: 'mains_dos', v: { sourire: 0.25 } }, t: HT('Hélène Varenne. Je te suis depuis le début de la saison. D\'en haut, on voit mieux qui réfléchit.', 'Hélène Varenne. I\'ve followed you since the start of the season. From up there, you see better who\'s thinking.') },
    { w: 'marcel', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.4, haut: 0.4 } }, t: HT('Elle n\'a pas pris de frites. C\'est sérieux.', 'She didn\'t get any chips. This is serious.') }
  ],
  win: { w: 'marcel', d: { cam: 'deux', avec: ['lou'], g: 'acclame', v: { sourire: 0.95, haut: 0.4 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Première victoire ! Ton nom, je le repeins demain. En doré. Le pinceau est déjà sorti.', 'First win! I\'m repainting your name tomorrow. In gold. The brush is already out.') },
  pod: [{ w: 'marcel', d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.7 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Dans les trois premiers. Le boulanger dit que demain, le pain est pour lui.', 'In the top three. The baker says tomorrow\'s bread is on him.') }]
});

/* ---------- Camions : les pick-up au crépuscule, l'équipe en chemise ---------- */
recitSport('truck', {
  lieu: 'ovalesoir', chef: 'dolly',
  depart: [
    { d: { cam: 'tribunes', avec: ['dolly'] }, t: HT('Le soleil descend derrière les tribunes. On sort les pick-up des remorques. Quelqu\'un accorde une guitare, quelque part.', 'The sun is going down behind the stands. The pickups come off the trailers. Someone, somewhere, is tuning a guitar.') },
    { w: 'dolly', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.4 } }, t: HT('Dolly Carver, chef d\'équipe. J\'ai peint ton nom moi-même sur la benne. Tremble pas trop : la peinture tient mieux que les pilotes.', 'Dolly Carver, crew chief. I painted your name on the bed myself. Don\'t shake too much: the paint lasts longer than the drivers.') },
    { d: { cam: 'voiture', avec: ['dolly'] }, t: HT('Une tonne et demie, une benne couverte, et autant d\'air dessous que dessus. Ça n\'a pas l\'air fait pour aller vite. Ça y va quand même.', 'A tonne and a half, a covered bed, and as much air under it as over it. It doesn\'t look built to go fast. It goes anyway.') },
    { w: 'hero', ask: [
      { t: HT('Combien de pilotes avant moi ?', 'How many drivers before me?'), fx: { rep: 1 }, then: [{ w: 'dolly', d: { cam: 'gros', g: 'parle', v: { sourire: 0.45 } }, t: HT('Neuf. Deux sont dans la grande équipe, là-haut. Les autres vendent des assurances.', 'Nine. Two are up there with the big team. The rest sell insurance.') }] },
      { t: HT('Je peux conduire en bottes ?', 'Can I drive in boots?'), fx: { rep: 1 }, then: [{ w: 'dolly', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.7 } }, t: HT('Ici ? C\'est presque obligatoire.', 'Here? It\'s practically the rule.') }] }
    ] }
  ],
  avance: [
    { w: 'dolly', d: { cam: 'deux', g: 'pointe', v: { sourire: 0.3, haut: 0.3 } }, t: HT('Ne te retourne pas. Troisième rang, veste noire. C\'est Ferrand Racing. Ils ont demandé ton âge.', 'Don\'t turn around. Third row, black jacket. That\'s Ferrand Racing. They asked how old you are.') },
    { w: 'dolly', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.5 } }, t: HT('Je leur ai dit : assez vieux pour gagner, assez jeune pour être payé moins cher. Ils ont noté les deux.', 'I told them: old enough to win, young enough to come cheap. They wrote down both.') }
  ],
  win: { w: 'dolly', d: { cam: 'deux', avec: ['lou'], g: 'cornes', v: { sourire: 0.95, haut: 0.3 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Première victoire ! Ce soir, toute l\'équipe rentre dans la benne. Moi, je conduis. Doucement.', 'First win! Tonight the whole crew rides home in the bed. I\'m driving. Slowly.') },
  pod: [{ w: 'dolly', d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.7 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Un podium avec un camion que j\'ai fini de monter à midi. On va essayer de finir à onze heures, la prochaine fois.', 'A podium with a truck I finished building at noon. Next time, let\'s try for eleven.') }]
});

/* ---------- Late models : la petite ville, le vendredi soir ; ton frère de garage et les voisins ---------- */
Object.assign(HIST_AT, { motel: ['#0a1030', '#5a3a5c'], ovaleville: ['#2c4278', '#ffb070'], ecole: ['#4a90d8', '#eaf0ee'] });
Object.assign(HIST_PLACES, { motel: HT('Un motel, quelque part', 'A motel, somewhere'), ovaleville: HT('L\'ovale du vendredi', 'The Friday oval'), ecole: HT('La piste d\'école', 'The school track') });
persoSport('jo', 'Jo Lacombe', HT('Mécano, et voisin de toujours', 'Mechanic, and lifelong neighbour'), { sexe: 'h', age: 32, taille: 1.77, corpulence: 0.35, cheveux: 'court', chev: 'roux', barbe: 0.8, visage: { rond: 0.3, joues: 0.3, nezLarge: 0.2 }, tenue: { type: 'tshirt', c1: 0x2f4a78, pant: 0x3a4458, sale: 0.6 }, coiffe: [{ type: 'casquette', c1: 0x1b2130, c2: 0xe8dcc0, filet: true }] }, { skin: '#e8b48c', hair: '#a8502a', hs: 'cap', top: '#2f4a78' });
recitSport('late', {
  lieu: 'ovaleville', chef: 'jo',
  depart: [
    { at: 'garage', d: { cam: 'baches', avec: ['jo'] }, t: HT('Le garage du bas de la rue. Trois voitures sous des bâches, et la tienne au milieu, avec des portières de trois couleurs différentes.', 'The garage at the bottom of the street. Three cars under covers, and yours in the middle, with doors in three different colours.') },
    { w: 'jo', at: 'garage', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.6 } }, t: HT('Jo Lacombe. On a grandi à deux maisons d\'ici. Maintenant je répare ce que tu casses. Comme quand on était petits, en plus cher.', 'Jo Lacombe. We grew up two houses apart. Now I fix what you break. Same as when we were kids, but pricier.') },
    { at: 'ovaleville', d: { cam: 'tribunes', avec: ['jo'] }, t: HT('Vendredi soir. Toute la rue est dans les tribunes. Ta voisine a apporté des coussins et un drapeau avec ton prénom. Mal orthographié.', 'Friday night. The whole street is in the stands. Your neighbour brought cushions and a flag with your name on it. Misspelled.') },
    { w: 'hero', at: 'ovaleville', ask: [
      { t: HT('Et si je termine dernier ?', 'And if I finish last?'), fx: { rep: 1 }, then: [{ w: 'jo', at: 'ovaleville', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.6 } }, t: HT('Elle agitera le drapeau quand même. C\'est ça, le pire.', 'She\'ll wave the flag anyway. That\'s the worst part.') }] },
      { t: HT('La voiture tiendra ?', 'Will the car hold?'), fx: { sam: 1 }, then: [{ w: 'jo', at: 'ovaleville', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.4, haut: 0.4 } }, t: HT('Elle tiendra. Le pare-chocs arrière, je promets rien.', 'It\'ll hold. The rear bumper, I promise nothing.') }] }
    ] }
  ],
  avance: [
    { w: 'jo', d: { cam: 'deux', g: 'telephone', v: { sourire: 0.4, haut: 0.6 } }, t: HT('J\'ai eu un appel. Perrin Compétition. La grosse équipe, celle avec le camion qui brille. Ils te suivent depuis trois vendredis.', 'I got a call. Perrin Compétition. The big team, the one with the shiny truck. They\'ve followed you for three Fridays.') },
    { d: { cam: 'tribunes', avec: ['jo'] }, t: HT('Tout en haut des tribunes, deux vestes propres au milieu des coussins. Ta voisine leur offre un gâteau.', 'At the top of the stands, two clean jackets among the cushions. Your neighbour is offering them cake.') }
  ],
  win: { w: 'jo', d: { cam: 'deux', avec: ['lou'], g: 'acclame', v: { sourire: 0.95, haut: 0.4 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Première victoire ! La rue entière est sur la piste. Quelqu\'un a amené un chien. Je crois que c\'est le tien.', 'First win! The whole street is on the track. Someone brought a dog. I think it\'s yours.') },
  pod: [{ w: 'jo', d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.8 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Un podium ! Ta voisine pleure. Moi aussi, mais c\'est l\'essence.', 'A podium! Your neighbour is crying. So am I, but that\'s the petrol.') }]
});

/* ---------- Legends : la piste d'école, puis la route et un motel par soir ---------- */
persoSport('rosa', 'Rosa Delgado', HT('Présidente du club, et chauffeur du car', 'Club president, and bus driver'), { sexe: 'f', age: 59, taille: 1.61, corpulence: 0.3, cheveux: 'chignon', chev: 'gris', visage: { rond: 0.4, joues: 0.3 }, tenue: { type: 'polo', c1: 0x1f4d8a, c2: 0xf0f2f5, pant: 0x3a4458 }, coiffe: [{ type: 'casquette', c1: 0x1f4d8a, c2: 0xf0f2f5 }] }, { skin: '#c99470', hair: '#a8a8a8', hs: 'cap', top: '#1f4d8a', age: 1 });
recitSport('legends', {
  lieu: 'ecole', chef: 'rosa',
  depart: [
    { d: { cam: 'bus', avec: ['rosa'] }, t: HT('Un car jaune, une piste d\'école, des petites voitures rondes comme dans un dessin animé. Le plus jeune a quatorze ans. Le plus vieux, soixante.', 'A yellow bus, a school track, little round cars straight out of a cartoon. The youngest is fourteen. The oldest, sixty.') },
    { w: 'rosa', d: { cam: 'deux', g: 'salue', v: { sourire: 0.8 } }, t: HT('Rosa Delgado. Je préside le club, je conduis le car, je fais les crêpes. Ici, tout le monde se tutoie. Même après un accrochage.', 'Rosa Delgado. I run the club, I drive the bus, I make the pancakes. Everyone\'s on first-name terms here. Even after a crash.') },
    { at: 'motel', d: { cam: 'enseigne', avec: ['rosa'] }, t: HT('Et le soir, la route. Une remorque, un motel, une piste. Le lendemain, on recommence. L\'enseigne grésille toute la nuit.', 'And in the evening, the road. A trailer, a motel, a track. The next day, we do it again. The sign buzzes all night long.') },
    { w: 'rosa', at: 'motel', d: { cam: 'gros', g: 'parle', v: { sourire: 0.4 } }, t: HT('La prime de ce soir paie la chambre de demain. Tu gagnes, tu dors dans un lit. Tu perds, tu connais déjà la banquette du car.', 'Tonight\'s prize pays for tomorrow\'s room. Win, and you sleep in a bed. Lose, and you already know the back seat of the bus.') },
    { w: 'hero', at: 'motel', ask: [
      { t: HT('Je prends la chambre.', 'I\'ll take the room.'), fx: { rep: 1 }, then: [{ w: 'rosa', at: 'motel', d: { cam: 'epaule', g: 'pouce', v: { sourire: 0.7 } }, t: HT('La sept. L\'eau chaude marche une fois sur deux. Comme les freins des autres.', 'Number seven. The hot water works half the time. Like the other drivers\' brakes.') }] },
      { t: HT('Elle est confortable, la banquette ?', 'Is the back seat comfortable?'), fx: { rep: 1 }, then: [{ w: 'rosa', at: 'motel', d: { cam: 'epaule', g: 'hausse', v: { sourire: 0.7 } }, t: HT('Non. C\'est fait exprès.', 'No. That\'s on purpose.') }] }
    ] }
  ],
  avance: [
    { at: 'motel', d: { cam: 'remorque', avec: ['rosa'] }, t: HT('Minuit. Tu comptes les billets sur le capot. La chambre, l\'essence, un train de pneus. Et il en reste.', 'Midnight. You count the notes on the bonnet. The room, the fuel, a set of tyres. And there\'s some left.') },
    { w: 'rosa', at: 'motel', d: { cam: 'deux', g: 'bras_croises', v: { sourire: 0.6 } }, t: HT('Tu vis de tes courses, maintenant. Petit, mais tu en vis. La moitié du car n\'y est jamais arrivée.', 'You\'re living off your racing now. Small, but living. Half the bus never got there.') }
  ],
  win: { w: 'rosa', d: { cam: 'deux', avec: ['lou'], g: 'applaudit', v: { sourire: 0.95, haut: 0.3 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: HT('Première victoire ! Tu fais le tour d\'honneur avec le drapeau, et tu le rends. On n\'en a qu\'un.', 'First win! You do the lap of honour with the flag, and you give it back. We only have one.') },
  pod: [{ w: 'rosa', d: { cam: 'deux', g: 'pouce', v: { sourire: 0.8 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: HT('Premier podium. La plaque est en vrai bois. C\'est mon mari qui les fait.', 'First podium. The plaque is real wood. My husband makes them.') }]
});
