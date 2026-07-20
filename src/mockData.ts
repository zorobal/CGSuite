import { 
  Tenant, User, Budget, BudgetLine, Ecart, 
  CostCenter, AllocationKey, Task, SaisieNativeRecord, AuditLog, ConnectionStatus, Role, Droit,
  Entite, TransactionInterEntites, LignePersonnel
} from "./types";

// --- INITIAL TENANTS (Entreprises Clientes) ---
export const INITIAL_TENANTS: Tenant[] = [
  {
    id: "tenant-acme",
    name: "Acme Production SA",
    sector: "Industrie Métallurgique",
    dbSchema: "schema_acme_prod",
    status: "Active",
    createdAt: "2025-01-15",
    primaryColor: "#0f766e", // teal-700
    hasERP: true,
    erpType: "SAP S/4HANA",
    diagnosticMaturity: "Élevé",
    risksflwo_tenant_id: "rf-tenant-acme",
    integration_active: true,
    structure_multi_entites: true
  },
  {
    id: "tenant-louise",
    name: "Maison Louise & Fils",
    sector: "Boulangerie & Pâtisserie Artisanale",
    dbSchema: "schema_louise_fils",
    status: "Active",
    createdAt: "2025-03-10",
    primaryColor: "#b45309", // amber-700
    hasERP: false,
    diagnosticMaturity: "Faible"
  },
  {
    id: "tenant-dsi",
    name: "DSI Solutions France",
    sector: "Services Numériques (ESN)",
    dbSchema: "schema_dsi_solutions",
    status: "Suspended", // For simulating a deactivated company (fin de mandat)
    createdAt: "2025-02-28",
    primaryColor: "#1d4ed8", // blue-700
    hasERP: true,
    erpType: "Odoo ERP",
    diagnosticMaturity: "Moyen"
  }
];

// --- INITIAL CUSTOM ROLES PER TENANT ---
export const INITIAL_ROLES: Role[] = [
  {
    id: "role-acme-dg",
    tenantId: "tenant-acme",
    name: "Directeur Général",
    description: "Rôle de Direction Générale avec droits de validation globale",
    modulePermissions: {
      dashboard: { create: true, read: true, update: true, delete: true, validate: true, export: true },
      budget: { create: true, read: true, update: true, delete: true, validate: true, export: true },
      analytic: { create: true, read: true, update: true, delete: true, validate: true, export: true },
      workflows: { create: true, read: true, update: true, delete: true, validate: true, export: true },
      ingestion: { create: true, read: true, update: true, delete: true, validate: true, export: true },
      ai: { create: true, read: true, update: true, delete: true, validate: true, export: true }
    },
    moduleVisibility: {
      dashboard: true,
      budget: true,
      analytic: true,
      workflows: true,
      ingestion: true,
      ai: true
    }
  },
  {
    id: "role-acme-rh",
    tenantId: "tenant-acme",
    name: "Responsable Ressources Humaines",
    description: "Rôle RH restreint aux budgets RH, collecte et assistant IA",
    modulePermissions: {
      dashboard: { create: false, read: true, update: false, delete: false, validate: false, export: true },
      budget: { create: true, read: true, update: true, delete: false, validate: false, export: true },
      analytic: { create: false, read: false, update: false, delete: false, validate: false, export: false },
      workflows: { create: true, read: true, update: true, delete: false, validate: false, export: false },
      ingestion: { create: true, read: true, update: true, delete: false, validate: false, export: false },
      ai: { create: false, read: true, update: false, delete: false, validate: false, export: false }
    },
    moduleVisibility: {
      dashboard: true,
      budget: true,
      analytic: false,
      workflows: true,
      ingestion: true,
      ai: true
    }
  },
  {
    id: "role-acme-prod",
    tenantId: "tenant-acme",
    name: "Responsable Production",
    description: "Accès limité aux coûts et indicateurs de production",
    modulePermissions: {
      dashboard: { create: false, read: true, update: false, delete: false, validate: false, export: false },
      budget: { create: true, read: true, update: true, delete: false, validate: false, export: true },
      analytic: { create: true, read: true, update: true, delete: false, validate: false, export: true },
      workflows: { create: true, read: true, update: true, delete: false, validate: false, export: false },
      ingestion: { create: true, read: true, update: true, delete: false, validate: false, export: true },
      ai: { create: false, read: true, update: false, delete: false, validate: false, export: false }
    },
    moduleVisibility: {
      dashboard: true,
      budget: true,
      analytic: true,
      workflows: true,
      ingestion: true,
      ai: true
    }
  },
  {
    id: "role-louise-boulanger",
    tenantId: "tenant-louise",
    name: "Chef de Fournil",
    description: "Rôle opérationnel pour la saisie de factures et suivi de tâches",
    modulePermissions: {
      dashboard: { create: false, read: false, update: false, delete: false, validate: false, export: false },
      budget: { create: false, read: false, update: false, delete: false, validate: false, export: false },
      analytic: { create: false, read: false, update: false, delete: false, validate: false, export: false },
      workflows: { create: true, read: true, update: true, delete: false, validate: false, export: false },
      ingestion: { create: true, read: true, update: true, delete: false, validate: false, export: false },
      ai: { create: false, read: false, update: false, delete: false, validate: false, export: false }
    },
    moduleVisibility: {
      dashboard: false,
      budget: false,
      analytic: false,
      workflows: true,
      ingestion: true,
      ai: false
    }
  }
];

