# Documents historiques — index

Le dépôt garde ses journaux de bord (audits, analyses, plans, lots, refonte) : ils expliquent **pourquoi** le jeu est
comme il est, mais ne décrivent pas forcément le jeu **actuel**. En cas de contradiction, [`ETAT.md`](ETAT.md) (généré),
le README (encadré d'état) et le code font foi.

## Datés / historiques (ne pas prendre comme référence actuelle)

- Audits : `AUDIT.md`, `AUDIT_3.md` … `AUDIT_8.md`, `AUDIT_8_SYNTHESE.md`, `AUDIT_JOUEUR.md`, `AUDIT_JOUEUR_2.md`,
  `CORRECTIONS_6.md`, et les dossiers `audit-3/`, `audit-5/`, `audit-7/`, `audit-joueur/`, `audit-joueur-2/`.
- Analyses : `ANALYSE_CODE.md`, `ANALYSE_OUTILLEE.md`, `ANALYSE_JOUEUR.md`, `ANALYSE-QUALIFS.md`.
- Plans et prompts d'époque : `PLAN_EVOLUTION.md`, `PLAN_REFONTE.md`, `PROMPT_REFONTE.md`, `plan/`, `refonte/`, `lots/`.
- Restes à faire d'époque : `SALLES-RESTE.md`, `SUITE-VOLANT-REPLAYS.md`, section « Reste à faire » de `TESTS-RAPIDES.md`.

Chaque document historique de premier niveau porte une bannière « bannière ajoutée » ; `tools/harness/statique.js`
(section H) échoue si elle disparaît. Tout nouveau document daté doit porter la même bannière et être ajouté ici.

## Vivants (référence)

`ETAT.md` (généré par `node tools/inventaire.js --write`), `VIE-PRIVEE.md`, `XSS.md`, `GLOSSAIRE.md`, `REPORTS.md`,
`PUBLIER.md`, `TESTS-RAPIDES.md` (hors section datée), `../supabase/EN-LIGNE.md`, et les fiches par système
(`SALLES.md`, `VOLANT.md`, `QUALIFICATIONS.md`, …) quand elles décrivent le comportement actuel.

## SQL en ligne : état d'application (1er janvier 2027)

- `supabase/ovalia-1` … `ovalia-4` : appliqués (base en ligne).
- `docs/supabase/ovalia-5-moderation.sql` et `ovalia-6-classements-mode.sql` : **appliqués par l'auteur**
  (modération/blocage/signalement, classements par mode de conduite ouverts).
- `docs/supabase/ovalia-7-reports.sql` (rapports de bug avec capture) : **pas encore appliqué** ; le client garde
  les rapports sur l'appareil et réessaie, sans perte ni promesse fausse.
