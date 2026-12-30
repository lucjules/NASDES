'use strict';
/* =====================================================================
   15zqc. À CHAQUE SPORT SON HISTOIRE, SUITE (lot 16, docs/SCENES.md) : DONNÉES SEULEMENT, par famille. Même forme que 15zqb-recits-sports.js ;
   les lieux sont dans 06p-lieux-familles.js. gagne, podium : la première victoire et le premier podium, cadrés comme dans les autres sports.
   ===================================================================== */
const gagneSport = (w, g, t) => ({ w, d: { cam: 'deux', avec: ['lou'], g, v: { sourire: 0.9, haut: 0.3 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t });
const podiumSport = (w, t) => [{ w, d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.7 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t }];
Object.assign(HIST_AT, { hospi: ['#3f80cc', '#f4ead6'], boxhyper: ['#06070a', '#2a3044'], paddocktour: ['#4a88c4', '#f0e8da'], routiers: ['#3a5488', '#ffbc80'] });
Object.assign(HIST_PLACES, { hospi: HT('Le paddock des GT', 'The GT paddock'), boxhyper: HT('Le garage des Hypercars', 'The Hypercar garage'), paddocktour: HT('Le paddock du tourisme', 'The touring car paddock'), routiers: HT('Le parc des routiers', 'The truckers\' yard') });

/* ---------- 1. LE CIRCUIT ---------- */

/* GT : un client riche cherche un coéquipier rapide */
persoSport('castel', 'Edgar Castellan', HT('Client et coéquipier', 'Client and co-driver'), { sexe: 'h', age: 57, taille: 1.78, corpulence: 0.45, cheveux: 'peigne', chev: 'gris', visage: { joues: 0.3, nezLarge: 0.2 }, tenue: { type: 'pilote', c1: 0x7a1f2b, c2: 0xf0ece4, motif: 3 }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x3a2a1a }] }, { hair: '#9a9a9a', hs: 'swept', top: '#7a1f2b', acc: 'glasses', age: 1 });
recitSport('gt', {
  lieu: 'hospi', chef: 'castel',
  depart: [
    { d: { cam: 'terrasse', avec: ['castel'] }, t: HT('Un tapis, des parasols, des verres qui tintent. Ici, on regarde les courses assis. Un homme en combinaison neuve te fait signe.', 'A carpet, parasols, clinking glasses. Here, people watch races sitting down. A man in a brand-new suit waves at you.') },
    { w: 'castel', d: { cam: 'deux', g: 'parle', v: { sourire: 0.5 } }, t: HT('Edgar Castellan. J\'ai vendu des ascenseurs toute ma vie. Maintenant, je veux aller vite sur du plat.', 'Edgar Castellan. I sold lifts all my life. Now I want to go fast on the flat.') },
    { w: 'castel', d: { cam: 'epaule', g: 'main_coeur', v: { sourire: 0.35, haut: 0.3 } }, t: HT('J\'ai la voiture. Il me manque la vitesse. Toi, on m\'a dit que c\'était l\'inverse.', 'I have the car. I\'m missing the speed. I\'m told you\'re the other way round.') },
    { d: { cam: 'voiture', avec: ['castel'] }, t: HT('Elle est devant le garage. {nk} voitures au départ, et la sienne est la seule sans une rayure. Pour l\'instant.', 'It\'s outside the garage. {nk} cars on the grid, and his is the only one without a scratch. For now.') },
    { w: 'hero', ask: [
      { t: HT('Et si je l\'abîme ?', 'What if I damage it?'), fx: { rep: 1 }, then: [{ w: 'castel', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.5 } }, t: HT('Je l\'ai mise dans le mur jeudi. Tu ne peux pas faire pire. Enfin, si. Mais plus vite.', 'I put it in the wall on Thursday. You can\'t do worse. Well, you can. But faster.') }] },
      { t: HT('Vous attendez quoi de moi ?', 'What do you expect from me?'), fx: { rep: 1 }, then: [{ w: 'castel', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.4 } }, t: HT('Que tu me dises la vérité sur mes chronos. Mes invités, eux, applaudissent tout.', 'To tell me the truth about my lap times. My guests clap at everything.') }] }
    ] }
  ],
  avance: [
    { w: 'berenice', d: { cam: 'deux', avec: ['castel'], g: 'mains_dos', v: { sourire: 0.2 } }, t: HT('Bérénice Arbelot. Je dirige une équipe d\'usine. J\'ai comparé tes tours à ceux de mes pilotes. Ils n\'ont pas aimé la réunion.', 'Bérénice Arbelot. I run a works team. I compared your laps with my drivers\'. They didn\'t enjoy the meeting.') },
    { w: 'castel', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.45, haut: 0.4 } }, t: HT('Un contrat d\'usine… Je t\'ai trouvé avant elle. Note-le quelque part. Moi, je l\'ai déjà fait encadrer.', 'A works contract… I found you before she did. Write that down somewhere. I\'ve already had it framed.') }
  ],
  win: gagneSport('castel', 'acclame', HT('On a gagné ! Enfin, toi. Mais c\'est mon nom sur la portière, et je compte en abuser tout l\'hiver.', 'We won! Well, you did. But it\'s my name on the door, and I plan to abuse that all winter.')),
  pod: podiumSport('castel', HT('Un podium. J\'ai quarante invités sur la terrasse et pas un seul qui comprend le règlement. Ils sont fous de joie.', 'A podium. I\'ve got forty guests on the terrace and not one who understands the rules. They\'re over the moon.'))
});