// --- INITIAL USERS (CABINET + TENANTS) ---
export const INITIAL_USERS: User[] = [
  {
    id: "user-cabinet-partner",
    name: "Alexandre Mercier",
    email: "a.mercier@cabinet-cgsuite.fr",
    role: "SUPER_ADMIN",
    mfaEnabled: true,
    status: "Active",
    password: "password"
  },
  {
    id: "user-cabinet-junior",
    name: "Amélie Dubois",
    email: "a.dubois@cabinet-cgsuite.fr",
    role: "SUPER_ADMIN",
    mfaEnabled: true,
    status: "Active",
    password: "password"
  },
  {
    id: "user-cabinet-suspended",
    name: "Marc Suspendu",
    email: "m.suspendu@cabinet-cgsuite.fr",
    role: "SUPER_ADMIN",
    mfaEnabled: true,
    status: "Suspended",
    password: "password"
  },
  {
    id: "user-acme-admin",
    name: "Pierre Lambert",
    email: "admin@acmeprod.fr",
    role: "ADMIN_ENTREPRISE",
    tenantId: "tenant-acme",
    mfaEnabled: true,
    status: "Active",
    password: "password"
  },
  {
    id: "user-acme-dg",
    name: "Jean-Marc Picard",
    email: "jm.picard@acmeprod.fr",
    role: "UTILISATEUR",
    tenantId: "tenant-acme",
    fonction: "Directeur Général",
    roleId: "role-acme-dg",
    mfaEnabled: true,
    status: "Active",
    password: "password"
  },
  {
    id: "user-acme-rh",
    name: "Sophie Laurent",
    email: "s.laurent@acmeprod.fr",
    role: "UTILISATEUR",
    tenantId: "tenant-acme",
    fonction: "Responsable Ressources Humaines",
    roleId: "role-acme-rh",
    mfaEnabled: false,
    status: "Active",
    password: "password"
  },
  {
    id: "user-acme-prod",
    name: "Robert Moreau",
    email: "r.moreau@acmeprod.fr",
    role: "UTILISATEUR",
    tenantId: "tenant-acme",
    fonction: "Responsable Production",
    roleId: "role-acme-prod",
    mfaEnabled: false,
    status: "Active",
    password: "password"
  },
  {
    id: "user-louise-owner",
    name: "Louise Bernard",
    email: "louise@maisonlouise.fr",
    role: "ADMIN_ENTREPRISE",
    tenantId: "tenant-louise",
    mfaEnabled: false,
    status: "Active",
    password: "password"
  },
  {
    id: "user-louise-boulanger",
    name: "Thomas Dubois",
    email: "thomas@maisonlouise.fr",
    role: "UTILISATEUR",
    tenantId: "tenant-louise",
    fonction: "Chef de Fournil",
    roleId: "role-louise-boulanger",
    mfaEnabled: false,
    status: "Active",
    password: "password"
  },
  {
    id: "user-dsi-admin",
    name: "Antoine Roussel",
    email: "dsi.admin@dsisolutions.fr",
    role: "ADMIN_ENTREPRISE",
    tenantId: "tenant-dsi",
    mfaEnabled: false,
    status: "Active",
    password: "password"
  }
];

