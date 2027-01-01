# OVALIA — état actuel (généré)

Généré le 2027-01-01 par `node tools/inventaire.js --write` depuis les fichiers du dépôt. Ne pas éditer à la main : relancer la commande. Les documents datés (analyses, lots, refonte) décrivent leur époque ; en cas de contradiction, ce fichier et le code font foi.

| Mesure | Valeur |
|---|---|
| Scripts du jeu (`js/`) | 245 fichiers, 64119 lignes |
| Balises `<script>` (`index.html`) | 246 (dont 245 en `defer`, 1 synchrone : progression de chargement) |
| Précache service worker | 283 fichiers, 10.66 Mio (sondes HEAD, seuls les changés retéléchargés) |
| Voix enregistrées | 110 fichiers, 16.05 Mio (hors précache, téléchargement explicite) |
| `innerHTML` dans `js/` | 208 occurrences, `escH` ×469 ; puits classés point par point : [`docs/XSS.md`](XSS.md) |
| `Math.random` dans `js/` | 155 occurrences (effets/ambiance compris ; frontière du déterminisme dans le README) |
| Documentation (`docs/**/*.md`) | 129 fichiers |
| Protocole salon | `NET_VER 10` (les versions ne se mélangent pas) |
| SQL fournis non appliqués | `docs/supabase/ovalia-5-moderation.sql`, `docs/supabase/ovalia-6-classements-mode.sql`, `docs/supabase/ovalia-7-reports.sql` |

Produit (vérifié jeu chargé par `tools/harness/inventory.js`, pas comptable statiquement) : 87 circuits, 25 disciplines, 25 catégories, au moins 80 trophées, 60 carrières au plus, 12 circuits créés au plus, salons jusqu'à 8 pilotes, classements du monde par catégorie/circuit et par mode de conduite (tableaux par mode ouverts par `ovalia-6-classements-mode.sql`, à appliquer par l'auteur).
