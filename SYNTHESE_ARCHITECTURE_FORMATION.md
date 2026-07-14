# Synthèse de l'Architecture Technique & Étanchéité Multi-Tenant

L'architecture de **CGSuite** est structurée pour répondre aux exigences réglementaires et de sécurité les plus strictes en matière de données financières B2B (RGPD, SecOps, étanchéité de niveau cabinet).

---

## 1. La Hiérarchie Stricte à Trois Niveaux

Le système d'habilitations de CGSuite est conçu autour de trois cercles de privilèges imperméables :

```
          ┌──────────────────────────────────────────┐
          │         Niveau 1 : SuperAdmin            │ (Cabinet de Conseil)
          │  - Supervision, Onboarding, Suspension   │
          └────────────────────┬─────────────────────┘
                               │
                               ▼ Accès transverse (tracé)
          ┌──────────────────────────────────────────┐
          │       Niveau 2 : Admin Entreprise        │ (Un par Entreprise Cliente)
          │  - Construit l'organigramme & les rôles  │
          └────────────────────┬─────────────────────┘
                               │
                               ▼ Assigne Rôles & Fonctions
          ┌──────────────────────────────────────────┐
          │          Niveau 3 : Utilisateur          │ (Collaborateurs Finaux)
          │  - Actions limitées selon matrice CRUDVE │
          └──────────────────────────────────────────┘
```

### Niveau 1 : SuperAdmin (Équipe du Cabinet)
- **Rôle** : Propriétaire et opérateur de la plateforme.
- **Droits transverses** : Crée, active, suspend ou supprime les entreprises clientes (Tenants).
- **Accès Transverse "Cabinet"** : Dispose d'un droit exceptionnel d'entrée en immersion ("Impersonation") dans l'espace de n'importe quel client actif pour l'accompagner (revue de budget, écritures analytiques). 
- **Sécurité** : Cet accès est cloisonné. Le SuperAdmin consulte une seule entreprise à la fois (pas de données mélangées). Chaque accès transverse est tracé en base de logs avec l'identité du consultant, l'entreprise cible, la date et la durée.

### Niveau 2 : Administrateur d'Entreprise Cliente (Tenant)
- **Rôle** : Administrateur racine rattaché à une seule entreprise.
- **Droits** : Gestion de l'organigramme de son entreprise, création de comptes collaborateurs, saisie libre des intitulés de postes (**Fonction**), et paramétrage intégral des **Rôles d'Habilitations**.
- **Autonomie** : Aucun rôle n'est figé au niveau plateforme globale. L'administrateur construit lui-même ses rôles par duplication ou création.

### Niveau 3 : Utilisateur Opérationnel (Collaborateur)
- **Rôle** : Collaborateur métier de l'entreprise cliente (ex: Responsable Production, Directeur Général, Chef de Fournil).
- **Droits** : Assujetti à un rôle personnalisé restrictif défini par son Administrateur (Niveau 2).
- **Visibilité** : Si un module (ex: Comptabilité Analytique) est masqué dans son rôle, l'onglet disparaît entièrement de sa barre de navigation.

---

## 2. Étanchéité Technique & Chiffrement RLS

Pour garantir qu'un client ne puisse jamais accéder, même par erreur, aux données d'un autre client, CGSuite met en œuvre un cloisonnement logique à deux niveaux :

1. **Isolation par Schéma SQL Dédié (PostgreSQL Schemas)** :
   - Chaque entreprise cliente possède son propre espace de tables au sein d'un schéma nommé (ex: `schema_acme_prod`, `schema_louise_fils`). 
   - Les requêtes SQL de l'application s'exécutent avec un commutateur de contexte de schéma dynamique, agissant comme un Row-Level Security (RLS) physique.

2. **Clés de Chiffrement AES-GCM-256 Individuelles** :
   - Chaque tenant est associé à une clé secrète de chiffrement de base de données unique, générée automatiquement lors de l'onboarding.
   - Les données financières sensibles (lignes budgétaires, factures saisies) sont encryptées au repos au sein de leur schéma respectif avec cette clé.

---

## 3. Règle SecOps : Suppression de Rôles Sécurisée
Pour éviter d'introduire des comptes utilisateurs "orphelins de droits" ou de casser la cohérence de l'organigramme, la plateforme interdit la suppression de tout rôle personnalisé qui est encore assigné à au moins un utilisateur actif. 
L'Administrateur doit obligatoirement réassigner ou désactiver les utilisateurs porteurs avant de pouvoir supprimer définitivement le rôle de la base.

---

## 4. Journal d'Audit et Traçabilité (SecOps)
Toutes les actions d'administration, de modification de droits, d'activation/suspension de tenants, d'écritures budgétaires ou d'accès transverses génèrent une ligne de trace immuable dans l'audit système :
- **ID Trace** : Clé unique de transaction.
- **Acteur** : Utilisateur d'origine (ID + Nom).
- **Action** : Code action normalisé (ex: `SUPER_ADMIN_TRANSVERSE_ACCESS`, `CREATE_COMPANY_USER`).
- **Objet Ciblé** : Rubrique ou entité ayant subi la modification.
- **Tenant ID** : Contexte client concerné.
- **Métadonnées de sécurité** : Horodatage à la seconde et adresse IP d'origine.