// --- INITIAL BUDGETS ---
export const INITIAL_BUDGETS: Budget[] = [
  // Acme Budgets
  { id: "budget-acme-2026-init", tenantId: "tenant-acme", year: 2026, version: "Initial", status: "Actif", validatedAt: "2025-12-15", validatedBy: "Jean-Marc Picard" },
  { id: "budget-acme-2026-real", tenantId: "tenant-acme", year: 2026, version: "Réalisé", status: "Actif" },
  // Louise Budgets
  { id: "budget-louise-2026-init", tenantId: "tenant-louise", year: 2026, version: "Initial", status: "Actif", validatedAt: "2025-12-28", validatedBy: "Louise Bernard" },
  { id: "budget-louise-2026-real", tenantId: "tenant-louise", year: 2026, version: "Réalisé", status: "Actif" },
  // DSI Budgets
  { id: "budget-dsi-2026-init", tenantId: "tenant-dsi", year: 2026, version: "Initial", status: "Soumis" },
  { id: "budget-dsi-2026-real", tenantId: "tenant-dsi", year: 2026, version: "Réalisé", status: "Actif" }
];

// --- INITIAL BUDGET LINES (2026 INITIAL + REALIZED) ---
export const INITIAL_BUDGET_LINES: BudgetLine[] = [
  // === ACME PRODUCTION ===
  // 1. Initial Budget Lines (2026)
  {
    id: "bl-acme-init-1",
    budgetId: "budget-acme-2026-init",
    service: "RH",
    accountCode: "641100",
    accountLabel: "Salaires de Production & Ateliers",
    amount: 1440000,
    monthlyBreakdown: Array(12).fill(120000),
    comment: "Inclut l'embauche de 2 nouveaux techniciens au T2",
    updatedBy: "Sophie Laurent",
    updatedAt: "2025-11-20"
  },
  {
    id: "bl-acme-init-2",
    budgetId: "budget-acme-2026-init",
    service: "Production",
    accountCode: "601100",
    accountLabel: "Achats Matières Premières (Métal)",
    amount: 960000,
    monthlyBreakdown: Array(12).fill(80000),
    comment: "Hypothèse d'un cours de l'acier stable",
    updatedBy: "Robert Moreau",
    updatedAt: "2025-11-21"
  },
  {
    id: "bl-acme-init-3",
    budgetId: "budget-acme-2026-init",
    service: "Commercial",
    accountCode: "701100",
    accountLabel: "Ventes Produits Finis",
    amount: 3600000,
    monthlyBreakdown: Array(12).fill(300000),
    comment: "Croissance commerciale attendue de +5% sur le secteur Est",
    updatedBy: "Amélie Dubois",
    updatedAt: "2025-11-22"
  },
  {
    id: "bl-acme-init-4",
    budgetId: "budget-acme-2026-init",
    service: "DSI",
    accountCode: "618000",
    accountLabel: "Licences & Maintenance Logicielle",
    amount: 180000,
    monthlyBreakdown: Array(12).fill(15000),
    comment: "Migration Cloud CRM comprise",
    updatedBy: "Amélie Dubois",
    updatedAt: "2025-11-25"
  },

  // 2. Realized Lines (2026)
  {
    id: "bl-acme-real-1",
    budgetId: "budget-acme-2026-real",
    service: "RH",
    accountCode: "641100",
    accountLabel: "Salaires de Production & Ateliers",
    amount: 1410000, // Slightly under
    monthlyBreakdown: [120000, 118000, 118000, 115000, 115000, 120000, 122000, 120000, 118000, 115000, 114000, 115000],
  },
  {
    id: "bl-acme-real-2",
    budgetId: "budget-acme-2026-real",
    service: "Production",
    accountCode: "601100",
    accountLabel: "Achats Matières Premières (Métal)",
    amount: 1042000, // Dépassement important (Inflation)
    monthlyBreakdown: [80000, 82000, 85000, 88000, 92000, 91000, 89000, 90000, 88000, 85000, 86000, 86000],
  },
  {
    id: "bl-acme-real-3",
    budgetId: "budget-acme-2026-real",
    service: "Commercial",
    accountCode: "701100",
    accountLabel: "Ventes Produits Finis",
    amount: 3450000, // Sous-performance commerciale
    monthlyBreakdown: [300000, 290000, 285000, 280000, 295000, 290000, 275000, 280000, 290000, 300000, 285000, 280000],
  },
  {
    id: "bl-acme-real-4",
    budgetId: "budget-acme-2026-real",
    service: "DSI",
    accountCode: "618000",
    accountLabel: "Licences & Maintenance Logicielle",
    amount: 195000, // Légèrement au-dessus
    monthlyBreakdown: [15000, 15000, 16000, 16000, 18000, 17000, 16000, 16000, 16000, 17000, 16000, 17000],
  },

  // === MAISON LOUISE ===
  // 1. Initial Budget Lines
  {
    id: "bl-louise-init-1",
    budgetId: "budget-louise-2026-init",
    service: "RH",
    accountCode: "641000",
    accountLabel: "Salaires & Charges Apprentis",
    amount: 72000,
    monthlyBreakdown: Array(12).fill(6000),
    comment: "Contrat apprentissage boulanger",
    updatedBy: "Louise Bernard",
    updatedAt: "2025-12-10"
  },
  {
    id: "bl-louise-init-2",
    budgetId: "budget-louise-2026-init",
    service: "Production",
    accountCode: "601500",
    accountLabel: "Matières Premières (Farine, Beurre, Levure)",
    amount: 144000,
    monthlyBreakdown: Array(12).fill(12000),
    comment: "Farine bio locale",
    updatedBy: "Thomas Dubois",
    updatedAt: "2025-12-11"
  },
  {
    id: "bl-louise-init-3",
    budgetId: "budget-louise-2026-init",
    service: "Commercial",
    accountCode: "707100",
    accountLabel: "Ventes Pains & Viennoiseries",
    amount: 384000,
    monthlyBreakdown: Array(12).fill(32000),
    comment: "Prévision prudente basée sur 2025",
    updatedBy: "Louise Bernard",
    updatedAt: "2025-12-12"
  },

  // 2. Realized Lines (Louise)
  {
    id: "bl-louise-real-1",
    budgetId: "budget-louise-2026-real",
    service: "RH",
    accountCode: "641000",
    accountLabel: "Salaires & Charges Apprentis",
    amount: 71500,
    monthlyBreakdown: Array(12).fill(5958),
  },
  {
    id: "bl-louise-real-2",
    budgetId: "budget-louise-2026-real",
    service: "Production",
    accountCode: "601500",
    accountLabel: "Matières Premières (Farine, Beurre, Levure)",
    amount: 161000, // Dépassement à cause du prix du beurre
    monthlyBreakdown: [12000, 13000, 13500, 13800, 14000, 13800, 13500, 13600, 13200, 13400, 13500, 13700],
  },
  {
    id: "bl-louise-real-3",
    budgetId: "budget-louise-2026-real",
    service: "Commercial",
    accountCode: "707100",
    accountLabel: "Ventes Pains & Viennoiseries",
    amount: 412000, // Excellentes ventes (Volume favorable!)
    monthlyBreakdown: [32000, 33000, 34000, 35000, 36000, 36500, 32000, 33000, 35000, 36000, 37000, 36500],
  }
];