/* Endurance : un casque posé sur un lit de camp */
recitSport('endu', {
  lieu: 'stands', chef: 'berenice',
  depart: [
    { d: { cam: 'lit', avec: ['berenice', 'noa'] }, t: HT('Trois heures du matin, une pluie fine. Ton casque est posé sur un lit de camp. Le lit est fait. Personne n\'a dormi dedans.', 'Three in the morning, light rain. Your helmet sits on a camp bed. The bed is made. Nobody has slept in it.') },
    { w: 'berenice', d: { cam: 'deux', g: 'parle', v: { sourire: 0.15 } }, t: HT('Bérénice Arbelot. En endurance, on ne te demande pas d\'être rapide. On te demande de l\'être encore à l\'aube.', 'Bérénice Arbelot. In endurance, nobody asks you to be fast. We ask you to still be fast at dawn.') },
    { w: 'noa', d: { cam: 'epaule', g: 'accoude', o: { y: 1.02 }, v: { sourire: 0.4 } }, t: HT('Noa, ton coéquipier. On partage la voiture, le siège et les sandwiches. Je prends toujours celui au thon. Désolé.', 'Noa, your co-driver. We share the car, the seat and the sandwiches. I always take the tuna one. Sorry.') },
    { d: { cam: 'roue', avec: ['berenice', 'noa'] }, t: HT('Derrière les toits, la grande roue tourne toute la nuit. Les mécanos dorment assis, sur les pneus du prochain arrêt.', 'Behind the roofs, the big wheel turns all night. The mechanics sleep sitting up, on the tyres for the next stop.') },
    { w: 'hero', ask: [
      { t: HT('Comment on tient toute la nuit ?', 'How do you last the whole night?'), fx: { rep: 1 }, then: [{ w: 'berenice', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.3 } }, t: HT('On ne pense qu\'au prochain relais. Celui d\'après n\'existe pas. C\'est un mensonge, mais il marche.', 'You only think of the next stint. The one after doesn\'t exist. It\'s a lie, but it works.') }] },
      { t: HT('Et les 24 Heures des Peupliers ?', 'And the Peupliers 24 Hours?'), fx: { rep: 1 }, then: [{ w: 'berenice', d: { cam: 'gros', g: 'mains_dos', v: { triste: 0.1, haut: 0.3 } }, t: HT('J\'y ai fini deuxième. Quatre fois. Alors on ne prononce pas ce nom avant le petit déjeuner.', 'I\'ve finished second there. Four times. So we don\'t say that name before breakfast.') }] }
    ] }
  ],
  avance: [
    { w: 'noa', d: { cam: 'deux', avec: ['berenice'], g: 'pointe', v: { sourire: 0.6, haut: 0.4 } }, t: HT('Regarde ce qu\'elle a accroché au mur du stand. Une invitation. Les Peupliers. Vingt-quatre heures. Avec nos deux noms.', 'Look what she pinned to the pit wall. An invitation. The Peupliers 24 Hours. With both our names on it.') },
    { w: 'berenice', d: { cam: 'gros', g: 'tient_devant', obj: 'papier', v: { sourire: 0.35 } }, t: HT('J\'ai rayé « deuxième » de mon vocabulaire. Dormez. C\'est un ordre, et c\'est le dernier qui sera agréable.', 'I\'ve crossed "second" out of my vocabulary. Sleep. That\'s an order, and it\'s the last pleasant one.') }
  ],
  win: gagneSport('berenice', 'main_coeur', HT('Première victoire. Les mécanos pleurent, et ils diront que c\'est la fatigue. Laisse-les dire.', 'First win. The mechanics are crying, and they\'ll say it\'s the tiredness. Let them.')),
  pod: podiumSport('berenice', HT('Sur le podium. Tu as le visage noir, les yeux rouges, et un sourire de gosse. C\'est la tenue officielle.', 'On the podium. Black face, red eyes, and a kid\'s smile. That\'s the official uniform.'))
});

