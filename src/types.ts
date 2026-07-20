export interface EntrepriseCliente {
  id: string;
  name: string;
  sector: string;
  dbSchema: string;
  status: "Active" | "Suspended" | "Onboarding";
  createdAt: string;
  primaryColor: string;
  hasERP: boolean;
  erpType?: string;
  diagnosticMaturity?: "Faible" | "Moyen" | "Élevé";
  // New Onboarding Fields
  legalForm?: string;
  legalId?: string;
  country?: string;
  companySize?: string;
  logoUrl?: string;
  address?: string;
  phone?: string;
  contactEmail?: string;
  website?: string;
  contractOffer?: string;
  contractModules?: string[];
  contractStart?: string;
  contractEnd?: string;
  maxUsers?: number;
  currency?: string;
  language?: string;
  timezone?: string;
  fiscalYearStart?: string;
  // RisksFlow integration
  risksflwo_tenant_id?: string | null;
  integration_active?: boolean;
  // Multi-entity
  structure_multi_entites?: boolean;
}

export type Tenant = EntrepriseCliente;

export interface Entite {
  id: string;
  EntrepriseCliente_id: string;
  nom: string;
  type: "Siège" | "Filiale" | "Site";
}

export interface TransactionInterEntites {
  id: string;
  entite_emettrice_id: string;
  entite_receveuse_id: string;
  produit_service: string;
  quantite: number;
  periode: string; // e.g., "Janvier", "Février", etc. Or "Tous"
  methode_valorisation: "cout_standard" | "cout_reel" | "cout_plus_marge" | "prix_marche_negocie";
  taux_marge?: number | null; // % (used if methode = cout_plus_marge)
  prix_unitaire_cession: number;
  montant_total: number;
  justification_prix_negocie?: string;
}

export interface IncrementAugmentation {
  date_effet: string;
  taux: number; // e.g., 2.5 for 2.5%
  type: "collective" | "individuelle" | "catégorielle";
}

export interface LignePersonnel {
  id: string;
  EntrepriseCliente_id: string;
  matricule: string;
  categorie: string; // e.g., "Cadre", "Technicien", "Employé"
  salaire_mensuel_brut: number;
  date_entree: string;
  date_sortie?: string | null;
  historique_augmentations: IncrementAugmentation[];
}

export type RoleType = 
  | "SUPER_ADMIN_CABINET"
  | "MANAGER_CABINET"
  | "CONTRÔLEUR_CABINET"
  | "ADMIN_CLIENT"
  | "DG_CLIENT"
  | "CONTRIBUTEUR_METIER"
  | "LECTEUR_CLIENT";

export type ServiceType = string;

export interface Droit {
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
  validate: boolean;
  export: boolean;
}

export interface Role {
  id: string;
  tenantId: string;
  name: string;
  description?: string;
  modulePermissions: {
    [moduleId: string]: Droit;
  };
  moduleVisibility: {
    [moduleId: string]: boolean;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN_ENTREPRISE" | "UTILISATEUR";
  tenantId?: string; // Empty for SuperAdmins unless visiting
  fonction?: string; // Informational (libre, e.g. "Responsable Recouvrement")
  service?: string; // Associated service/department
  roleId?: string; // Reference to Custom Role (used for UTILISATEUR)
  mfaEnabled: boolean;
  status: "Active" | "Suspended" | "Inactive";
  password?: string; // For mock logins
}

export interface Budget {
  id: string;
  tenantId: string;
  year: number;
  version: "Initial" | "Révisé" | "Réalisé";
  status: "Brouillon" | "Soumis" | "Validé" | "Actif";
  validatedAt?: string;
  validatedBy?: string;
  type?: "Ventes" | "Production" | "Approvisionnements" | "Investissement" | "AutresCharges" | "General";
  budget_parent_id?: string | null;
  sous_type_general?: "Tresorerie" | "CompteResultatPrevisionnel" | "BilanPrevisionnel" | null;
  justification_ajustement?: string;
}

export interface BudgetLine {
  id: string;
  budgetId: string;
  service: ServiceType;
  accountCode: string;
  accountLabel: string;
  amount: number; // Annuel
  monthlyBreakdown: number[]; // 12 elements
  comment?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface Ecart {
  id: string;
  tenantId: string;
  service: ServiceType;
  budgetLineId: string;
  accountLabel: string;
  budgetedAmount: number;
  realizedAmount: number;
  varianceAmount: number; // Budget - Realized (or vice versa depending on cost/rev)
  effectVolume: number;
  effectPrice: number;
  effectMix: number;
  justificationStatus: "Non Justifié" | "Justification Soumise" | "Justifié";
  justificationComment?: string;
  assignedTo?: string;
}

export interface CostCenter {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  type: "Coût" | "Profit";
  allocationKeyId?: string;
}

export interface AllocationKey {
  id: string;
  tenantId: string;
  name: string;
  baseCalculation: string; // e.g., "Chiffre d'affaires", "Effectifs", "Heures machine", "M2 occupés"
  distribution: { [key in ServiceType]?: number }; // Percentage weights summing to 100
  historyVersion: number;
}

export interface Task {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  type: "Saisie" | "Validation" | "Justification" | "Clôture";
  service?: ServiceType;
  assignedTo: string; // User ID or User Name
  dueDate: string;
  status: "À faire" | "En cours" | "Terminé" | "En retard";
  comments: { author: string; text: string; date: string }[];
}

export interface SaisieNativeRecord {
  id: string;
  tenantId: string;
  type: "Vente" | "Achat" | "Charge" | "Paie" | "Trésorerie";
  label: string;
  amount: number;
  date: string;
  service: ServiceType;
  author: string; // User name
  attachmentUrl?: string;
  ocrExtractedData?: {
    merchant?: string;
    taxAmount?: string;
    confidenceScore?: number;
  };
  status: "Contrôlé" | "En attente" | "Rejeté";
}

export interface AuditLog {
  id: string;
  tenantId?: string;
  userId: string;
  userName: string;
  action: string;
  targetObject: string;
  timestamp: string;
  ipAddress: string;
}

export interface ConnectionStatus {
  tenantId: string;
  erpConnected: boolean;
  erpType?: string;
  lastSync?: string;
  syncStatus: "Success" | "Failed" | "None";
  errorMessage?: string;
}