// --- INITIAL ECARTS (CONSTRUCTED WITH VOLUME/PRICE/MIX EFFECTS) ---
export const INITIAL_ECARTS: Ecart[] = [
  // Acme Ecarts
  {
    id: "ecart-acme-1",
    tenantId: "tenant-acme",
    service: "Production",
    budgetLineId: "bl-acme-init-2",
    accountLabel: "Achats Matières Premières (Métal)",
    budgetedAmount: 960000,
    realizedAmount: 1042000,
    varianceAmount: -82000, // Negative is negative impact (over-spent on costs)
    effectVolume: -18000, // Increased metal tonnage used
    effectPrice: -64000, // Increased metal steel price per ton (major cause)
    effectMix: 0,
    justificationStatus: "Non Justifié",
    assignedTo: "Robert Moreau"
  },
  {
    id: "ecart-acme-2",
    tenantId: "tenant-acme",
    service: "Commercial",
    budgetLineId: "bl-acme-init-3",
    accountLabel: "Ventes Produits Finis",
    budgetedAmount: 3600000,
    realizedAmount: 3450000,
    varianceAmount: -150000, // Negative is negative impact (lower revenue)
    effectVolume: -210000, // Sold fewer tons than planned
    effectPrice: 60000, // Higher average selling price per ton partially offset volume
    effectMix: 0,
    justificationStatus: "Justification Soumise",
    justificationComment: "La baisse des volumes de ventes est due à la faillite d'un grand distributeur régional au T1. Nous avons réussi à maintenir nos marges unitaires en négociant de meilleurs prix sur les nouvelles commandes.",
    assignedTo: "Amélie Dubois"
  },

  // Louise Ecarts
  {
    id: "ecart-louise-1",
    tenantId: "tenant-louise",
    service: "Production",
    budgetLineId: "bl-louise-init-2",
    accountLabel: "Matières Premières (Farine, Beurre...)",
    budgetedAmount: 144000,
    realizedAmount: 161000,
    varianceAmount: -17000, // Dépassement
    effectVolume: -5000, // Plus de pains fabriqués
    effectPrice: -12000, // Hausse mondiale du prix du beurre et de la farine
    effectMix: 0,
    justificationStatus: "Non Justifié",
    assignedTo: "Thomas Dubois"
  },
  {
    id: "ecart-louise-2",
    tenantId: "tenant-louise",
    service: "Commercial",
    budgetLineId: "bl-louise-init-3",
    accountLabel: "Ventes Pains & Viennoiseries",
    budgetedAmount: 384000,
    realizedAmount: 412000,
    varianceAmount: 28000, // Favorable (Positive is good for revenue!)
    effectVolume: 22000, // Volume accru grâce à l'événement estival de la ville
    effectPrice: 6000, // Légère augmentation des tarifs sur les pâtisseries haut de gamme
    effectMix: 0,
    justificationStatus: "Justifié",
    justificationComment: "L'afflux touristique pendant le festival local d'été a dynamisé les volumes (+22k€) tandis que nos nouveaux gâteaux de voyage ont permis une augmentation du ticket moyen (+6k€).",
    assignedTo: "Louise Bernard"
  }
];