/* Hypercars : le garage noir, les disques encore rouges */
persoSport('thea', 'Théa Vandel', HT('Cheffe ingénieure', 'Chief engineer'), { sexe: 'f', age: 44, taille: 1.74, peau: 'noire', teint: 0xffe0cc, cheveux: 'court', chev: 'noir', visage: { fin: 0.3, pommettes: 0.4 }, tenue: { type: 'polo', c1: 0x20222c, c2: 0x7b4dd6, pant: 0x16181d }, coiffe: [{ type: 'audio' }] }, { skin: '#7a4a30', hair: '#141414', hs: 'short', top: '#20222c', acc: 'headset' });
recitSport('hyper', {
  lieu: 'boxhyper', chef: 'thea',
  depart: [
    { d: { cam: 'disques', avec: ['thea'] }, t: HT('Un garage noir. La voiture vient de rentrer. On a baissé les lumières pour mieux voir : les disques de frein brillent encore, tout rouges.', 'A black garage. The car has just come in. They turned the lights down to see better: the brake discs are still glowing, bright red.') },
    { w: 'thea', d: { cam: 'deux', g: 'bras_croises', v: { sourire: 0.2 } }, t: HT('Théa Vandel. Huit cents degrés. N\'approche pas la main. Un stagiaire a essayé. Il travaille aux ressources humaines, maintenant.', 'Théa Vandel. Eight hundred degrees. Keep your hand away. An intern tried once. He works in human resources now.') },
    { d: { cam: 'ecrans', avec: ['thea'] }, t: HT('Des ingénieurs par rangées. Chacun surveille une seule chose. L\'un d\'eux ne regarde que ta roue avant gauche. Toute la journée.', 'Engineers in rows. Each watches a single thing. One of them only looks at your front left wheel. All day long.') },
    { w: 'hero', ask: [
      { t: HT('Et moi, qui me surveille ?', 'And who watches me?'), fx: { rep: 1 }, then: [{ w: 'thea', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.4 } }, t: HT('Moi. Ton cœur est à cent douze en ce moment. Respire.', 'I do. Your heart rate is a hundred and twelve right now. Breathe.') }] },
      { t: HT('Elle a un point faible ?', 'Does it have a weak point?'), fx: { rep: 1 }, then: [{ w: 'thea', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.45 } }, t: HT('Oui. Entre le volant et le siège. Ne le prends pas mal, c\'est vrai pour tout le monde.', 'Yes. Between the wheel and the seat. Don\'t take it badly, it\'s true for everyone.') }] }
    ] }
  ],
  avance: [
    { w: 'thea', d: { cam: 'deux', g: 'tablette', obj: 'tablette', v: { sourire: 0.4 } }, t: HT('J\'ai passé la nuit sur une simulation. Les 24 Heures des Peupliers, mille fois, avec tes chiffres. On en gagne quatre cent douze.', 'I spent the night on a simulation. The Peupliers 24 Hours, a thousand times, with your numbers. We win four hundred and twelve.') },
    { w: 'thea', d: { cam: 'gros', g: 'poing', v: { sourire: 0.35, haut: 0.3 } }, t: HT('Il reste une place au mur, à côté des autres plaques. J\'ai déjà mesuré.', 'There\'s one space left on the wall, next to the other plaques. I\'ve already measured it.') }
  ],
  win: gagneSport('thea', 'poing', HT('Première victoire. La marge d\'erreur était de deux pour cent. J\'ai adoré ces deux pour cent.', 'First win. The margin of error was two per cent. I loved those two per cent.')),
  pod: podiumSport('thea', HT('Premier podium. L\'ingénieur de la roue avant gauche demande un autographe. Sur la roue.', 'First podium. The front left wheel engineer wants an autograph. On the wheel.'))
});

