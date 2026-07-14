# Calculs des Formules Utilisées - CGSuite

Ce document détaille les modèles mathématiques implémentés au sein des différents modules de **CGSuite** (Gestion Budgétaire, Écarts Analytiques, Ventilation des Coûts).

---

## 1. Décomposition des Écarts Analytiques (Volume / Prix / Mix)

L'écart global constaté entre les données réelles (**Réalisé**) et les données prévisionnelles (**Prévu/Initial**) est décomposé en sous-indicateurs pour isoler les facteurs opérationnels (quantités produites ou consommées) des facteurs commerciaux ou d'achats (prix d'achat des matières, taux horaires, prix de vente).

### Définitions de base :
- $V_{p}$ = Volume Prévu (Quantités budgétisées)
- $V_{r}$ = Volume Réalisé (Quantités réelles constatées)
- $P_{p}$ = Prix Unitaire Prévu (Taux horaire ou coût unitaire prévisionnel)
- $P_{r}$ = Prix Unitaire Réalisé (Taux horaire ou coût unitaire constaté)

---

### Formule 1 : Écart Global
L'écart total est la simple différence entre la valeur réalisée et la valeur prévue :
$$\text{Écart Global} = \text{Valeur Réalisée} - \text{Valeur Prévue}$$
$$\text{Écart Global} = (V_{r} \times P_{r}) - (V_{p} \times P_{p})$$

- Un écart **positif** (+) sur une rubrique de **chiffre d'affaires (Ventes)** est favorable.
- Un écart **négatif** (-) sur une rubrique de **charges (Coûts)** est favorable (économie).

---

### Formule 2 : Effet Volume (Quantité)
L'effet volume isole l'écart lié uniquement à la variation des quantités consommées ou vendues, en évaluant cette variation au prix unitaire prévisionnel (pour neutraliser l'effet de l'inflation ou des négociations de tarifs) :
$$\text{Effet Volume} = (V_{r} - V_{p}) \times P_{p}$$

- **Interprétation** : Si $V_{r} > V_{p}$ sur une charge de matière première, l'effet volume est positif (défavorable car surconsommation de matières).

---

### Formule 3 : Effet Prix (Taux)
L'effet prix isole l'écart lié uniquement à la variation des tarifs négociés ou subis, appliqué aux volumes réellement consommés ou vendus :
$$\text{Effet Prix} = V_{r} \times (P_{r} - P_{p})$$

- **Interprétation** : Si $P_{r} < P_{p}$ sur un achat de métal, l'effet prix est négatif (favorable car réduction de tarif obtenue du fournisseur).

---

### Validation Mathématique :
La somme algébrique des deux effets (Volume et Prix) doit impérativement correspondre à l'Écart Global :
$$\text{Écart Global} = \text{Effet Volume} + \text{Effet Prix}$$

---

## 2. Clés de Répartition Analytique (Ventilation des Coûts)

Le module de comptabilité analytique permet de ventiler des coûts indirects (ex: Électricité, DSI, Loyer) stockés dans des **Centres de Coûts Auxiliaires** vers les **Centres de Coûts Opérationnels (Métiers)** à l'aide de **Clés de Ventilation**.

### Formule de Ventilation :
Soit $C_{aux}$ le coût total accumulé dans un centre auxiliaire $A$.
Soit $K = [k_{1}, k_{2}, \dots, k_{n}]$ le vecteur de pourcentages d'affectation de la clé, où chaque $k_{i}$ représente la part attribuée au département opérationnel $i$ (avec $\sum k_{i} = 100\%$).

Le coût ventilé $CV_{i}$ affecté au département $i$ est calculé ainsi :
$$CV_{i} = C_{aux} \times \frac{k_{i}}{100}$$

### Exemple d'implémentation (Clé DSI Informatique) :
- Coût total auxiliaire (DSI) = 220 000 €
- Clé de répartition :
  - Production : $45\%$
  - RH : $25\%$
  - Commercial : $30\%$
- Calcul des montants ventilés :
  - Part Production = $220\ 000 \times 0.45 = 99\ 000\ \text{€}$
  - Part RH = $220\ 000 \times 0.25 = 55\ 000\ \text{€}$
  - Part Commercial = $220\ 000 \times 0.30 = 66\ 000\ \text{€}$

---

## 3. Réconciliation en Temps Réel de Saisie Native
Pour les entreprises dépourvues d'ERP (Diagnostic de Maturité Faible), le calcul des écritures de saisie de factures s'effectue au fil de l'eau :
$$\text{Trésorerie Active} = \text{Trésorerie Initiale} + \sum \text{Factures Encaissées} - \sum \text{Factures Décaissées}$$
Cette formule met à jour de façon synchrone le tableau de bord sans nécessiter d'opération de fin de mois complexe.