// --- INITIAL COST CENTERS ---
export const INITIAL_COST_CENTERS: CostCenter[] = [
  // Acme
  { id: "cc-acme-1", tenantId: "tenant-acme", name: "Atelier Assemblage", code: "PROD-ASSEM", type: "Coût", allocationKeyId: "key-acme-hours" },
  { id: "cc-acme-2", tenantId: "tenant-acme", name: "Atelier Usinage", code: "PROD-USIN", type: "Coût", allocationKeyId: "key-acme-hours" },
  { id: "cc-acme-3", tenantId: "tenant-acme", name: "Équipe Commerciale", code: "COMM-SOL", type: "Profit", allocationKeyId: "key-acme-ca" },
  { id: "cc-acme-4", tenantId: "tenant-acme", name: "Support Informatique (DSI)", code: "SUPPORT-DSI", type: "Coût", allocationKeyId: "key-acme-dsi" },

  // Louise
  { id: "cc-louise-1", tenantId: "tenant-louise", name: "Fournil Principal", code: "FOURNIL", type: "Coût", allocationKeyId: "key-louise-prod" },
  { id: "cc-louise-2", tenantId: "tenant-louise", name: "Boutique Vente", code: "BOUTIQUE", type: "Profit" }
];

// --- INITIAL ALLOCATION KEYS ---
export const INITIAL_ALLOCATION_KEYS: AllocationKey[] = [
  // Acme
  {
    id: "key-acme-hours",
    tenantId: "tenant-acme",
    name: "Clé Heures Machines Ateliers",
    baseCalculation: "Heures machine déclarées mensuellement",
    distribution: { "Production": 80, "RH": 10, "Commercial": 10 },
    historyVersion: 1
  },
  {
    id: "key-acme-ca",
    tenantId: "tenant-acme",
    name: "Clé Chiffre d'affaires par Service",
    baseCalculation: "Pourcentage du Chiffre d'Affaires généré",
    distribution: { "Commercial": 100 },
    historyVersion: 1
  },
  {
    id: "key-acme-dsi",
    tenantId: "tenant-acme",
    name: "Clé Postes Informatiques (DSI)",
    baseCalculation: "Nombre de postes actifs par service",
    distribution: { "Production": 30, "Commercial": 40, "RH": 15, "Finance": 15 },
    historyVersion: 2
  },

  // Louise
  {
    id: "key-louise-prod",
    tenantId: "tenant-louise",
    name: "Répartition Fournil par effectif",
    baseCalculation: "Heures de présence au fournil",
    distribution: { "Production": 90, "RH": 10 },
    historyVersion: 1
  }
];