/* Tourisme : les tentes serrées, et un rival qui ne s'arrête jamais de parler */
persoSport('nour', 'Nour Khelifi', HT('Cheffe d\'équipe, ancienne pilote', 'Team boss, former driver'), { sexe: 'f', age: 46, taille: 1.65, peau: 'claire', teint: 0xd9ab80, cheveux: 'queue', chev: 'noir', visage: { pommettes: 0.3, rond: 0.2 }, tenue: { type: 'polo', c1: 0x7a1f2b, c2: 0xf0ece4, pant: 0x2a2f3a } }, { skin: '#c48a64', hair: '#1a1210', hs: 'tied', top: '#7a1f2b' });
persoSport('gus', 'Gus Péralta', HT('Ton rival de la tente d\'à côté', 'Your rival from the tent next door'), { sexe: 'h', age: 33, taille: 1.8, corpulence: 0.25, cheveux: 'epais', chev: 'brun', barbe: 0.35, visage: { bouche: 0.3, machoire: 0.2 }, tenue: { type: 'pilote_ouverte', c1: 0xe8a21c, c2: 0x15171c, motif: 4 } }, { hair: '#2b1a10', hs: 'swept', top: '#e8a21c' });
recitSport('tour', {
  lieu: 'paddocktour', chef: 'nour',
  depart: [
    { d: { cam: 'tentes', avec: ['nour', 'gus'] }, t: HT('Les tentes se touchent, les portières aussi. {nk} voitures, et tout le monde entend les excuses de tout le monde.', 'The tents touch, and so do the doors. {nk} cars, and everybody hears everybody\'s excuses.') },
    { w: 'nour', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.4 } }, t: HT('Nour Khelifi. J\'ai couru ici douze ans. Règle numéro un : on touche, mais on ne pousse pas. Règle numéro deux : c\'est toujours l\'autre qui a poussé.', 'Nour Khelifi. I raced here for twelve years. Rule one: you can touch, but you don\'t push. Rule two: it was always the other one who pushed.') },
    { w: 'gus', d: { cam: 'epaule', g: 'hausse', v: { sourire: 0.7 } }, t: HT('Gus Péralta, la tente d\'à côté. Joli rétroviseur. Profites-en, il te reste jusqu\'à dimanche.', 'Gus Péralta, the tent next door. Nice wing mirror. Enjoy it, you\'ve got until Sunday.') },
    { w: 'hero', ask: [
      { t: HT('Tu le verras de derrière.', 'You\'ll be seeing it from behind.'), fx: { rep: 1, riv: 1 }, then: [{ w: 'gus', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.85, haut: 0.3 } }, t: HT('Ah ! Celui-là, je l\'aime bien. Je vais l\'abîmer doucement.', 'Ha! I like this one. I\'ll break you in gently.') }] },
      { t: HT('Et ces plaques de plomb, là ?', 'And those lead plates over there?'), fx: { rep: 1 }, then: [{ w: 'nour', d: { cam: 'lest', g: 'pointe', v: { sourire: 0.4 } }, t: HT('Le lest. Quand tu gagnes, on alourdit ta voiture. C\'est la seule médaille qui pèse quarante kilos.', 'Ballast. When you win, they make your car heavier. It\'s the only medal that weighs forty kilos.') }] }
    ] }
  ],
  avance: [
    { w: 'gus', d: { cam: 'deux', avec: ['nour'], g: 'bras_croises', v: { sourire: 0.25, haut: 0.3 } }, t: HT('Un type d\'une usine est passé. Il a demandé la tente d\'à côté. La mienne, je me suis dit. Non. La tienne.', 'A man from a works team came by. He asked for the tent next door. Mine, I thought. No. Yours.') },
    { w: 'nour', d: { cam: 'gros', g: 'tient_devant', obj: 'papier', v: { sourire: 0.5 } }, t: HT('Un volant d\'usine à la clé. Il veut encore voir trois courses. Et tes deux rétroviseurs à l\'arrivée.', 'There\'s a works seat at stake. He wants to see three more races. And both your mirrors at the finish.') }
  ],
  win: gagneSport('nour', 'acclame', HT('Première victoire ! Va chercher ton lest, va. Je n\'ai jamais été aussi contente de porter du plomb.', 'First win! Go and get your ballast. I\'ve never been so happy to carry lead.')),
  pod: podiumSport('nour', HT('Podium. Et les deux rétroviseurs. Gus en a perdu un, il dit que c\'est une évolution aérodynamique.', 'Podium. With both mirrors. Gus lost one, he says it\'s an aero upgrade.'))
});

