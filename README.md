# CGSuite - Plateforme SaaS Multi-Tenant de Pilotage Budgétaire

CGSuite est un outil SaaS (Software as a Service) haut de gamme de pilotage budgétaire et de comptabilité analytique. Il est édité et exploité par un cabinet de conseil pour accompagner de multiples entreprises clientes au travers d'un modèle d'habilitation et de cloisonnement technique particulièrement rigoureux.

---

## 🚀 Fonctionnalités Majeures

1. **Architecture Multi-Tenant Stricte (3 Niveaux)** :
   - **Niveau 1 - SuperAdmin (Cabinet)** : Gestion globale des entreprises (création, suspension), audits d'accès traverses unifiés.
   - **Niveau 2 - Administrateur de l'Entreprise** : Gestion autonome des collaborateurs, des intitulés de postes (fonctions) et de la matrice fine des droits d'accès.
   - **Niveau 3 - Utilisateur** : Accès opérationnel personnalisé, restreint aux onglets autorisés et actions bridées selon le rôle (CRUDVE).

2. **Console de Supervision Cabinet (Accès Transverse)** :
   - Accès "un-à-un" sécurisé à l'espace client par les contrôleurs du cabinet (usage d'audit et d'accompagnement), tracé explicitement à la seconde près dans les logs système globaux.

3. **Matrice Fine d'Habilitations (CRUDVE)** :
   - Configuration personnalisée par l'Administrateur de la visibilité des onglets et des droits atomiques : **Créer**, **Lire**, **Modifier**, **Supprimer**, **Valider**, **Exporter**.

4. **Analyse des Écarts Analytiques (Volume / Prix)** :
   - Décomposition mathématique automatisée des écarts budgétaires (Initial vs Réalisé) avec explications intelligentes alimentées par l'intelligence artificielle (Gemini API).

5. **Clôture Collaboratrice & Collecte d'Écritures** :
   - Gestionnaire de tâches de fin de mois décentralisé, couplé à un module de saisie native de factures pour les entités dépourvues d'ERP (PME/TPE).

---

## 🛠️ Stack Technique

- **Framework** : React 18+ (Vite)
- **Langage** : TypeScript (Sécurité typée de bout en bout)
- **Styles** : Tailwind CSS (Directives `@import "tailwindcss"`)
- **Icônes** : Lucide React
- **Animations** : Motion
- **Persistance** : LocalStorage isolé & Chiffrement simulé AES-GCM-256

---

## 📁 Structure des Fichiers Documentaires

Afin d'accompagner l'évolution fonctionnelle et technique du projet, les fichiers documentaires suivants ont été créés et sont mis à jour en continu :
- `SYNTHESE_ARCHITECTURE_FORMATION.md` : Guide sur l'étanchéité multi-tenant, les 3 niveaux d'administration, les clés de chiffrement uniques et le RLS.
- `CALCULS_DES_FORMULES_UTILISEES.md` : Détails mathématiques des effets Prix/Volume d'écarts et des clés de ventilation analytique.
- `MANUEL_D_UTILISATION_DE_LAPPLICATION.md` : Guide pratique utilisateur détaillant les rôles (SuperAdmin, Admin, Utilisateur) et le mode démo.