// --- INITIAL WORKFLOW TASKS ---
export const INITIAL_TASKS: Task[] = [
  // Acme Clôture Juin 2026
  {
    id: "task-1",
    tenantId: "tenant-acme",
    title: "Saisie des salaires de production (Juin)",
    description: "Veuillez reporter la masse salariale finale ajustée des ateliers pour la clôture.",
    type: "Saisie",
    service: "RH",
    assignedTo: "Sophie Laurent",
    dueDate: "2026-07-05",
    status: "Terminé",
    comments: [
      { author: "Sophie Laurent", text: "Fait. Données importées de la paie.", date: "2026-07-04" }
    ]
  },
  {
    id: "task-2",
    tenantId: "tenant-acme",
    title: "Justification de l'écart Achats Métal (Juin)",
    description: "Écart de -82,000 € constaté. Expliquer l'impact volume vs prix du métal.",
    type: "Justification",
    service: "Production",
    assignedTo: "Robert Moreau",
    dueDate: "2026-07-10",
    status: "En retard",
    comments: []
  },
  {
    id: "task-3",
    tenantId: "tenant-acme",
    title: "Validation finale du reporting de clôture (Juin)",
    description: "Revue stratégique des écarts et approbation avant diffusion aux actionnaires.",
    type: "Validation",
    service: "Direction Générale",
    assignedTo: "Jean-Marc Picard",
    dueDate: "2026-07-15",
    status: "À faire",
    comments: []
  },

  // Louise Clôture Juin 2026
  {
    id: "task-louise-1",
    tenantId: "tenant-louise",
    title: "Saisie native des factures de Farine (Juin)",
    description: "Scanner ou renseigner manuellement les 4 factures du moulin régional.",
    type: "Saisie",
    service: "Production",
    assignedTo: "Thomas Dubois",
    dueDate: "2026-07-07",
    status: "Terminé",
    comments: [
      { author: "Thomas Dubois", text: "Toutes les factures ont été saisies dans le module natif.", date: "2026-07-06" }
    ]
  },
  {
    id: "task-louise-2",
    tenantId: "tenant-louise",
    title: "Réconciliation des relevés bancaires (Juin)",
    description: "Vérifier la correspondance entre l'agrégateur de trésorerie et la caisse.",
    type: "Clôture",
    service: "Finance",
    assignedTo: "Louise Bernard",
    dueDate: "2026-07-12",
    status: "Terminé",
    comments: []
  }
];

// --- INITIAL SAISIE NATIVE RECORDS (CLIENT WITHOUT ERP - LOUISE) ---
export const INITIAL_SAISIE_RECORDS: SaisieNativeRecord[] = [
  {
    id: "saisie-1",
    tenantId: "tenant-louise",
    type: "Achat",
    label: "Achat Farine de Seigle - Moulin d'Or",
    amount: 1450,
    date: "2026-06-15",
    service: "Production",
    author: "Thomas Dubois",
    status: "Contrôlé",
    attachmentUrl: "facture_moulin_seigle.png",
    ocrExtractedData: {
      merchant: "Moulin d'Or SARL",
      taxAmount: "82.50",
      confidenceScore: 0.96
    }
  },
  {
    id: "saisie-2",
    tenantId: "tenant-louise",
    type: "Achat",
    label: "Beurre de Charentes-Poitou - Grossiste Laitier",
    amount: 2800,
    date: "2026-06-18",
    service: "Production",
    author: "Thomas Dubois",
    status: "Contrôlé",
    attachmentUrl: "facture_beurre_juin.png",
    ocrExtractedData: {
      merchant: "Laiterie Centrale",
      taxAmount: "154.00",
      confidenceScore: 0.94
    }
  },
  {
    id: "saisie-3",
    tenantId: "tenant-louise",
    type: "Charge",
    label: "Abonnement Électricité Fournil - EDF Pro",
    amount: 1200,
    date: "2026-06-25",
    service: "Production",
    author: "Louise Bernard",
    status: "Contrôlé"
  },
  {
    id: "saisie-4",
    tenantId: "tenant-louise",
    type: "Vente",
    label: "Recette Journalière - Caisse Boutique",
    amount: 3200,
    date: "2026-06-30",
    service: "Commercial",
    author: "Louise Bernard",
    status: "En attente"
  }
];