/* Poids lourds : un routier te prête son vieux camion */
persoSport('raoul', 'Raoul Bastide', HT('Routier, propriétaire du camion', 'Trucker, and owner of the truck'), { sexe: 'h', age: 59, taille: 1.84, corpulence: 1, barbe: 1, cheveux: 'court', chev: 'gris', visage: { nezLarge: 0.4, joues: 0.4 }, tenue: { type: 'chemise', c1: 0x9a3a2a, pant: 0x33507a }, coiffe: [{ type: 'casquette', c1: 0x2a4a3a, c2: 0xe8e4d8, filet: true }] }, { hair: '#8a8a8a', hs: 'cap', top: '#9a3a2a', age: 1 });
recitSport('heavy', {
  lieu: 'routiers', chef: 'raoul',
  depart: [
    { d: { cam: 'voiture', avec: ['raoul'] }, t: HT('Cinq tonnes, un million de kilomètres. Il a livré des tomates, des pianos et un cirque. Dimanche, il court.', 'Five tonnes, a million kilometres. It has delivered tomatoes, pianos and a circus. On Sunday, it races.') },
    { w: 'raoul', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.5 } }, t: HT('Raoul Bastide. C\'est mon camion. Je te le prête. S\'il a une rayure, elle était là. S\'il en a deux, on en parle.', 'Raoul Bastide. That\'s my truck. I\'m lending it to you. If it has one scratch, it was there before. If it has two, we\'ll talk.') },
    { w: 'raoul', d: { cam: 'epaule', g: 'parle', v: { sourire: 0.25, haut: 0.3 } }, t: HT('Freine avant. Quand tu penses que c\'est trop tôt, c\'est déjà un peu tard. Et arrose les freins, sinon ils fument plus que moi.', 'Brake early. When you think it\'s too soon, it\'s already a bit late. And cool the brakes with water, or they\'ll smoke more than I do.') },
    { d: { cam: 'grill', avec: ['raoul'] }, t: HT('Le grill fume, les klaxons répondent aux klaxons. {nk} camions au départ, et une seule file d\'attente : celle des saucisses.', 'The grill is smoking, horns answer horns. {nk} trucks on the grid, and only one queue: the one for sausages.') },
    { w: 'hero', ask: [
      { t: HT('Pourquoi vous me le prêtez ?', 'Why are you lending it to me?'), fx: { rep: 1 }, then: [{ w: 'raoul', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.4 } }, t: HT('Mon dos ne veut plus. Lui, il a encore envie. Il fallait bien que quelqu\'un monte.', 'My back has had enough. The truck hasn\'t. Somebody had to climb in.') }] },
      { t: HT('Un jour, j\'aurai le mien.', 'One day I\'ll have my own.'), fx: { rep: 2 }, then: [{ w: 'raoul', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.65 } }, t: HT('J\'ai dit la même chose à ton âge. J\'ai mis onze ans. Essaie de faire mieux.', 'I said the same thing at your age. It took me eleven years. Try to do better.') }] }
    ] }
  ],
  avance: [
    { w: 'raoul', d: { cam: 'deux', g: 'tient_devant', obj: 'carnet', v: { sourire: 0.4 } }, t: HT('J\'ai fait les comptes. Tes primes, moins le gasoil, moins les saucisses. Il ne te manque plus beaucoup pour ton propre camion.', 'I did the sums. Your prize money, minus diesel, minus sausages. You\'re not far off a truck of your own.') },
    { d: { cam: 'gros', avec: ['raoul'], qui: { h: { g: 'tient_devant', v: { sourire: 0.5, haut: 0.3 }, vers: [0, 1.0, 0.4] } } }, t: HT('Il pose une vieille clé dans ta main. Pas celle du camion. Celle de son garage. « Il te faudra bien une place où le mettre. »', 'He puts an old key in your hand. Not the truck\'s. His garage\'s. "You\'ll need somewhere to park it."') }
  ],
  win: gagneSport('raoul', 'acclame', HT('Première victoire ! Tu entends les klaxons ? Il y en a pour jusqu\'à minuit. Les voisins sont prévenus depuis 1998.', 'First win! Hear those horns? They\'ll go on till midnight. The neighbours were warned back in 1998.')),
  pod: podiumSport('raoul', HT('Un podium avec mon vieux camion. Je vais lui offrir une vidange. À toi, une saucisse. Chacun son carburant.', 'A podium with my old truck. It gets an oil change. You get a sausage. To each their fuel.'))
});

