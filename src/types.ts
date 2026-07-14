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
}

export type Tenant = EntrepriseCliente;

export type RoleType = 
  | "SUPER_ADMIN_CABINET"
  | "MANAGER_CABINET"
  | "CONTRÔLEUR_CABINET"
  | "ADMIN_CLIENT"
  | "DG_CLIENT"
  | "CONTRIBUTEUR_METIER"
  | "LECTEUR_CLIENT";

export type ServiceType = 
  | "Direction Générale"
  | "Finance"
  | "Commercial"
  | "Production"
  | "RH"
  | "Achats"
  | "DSI"
  | "Marketing";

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