// --- INITIAL AUDIT LOGS ---
export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: "log-1",
    tenantId: "tenant-acme",
    userId: "user-cabinet-junior",
    userName: "Amélie Dubois",
    action: "IMPORT_BUDGET_REAL_ERP",
    targetObject: "Budget Réalisé 2026 via SAP",
    timestamp: "2026-07-02 08:34:12",
    ipAddress: "194.254.12.87"
  },
  {
    id: "log-2",
    tenantId: "tenant-acme",
    userId: "user-acme-dg",
    userName: "Jean-Marc Picard",
    action: "VALIDATE_BUDGET_CAMPAIGN",
    targetObject: "Budget Initial 2026",
    timestamp: "2025-12-15 14:20:00",
    ipAddress: "82.164.33.102"
  },
  {
    id: "log-3",
    tenantId: "tenant-louise",
    userId: "user-louise-owner",
    userName: "Louise Bernard",
    action: "ADD_NATIVE_RECORD_MANUAL",
    targetObject: "Abonnement EDF Pro - 1200.00 €",
    timestamp: "2026-06-25 17:15:30",
    ipAddress: "90.45.162.11"
  },
  {
    id: "log-4",
    tenantId: "tenant-acme",
    userId: "user-cabinet-partner",
    userName: "Alexandre Mercier",
    action: "MODIFY_ALLOCATION_KEY",
    targetObject: "Clé Postes Informatiques (DSI) - Version 2",
    timestamp: "2026-06-10 11:45:00",
    ipAddress: "194.254.12.87"
  }
];

// --- INITIAL SERVICES ---
export const INITIAL_SERVICES: string[] = [
  "Direction Générale",
  "Finance",
  "Commercial",
  "Production",
  "RH",
  "Achats",
  "DSI",
  "Marketing"
];

// --- INITIAL ENTITES (Multi-entités) ---
export const INITIAL_ENTITES: Entite[] = [
  { id: "ent-acme-1", EntrepriseCliente_id: "tenant-acme", nom: "Acme Siège Paris", type: "Siège" },
  { id: "ent-acme-2", EntrepriseCliente_id: "tenant-acme", nom: "Acme Usine Lyon", type: "Filiale" },
  { id: "ent-acme-3", EntrepriseCliente_id: "tenant-acme", nom: "Acme Site Distribution Bordeaux", type: "Site" }
];

// --- INITIAL TRANSACTIONS INTER-ENTITES ---
export const INITIAL_TRANSACTIONS_INTER_ENTITES: TransactionInterEntites[] = [
  {
    id: "tr-inter-1",
    entite_emettrice_id: "ent-acme-2",
    entite_receveuse_id: "ent-acme-3",
    produit_service: "Cession Bobines Métal",
    quantite: 50,
    periode: "Juin",
    methode_valorisation: "cout_plus_marge",
    taux_marge: 15,
    prix_unitaire_cession: 230,
    montant_total: 11500
  },
  {
    id: "tr-inter-2",
    entite_emettrice_id: "ent-acme-1",
    entite_receveuse_id: "ent-acme-2",
    produit_service: "Prestation Support DSI",
    quantite: 1,
    periode: "Juin",
    methode_valorisation: "prix_marche_negocie",
    prix_unitaire_cession: 7000,
    montant_total: 7000,
    justification_prix_negocie: "Tarif négocié basé sur les prix du marché local pour prestations d'ingénierie réseaux."
  }
];

// --- INITIAL LIGNES PERSONNEL (Simulation Masse Salariale) ---
export const INITIAL_LIGNES_PERSONNEL: LignePersonnel[] = [
  {
    id: "pers-1",
    EntrepriseCliente_id: "tenant-acme",
    matricule: "ACME-2024-001",
    categorie: "Cadre",
    salaire_mensuel_brut: 4500,
    date_entree: "2024-01-15",
    historique_augmentations: [
      { date_effet: "2025-07-01", taux: 4.0, type: "individuelle" }
    ]
  },
  {
    id: "pers-2",
    EntrepriseCliente_id: "tenant-acme",
    matricule: "ACME-2024-002",
    categorie: "Technicien",
    salaire_mensuel_brut: 2800,
    date_entree: "2024-03-01",
    historique_augmentations: [
      { date_effet: "2025-01-01", taux: 2.5, type: "collective" }
    ]
  },
  {
    id: "pers-3",
    EntrepriseCliente_id: "tenant-acme",
    matricule: "ACME-2024-003",
    categorie: "Employé",
    salaire_mensuel_brut: 2100,
    date_entree: "2024-05-10",
    historique_augmentations: [
      { date_effet: "2025-01-01", taux: 2.5, type: "collective" }
    ]
  },
  {
    id: "pers-4",
    EntrepriseCliente_id: "tenant-acme",
    matricule: "ACME-2025-001",
    categorie: "Cadre",
    salaire_mensuel_brut: 4000,
    date_entree: "2025-02-01",
    historique_augmentations: []
  },
  {
    id: "pers-5",
    EntrepriseCliente_id: "tenant-acme",
    matricule: "ACME-2025-002",
    categorie: "Employé",
    salaire_mensuel_brut: 2050,
    date_entree: "2025-06-15",
    historique_augmentations: []
  }
];