/* Monoplaces d'ovale : un ancien te fait marcher le long du mur (lieu : speedway, 06o) */
persoSport('wendell', 'Wendell Pike', HT('Ancien vainqueur des 500', 'Former winner of the 500'), { sexe: 'h', age: 74, taille: 1.74, peau: 'agee', teint: 0xe8c4a4, cheveux: 'court', chev: 'blanc', visage: { fin: 0.3, nezLong: 0.3, oreilles: 0.4 }, tenue: { type: 'chemisette', motif: 1, c1: 0xf0ece0, c2: 0x1f4d8a, pant: 0x6a6456 }, coiffe: [{ type: 'casquette', c1: 0x1f4d8a, c2: 0xf0ece0 }] }, { skin: '#e8c4a4', hair: '#e8e8e4', hs: 'cap', top: '#f0ece0', age: 1 });
recitSport('indy', {
  lieu: 'speedway', chef: 'wendell',
  depart: [
    { d: { cam: 'mur', avec: ['wendell'] }, t: HT('Le Grand Ovale se remplit. Un vieil homme t\'attend au bord de la piste. Lui, il ne regarde pas les tribunes. Il regarde le mur, comme on regarde un cheval.', 'The Big Oval is filling up. An old man is waiting at the edge of the track. He isn\'t looking at the stands. He\'s looking at the wall, the way you\'d look at a horse.') },
    { w: 'wendell', d: { cam: 'deux', g: 'montre', v: { sourire: 0.3 } }, t: HT('Wendell Pike. Marche avec moi. Personne ne devrait rouler à trois cent cinquante à côté d\'un mur sans lui avoir dit bonjour.', 'Wendell Pike. Walk with me. Nobody should do two hundred and twenty miles an hour next to a wall without saying hello to it first.') },
    { w: 'wendell', d: { cam: 'epaule', g: 'pointe', v: { sourire: 0.15, haut: 0.3 } }, t: HT('Tu vois ces traces noires ? Chacune, c\'est quelqu\'un qui a cru avoir encore dix centimètres. Celle-là, c\'est la mienne. 1979.', 'See those black marks? Each one is somebody who thought they had four more inches. That one\'s mine. 1979.') },
    { w: 'hero', ask: [
      { t: HT('Et vous êtes revenu ?', 'And you came back?'), fx: { rep: 1 }, then: [{ w: 'wendell', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.5 } }, t: HT('L\'année d\'après. J\'ai gagné les 500. Le mur n\'a pas de mémoire. Toi, il faut que tu en aies.', 'The year after. I won the 500. The wall has no memory. You need to have one.') }] },
      { t: HT('Comment on passe tout près sans le toucher ?', 'How do you run close without touching?'), fx: { rep: 1 }, then: [{ w: 'wendell', d: { cam: 'gros', g: 'parle', v: { sourire: 0.4 } }, t: HT('Tu ne le regardes pas. Tu regardes où tu veux aller. Ça marche aussi pour le reste.', 'You don\'t look at it. You look where you want to go. Works for everything else too.') }] }
    ] }
  ],
  avance: [
    { w: 'wendell', d: { cam: 'deux', g: 'tient_devant', obj: 'papier', v: { sourire: 0.4 } }, t: HT('J\'ai gardé ça pour quelqu\'un. Mon billet d\'engagement aux 500 du Grand Ovale. J\'ai demandé qu\'on en imprime un à ton nom.', 'I\'ve been keeping this for someone. My entry slip for the Big Oval 500. I asked them to print one with your name on it.') },
    { d: { cam: 'mur', avec: ['wendell'] }, t: HT('Quarante mille personnes, et il n\'en voit aucune. Il regarde le mur, puis toi, puis le mur. On dirait qu\'il fait les présentations.', 'Forty thousand people, and he doesn\'t see one of them. He looks at the wall, then at you, then at the wall. As if he were introducing you.') }
  ],
  win: gagneSport('wendell', 'main_coeur', HT('Première victoire. J\'ai retiré ma casquette. La dernière fois, c\'était pour un mariage.', 'First win. I took my cap off. Last time I did that was for a wedding.')),
  pod: podiumSport('wendell', HT('Dans les trois. Et pas une trace sur le mur. Il m\'a dit de te féliciter.', 'Top three. And not a mark on the wall. It told me to congratulate you.'))
});
