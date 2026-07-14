# Manuel d'Utilisation de l'Application - CGSuite

Bienvenue dans le manuel d'utilisation de **CGSuite**, votre plateforme unifiée de pilotage budgétaire stratégique et de comptabilité analytique multi-tenant.

---

## 🧭 1. Écran de Connexion Unique et Matrice de Test

À l'ouverture, l'application présente un écran de connexion unique et sécurisé.
Pour faciliter les évaluations techniques et fonctionnelles de l'outil, une **Matrice de test interactive** est positionnée en bas du formulaire.

### Scénarios de tests rapides à essayer :
1. **Accès SuperAdmin Cabinet (Alexandre Mercier)** :
   - Cliquez sur sa ligne pour pré-remplir les champs, puis cliquez sur "Se connecter".
   - Vous accédez à la console de supervision globale du cabinet.
2. **Accès Admin Entreprise (Pierre Lambert - Acme Production)** :
   - Vous accédez à l'espace d'administration et aux habilitations d'Acme SA.
3. **Accès Utilisateur Limité (Sophie Laurent - Acme RH)** :
   - Son rôle restreint masque la comptabilité analytique de son menu, et bloque l'ajout de lignes sur d'autres budgets.
4. **Scénario SecOps - Compte individuel Suspendu (Marc Suspendu)** :
   - Tentez de vous connecter avec ses identifiants. Le portail rejettera l'accès avec un message d'avertissement SecOps.
5. **Scénario SecOps - Fin de Mandat Entreprise (Antoine Roussel - DSI Solutions)** :
   - Son entreprise est marquée comme `"Suspended"` (fin de mandat commercial). Le portail bloque l'authentification au niveau global du tenant avec un message d'erreur.
6. **Sécurité - Blocage anti-brute-force** :
   - Saisissez trois mauvais mots de passe successifs sur n'importe quel compte. Le terminal se verrouillera automatiquement par mesure de protection.

---

## 🏢 2. Niveau 1 : Le SuperAdmin (Back-Office Cabinet)

Une fois connecté en tant que SuperAdmin, vous pilotez le parc d'entreprises clientes.

### Actions clés disponibles :
- **Provisionnement d'Onboarding** : Cliquez sur *"Nouvelle Entreprise Cliente"*. Renseignez le nom, secteur, le diagnostic ERP de l'entreprise, et créez conjointe son compte Administrateur racine. Les deux entités sont écrites simultanément dans la base (Étape 1 du plan d'onboarding).
- **Accès Transverse "Cabinet"** : Sur la ligne d'un client actif (ex: Acme SA), cliquez sur *"Accès Transverse"*. Vous êtes immergé directement dans son espace de travail (Dashboard, Budgets, Tâches). Un bandeau orange permanent vous rappelle que vos actions sont tracées et auditées. Cliquez sur *"Retour Back-Office"* pour sortir.
- **Désactivation (Fin de Mandat)** : Cliquez sur *"Suspendre"* sur une entreprise pour lui retirer instantanément tout droit de connexion.
- **Journal de Traçabilité Global** : En bas de page, consultez le journal d'audit immuable de l'ensemble de la plateforme (qui, quoi, quand, IP, Tenant).

---

## ⚙️ 3. Niveau 2 : L'Administrateur d'Entreprise (Tenant)

En vous connectant en tant qu'Administrateur d'Entreprise (ex: Pierre Lambert chez Acme SA), vous accédez à l'onglet **Habilitations & SecOps**.

### Actions d'administration :
- **Organigramme de l'Entreprise** : Créez des comptes pour vos collaborateurs, affectez-leur un intitulé de poste libre (**Fonction**) et associez-leur un rôle porteur de droits.
- **Simulation d'identité** : Cliquez sur le bouton *"Incarner"* d'un de vos collaborateurs pour tester instantanément ce qu'il voit en fonction de son rôle.
- **Matrice Fine d'Habilitations** :
  - Sélectionnez un rôle dans les onglets.
  - Utilisez la table à double entrée pour cocher ou décocher des privilèges précis par module : **Créer (C)**, **Lire (R)**, **Modifier (U)**, **Supprimer (D)**, **Valider (V)**, **Exporter (E)**.
  - Utilisez l'interrupteur **Affichage Sidebar** à droite pour masquer totalement un module du menu d'un collaborateur.
- **Duplication de rôles** : Cliquez sur *"Dupliquer"* pour cloner un rôle existant et créer une variante rapidement.
- **Sécurité de suppression** : Si vous tentez de supprimer un rôle actif (attribué à au moins un utilisateur), un message SecOps bloquera l'action en vous invitant à d'abord reclasser les collaborateurs porteurs.

---

## 👥 4. Niveau 3 : L'Utilisateur final (Collaborateur)

En tant qu'utilisateur final avec un rôle restrictif (ex: Chef de fournil chez Louise, ou Responsable RH chez Acme) :
- Les modules interdits disparaissent de votre barre de navigation latérale.
- Dans les onglets visibles, les formulaires de création ou d'édition sont grisés avec un message explicite : `"Saisie bloquée (Rôle restreint)"` couplé à un cadenas de sécurité.

---

## 🎯 5. Mode Démonstration (Sandbox Isolée)

Si vous cliquez sur *"Lancer le Mode Démonstration"* sur l'écran d'accueil :
- Vous entrez instantanément sans mot de passe en tant que visiteur anonyme d'évaluation.
- Un bandeau supérieur permanent indique que les modifications apportées sont éphémères.
- **Économie & Sécurité** : Les mutations de données sont conservées en mémoire de session mais l'écriture vers le LocalStorage de production est désactivée. Recharger le navigateur réinitialise l'application.
- Ce mode simule une intégration ERP réaliste complète pour le tenant d'évaluation.