// --- STORAGE MANAGER HELPER ---
export const getStoredData = () => {
  if (typeof window === "undefined") return null;
  
  const getOrSet = (key: string, initial: any) => {
    const val = localStorage.getItem(key);
    if (val) {
      try {
        let parsed = JSON.parse(val);
        // Self-healing migration for users to handle old role schemas stored in browser local storage
        if (key === "cgsuite_users" && Array.isArray(parsed)) {
          let migrated = false;
          const migratedUsers = parsed.map((u: any) => {
            let role = u.role;
            if (role === "SUPER_ADMIN_CABINET" || role === "MANAGER_CABINET" || role === "CONTRÔLEUR_CABINET") {
              role = "SUPER_ADMIN";
              migrated = true;
            } else if (role === "ADMIN_CLIENT") {
              role = "ADMIN_ENTREPRISE";
              migrated = true;
            } else if (role === "DG_CLIENT" || role === "CONTRIBUTEUR_METIER" || role === "LECTEUR_CLIENT") {
              role = "UTILISATEUR";
              migrated = true;
            }
            if (role !== u.role) {
              return { ...u, role };
            }
            return u;
          });
          if (migrated) {
            localStorage.setItem(key, JSON.stringify(migratedUsers));
            return migratedUsers;
          }
        }
        return parsed;
      } catch (e) {
        console.error("Failed to parse", key, e);
      }
    }
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  };

  return {
    tenants: getOrSet("cgsuite_tenants", INITIAL_TENANTS) as Tenant[],
    users: getOrSet("cgsuite_users", INITIAL_USERS) as User[],
    budgets: getOrSet("cgsuite_budgets", INITIAL_BUDGETS) as Budget[],
    budgetLines: getOrSet("cgsuite_budget_lines", INITIAL_BUDGET_LINES) as BudgetLine[],
    ecarts: getOrSet("cgsuite_ecarts", INITIAL_ECARTS) as Ecart[],
    costCenters: getOrSet("cgsuite_cost_centers", INITIAL_COST_CENTERS) as CostCenter[],
    allocationKeys: getOrSet("cgsuite_allocation_keys", INITIAL_ALLOCATION_KEYS) as AllocationKey[],
    tasks: getOrSet("cgsuite_tasks", INITIAL_TASKS) as Task[],
    saisieRecords: getOrSet("cgsuite_saisie_records", INITIAL_SAISIE_RECORDS) as SaisieNativeRecord[],
    auditLogs: getOrSet("cgsuite_audit_logs", INITIAL_AUDIT_LOGS) as AuditLog[],
    roles: getOrSet("cgsuite_roles", INITIAL_ROLES) as Role[],
    services: getOrSet("cgsuite_services", INITIAL_SERVICES) as string[],
    currency: getOrSet("cgsuite_currency", "F CFA") as string,
    entites: getOrSet("cgsuite_entites", INITIAL_ENTITES) as Entite[],
    transactionsInterEntites: getOrSet("cgsuite_transactions_inter_entites", INITIAL_TRANSACTIONS_INTER_ENTITES) as TransactionInterEntites[],
    lignesPersonnel: getOrSet("cgsuite_lignes_personnel", INITIAL_LIGNES_PERSONNEL) as LignePersonnel[],
  };
};

export const saveStoredData = (data: any) => {
  if (typeof window === "undefined") return;
  Object.keys(data).forEach(key => {
    localStorage.setItem(`cgsuite_${key}`, JSON.stringify(data[key]));
  });
};
