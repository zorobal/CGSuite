import { 
  Tenant, User, Budget, BudgetLine, CostCenter, AllocationKey, 
  AuditLog, SaisieNativeRecord, Task, Role, Ecart, Entite, 
  TransactionInterEntites, LignePersonnel 
} from "../types";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isRealtime: boolean;
}

// 1. Retrieve current credentials (prioritizes Environment variables, then localStorage)
export function getSupabaseConfig(): SupabaseConfig {
  const meta = import.meta as any;
  const envUrl = meta.env?.VITE_SUPABASE_URL || "";
  const envKey = meta.env?.VITE_SUPABASE_ANON_KEY || "";
  
  const localUrl = localStorage.getItem("cg_supabase_url") || "";
  const localKey = localStorage.getItem("cg_supabase_anon_key") || "";
  
  const url = (envUrl && envUrl.trim() !== "") ? envUrl.trim() : localUrl.trim();
  const anonKey = (envKey && envKey.trim() !== "") ? envKey.trim() : localKey.trim();

  // If credentials are in environment variables, save them to local storage as fallback for consistency
  if (envUrl && !localStorage.getItem("cg_supabase_url")) {
    localStorage.setItem("cg_supabase_url", envUrl);
  }
  if (envKey && !localStorage.getItem("cg_supabase_anon_key")) {
    localStorage.setItem("cg_supabase_anon_key", envKey);
  }

  // Realtime setting: default to TRUE if config is provided, unless explicitly set to false
  const realtimeLocal = localStorage.getItem("cg_supabase_realtime");
  const isRealtime = realtimeLocal !== "false"; 

  return { url, anonKey, isRealtime };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return url !== "" && anonKey !== "" && !url.includes("example.com");
}

// 2. Mappers from Local React types to PostgreSQL Schema
const mapTenant = (t: Tenant) => ({
  id: t.id,
  name: t.name,
  sector: t.sector,
  db_schema: t.dbSchema || 'public',
  status: t.status,
  created_at: t.createdAt ? new Date(t.createdAt).toISOString() : new Date().toISOString(),
  primary_color: t.primaryColor,
  has_erp: t.hasERP,
  erp_type: t.erpType || null,
  diagnostic_maturity: t.diagnosticMaturity || 'Moyen',
  legal_form: t.legalForm || 'SAS',
  legal_id: t.legalId || null,
  country: t.country || 'France',
  company_size: t.companySize || 'PME',
  address: t.address || null,
  phone: t.phone || null,
  contact_email: t.contactEmail || 'contact@example.com',
  website: t.website || null,
  contract_offer: t.contractOffer || 'Avancé',
  contract_modules: t.contractModules || [],
  contract_start: t.contractStart || new Date().toISOString().split('T')[0],
  contract_end: t.contractEnd || null,
  max_users: t.maxUsers || 10,
  currency: t.currency || 'F CFA',
  language: t.language || 'FR',
  timezone: t.timezone || 'Europe/Paris (UTC+1)',
  fiscal_year_start: t.fiscalYearStart || new Date().toISOString().split('T')[0]
});

const mapUser = (u: User) => ({
  id: u.id,
  tenant_id: u.tenantId || null,
  name: u.name,
  email: u.email,
  role: u.role,
  status: u.status,
  mfa_enabled: u.mfaEnabled,
  password_hash: u.password || 'password',
  fonction: u.fonction || u.service || null
});

const mapBudget = (b: Budget, budgetLines: BudgetLine[]) => {
  const linesForBudget = budgetLines.filter(l => l.budgetId === b.id);
  const total = linesForBudget.reduce((sum, line) => sum + (line.amount || 0), 0);
  return {
    id: b.id,
    tenant_id: b.tenantId,
    exercice: String(b.year || 2026),
    version: b.version,
    status: b.status,
    montant_total: total,
    created_at: b.validatedAt ? new Date(b.validatedAt).toISOString() : new Date().toISOString()
  };
};

const mapBudgetLine = (bl: BudgetLine) => ({
  id: bl.id,
  budget_id: bl.budgetId,
  rubrique: bl.accountLabel || 'Inconnu',
  code_analytique: bl.accountCode || null,
  mensualites: bl.monthlyBreakdown || Array(12).fill(0),
  type_ligne: 'budget'
});

const mapCostCenter = (cc: CostCenter) => ({
  id: cc.id,
  tenant_id: cc.tenantId,
  code: cc.code,
  label: cc.name,
  nature: cc.type === "Coût" ? "Operationnel" : "Structure"
});

const mapAllocationKey = (ak: AllocationKey) => ({
  id: ak.id,
  tenant_id: ak.tenantId,
  name: ak.name,
  base_calculation: ak.baseCalculation,
  distribution: ak.distribution || {},
  history_version: ak.historyVersion || 1,
  is_active: true
});

const mapAuditLog = (al: AuditLog) => ({
  id: al.id,
  tenant_id: al.tenantId || null,
  user_id: al.userId,
  user_name: al.userName,
  action: al.action,
  target_object: al.targetObject,
  timestamp: al.timestamp ? new Date(al.timestamp.replace(' ', 'T')).toISOString() : new Date().toISOString(),
  ip_address: al.ipAddress || '127.0.0.1'
});

const mapEcart = (e: Ecart) => ({
  id: e.id,
  tenant_id: e.tenantId,
  exercice: '2026',
  periode: 'Tous',
  code_comptable: e.budgetLineId || '',
  libelle_compte: e.accountLabel || '',
  montant_budget: e.budgetedAmount || 0,
  montant_reel: e.realizedAmount || 0,
  ecart_valeur: e.varianceAmount || 0,
  ecart_pourcentage: e.budgetedAmount > 0 ? (e.varianceAmount / e.budgetedAmount) * 100 : 0,
  statut: e.justificationStatus || 'Non Justifié',
  commentaire: e.justificationComment || null,
  plan_action: null,
  historique_json: []
});

const mapTask = (t: Task) => ({
  id: t.id,
  tenant_id: t.tenantId,
  titre: t.title,
  description: t.description || null,
  service_responsable: t.service || 'Général',
  responsable_nom: t.assignedTo || '',
  date_echeance: t.dueDate,
  statut: t.status,
  date_completion: t.status === 'Terminé' ? new Date().toISOString() : null,
  piece_jointe_url: null
});

const mapSaisieRecord = (sr: SaisieNativeRecord) => ({
  id: sr.id,
  tenant_id: sr.tenantId,
  date_saisie: sr.date,
  service: sr.service,
  description: sr.label,
  montant: sr.amount,
  code_analytique: null,
  rubrique: null,
  type_saisie: sr.type === 'Vente' ? 'Recette' : 'Dépense',
  statut: sr.status === 'Contrôlé' ? 'Validated' : sr.status === 'Rejeté' ? 'Rejected' : 'Draft'
});

const mapRole = (r: Role) => ({
  id: r.id,
  tenant_id: r.tenantId || null,
  nom: r.name,
  description: r.description,
  permissions_json: r.modulePermissions || {},
  visibilites_json: r.moduleVisibility || {}
});

const mapService = (s: string) => ({
  id: `srv-${btoa(encodeURIComponent(s)).replace(/=/g, '').toLowerCase()}`,
  nom: s
});

const mapEntite = (e: Entite) => ({
  id: e.id,
  tenant_id: e.EntrepriseCliente_id,
  nom: e.nom,
  type_entite: e.type
});

const mapTransactionInterEntites = (t: TransactionInterEntites) => ({
  id: t.id,
  entite_emettrice_id: t.entite_emettrice_id,
  entite_receveuse_id: t.entite_receveuse_id,
  produit_service: t.produit_service,
  quantite: t.quantite,
  periode: t.periode,
  methode_valorisation: t.methode_valorisation,
  taux_marge: t.taux_marge || null,
  prix_unitaire_cession: t.prix_unitaire_cession,
  montant_total: t.montant_total,
  justification_prix_negocie: t.justification_prix_negocie || null
});

const mapLignePersonnel = (lp: LignePersonnel) => ({
  id: lp.id,
  tenant_id: lp.EntrepriseCliente_id,
  matricule: lp.matricule,
  categorie: lp.categorie,
  salaire_mensuel_brut: lp.salaire_mensuel_brut,
  date_entree: lp.date_entree,
  historique_augmentations_json: lp.historique_augmentations || []
});

// Helper to send individual tables upsert requests to PostgREST
async function upsertToSupabaseTable(url: string, anonKey: string, table: string, data: any[]): Promise<boolean> {
  if (data.length === 0) return true;
  try {
    const res = await fetch(`${url}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const text = await res.text();
      console.warn(`Supabase upsert into ${table} responded with status ${res.status}: ${text}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Error upserting into table ${table}:`, error);
    return false;
  }
}

// 3. Main synchronization function (runs in the background)
export async function syncAllToSupabase(data: any): Promise<{ success: boolean; message: string }> {
  if (!isSupabaseConfigured()) {
    return { success: false, message: "Supabase non configuré." };
  }
  if (!navigator.onLine) {
    return { success: false, message: "Pas de connexion internet." };
  }

  const { url, anonKey, isRealtime } = getSupabaseConfig();
  if (!isRealtime) {
    return { success: false, message: "Synchronisation temps réel désactivée." };
  }

  try {
    // A. Master Backup State Upsert (into metadata table for bulletproof recovery)
    const metadataPayload = [{
      key: 'global_state',
      value: data,
      updated_at: new Date().toISOString()
    }];
    
    await fetch(`${url}/rest/v1/cgsuite_metadata`, {
      method: 'POST',
      headers: {
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify(metadataPayload)
    }).catch(err => console.log("cgsuite_metadata table not available yet, syncing individual tables instead."));

    // B. Relational tables mapping
    const tenantsData = (data.tenants || []).map(mapTenant);
    const usersData = (data.users || []).map(mapUser);
    const budgetsData = (data.budgets || []).map((b: Budget) => mapBudget(b, data.budgetLines || []));
    const budgetLinesData = (data.budgetLines || []).map(mapBudgetLine);
    const costCentersData = (data.costCenters || []).map(mapCostCenter);
    const allocationKeysData = (data.allocationKeys || []).map(mapAllocationKey);
    const auditLogsData = (data.auditLogs || []).map(mapAuditLog);
    const ecartsData = (data.ecarts || []).map(mapEcart);
    const tasksData = (data.tasks || []).map(mapTask);
    const saisieRecordsData = (data.saisieRecords || []).map(mapSaisieRecord);
    const rolesData = (data.roles || []).map(mapRole);
    const servicesData = (data.services || []).map(mapService);
    const entitesData = (data.entites || []).map(mapEntite);
    const transactionsData = (data.transactionsInterEntites || []).map(mapTransactionInterEntites);
    const lignesPersonnelData = (data.lignesPersonnel || []).map(mapLignePersonnel);

    // Run parallel upserts for all 15 relational tables
    const results = await Promise.all([
      upsertToSupabaseTable(url, anonKey, 'tenants', tenantsData).then(ok => ({ table: 'tenants', ok })),
      upsertToSupabaseTable(url, anonKey, 'users', usersData).then(ok => ({ table: 'users', ok })),
      upsertToSupabaseTable(url, anonKey, 'budgets', budgetsData).then(ok => ({ table: 'budgets', ok })),
      upsertToSupabaseTable(url, anonKey, 'budget_lines', budgetLinesData).then(ok => ({ table: 'budget_lines', ok })),
      upsertToSupabaseTable(url, anonKey, 'cost_centers', costCentersData).then(ok => ({ table: 'cost_centers', ok })),
      upsertToSupabaseTable(url, anonKey, 'allocation_keys', allocationKeysData).then(ok => ({ table: 'allocation_keys', ok })),
      upsertToSupabaseTable(url, anonKey, 'audit_logs', auditLogsData).then(ok => ({ table: 'audit_logs', ok })),
      upsertToSupabaseTable(url, anonKey, 'ecarts', ecartsData).then(ok => ({ table: 'ecarts', ok })),
      upsertToSupabaseTable(url, anonKey, 'tasks', tasksData).then(ok => ({ table: 'tasks', ok })),
      upsertToSupabaseTable(url, anonKey, 'saisie_records', saisieRecordsData).then(ok => ({ table: 'saisie_records', ok })),
      upsertToSupabaseTable(url, anonKey, 'roles', rolesData).then(ok => ({ table: 'roles', ok })),
      upsertToSupabaseTable(url, anonKey, 'services', servicesData).then(ok => ({ table: 'services', ok })),
      upsertToSupabaseTable(url, anonKey, 'entites', entitesData).then(ok => ({ table: 'entites', ok })),
      upsertToSupabaseTable(url, anonKey, 'transactions_inter_entites', transactionsData).then(ok => ({ table: 'transactions_inter_entites', ok })),
      upsertToSupabaseTable(url, anonKey, 'lignes_personnel', lignesPersonnelData).then(ok => ({ table: 'lignes_personnel', ok }))
    ]);

    const failedTables = results.filter(r => !r.ok).map(r => r.table);
    if (failedTables.length > 0) {
      console.warn("Certaines tables Supabase n'ont pas pu être synchronisées :", failedTables.join(", "));
      return { 
        success: false, 
        message: `La synchronisation a échoué pour les tables : ${failedTables.join(", ")}. Assurez-vous d'avoir exécuté le script SQL fourni et désactivé le RLS.` 
      };
    }

    return { success: true, message: "Données synchronisées en temps réel avec Supabase !" };
  } catch (error: any) {
    console.error("Supabase Realtime Sync Error:", error);
    return { success: false, message: error.message || "Erreur de synchronisation." };
  }
}

// 4. Loader function (loads state from Supabase on startup)
export async function loadAllFromSupabase(): Promise<any | null> {
  if (!isSupabaseConfigured()) return null;
  if (!navigator.onLine) return null;

  const { url, anonKey } = getSupabaseConfig();
  try {
    // 1st Priority: Try fetching the full state JSON from cgsuite_metadata
    const resMeta = await fetch(`${url}/rest/v1/cgsuite_metadata?key=eq.global_state&select=value`, {
      headers: {
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`
      }
    });

    if (resMeta.ok) {
      const results = await resMeta.json();
      if (Array.isArray(results) && results.length > 0 && results[0].value) {
        console.log("Successfully restored complete application state from Supabase Cloud Backup !");
        return results[0].value;
      }
    }
  } catch (err) {
    console.warn("Failed to retrieve state from cgsuite_metadata. Database may be uninitialized.", err);
  }

  // 2nd Priority: Fall back to pulling from individual tables if cgsuite_metadata is not found
  try {
    const fetchTable = async (table: string): Promise<any[]> => {
      try {
        const res = await fetch(`${url}/rest/v1/${table}?select=*`, {
          headers: {
            'apikey': anonKey,
            'Authorization': `Bearer ${anonKey}`
          }
        });
        if (res.ok) {
          return await res.json();
        }
        console.warn(`Fetch table ${table} returned status ${res.status}`);
        return [];
      } catch (e) {
        console.warn(`Error fetching table ${table}:`, e);
        return [];
      }
    };

    // Parallel fetch of all 15 relational tables (with resilient fallbacks)
    const [
      tenants, users, budgets, budgetLines, costCenters, allocationKeys, auditLogs,
      ecarts, tasks, saisieRecords, roles, services, entites, transactions, lignesPersonnel
    ] = await Promise.all([
      fetchTable('tenants'),
      fetchTable('users'),
      fetchTable('budgets'),
      fetchTable('budget_lines'),
      fetchTable('cost_centers'),
      fetchTable('allocation_keys'),
      fetchTable('audit_logs'),
      fetchTable('ecarts'),
      fetchTable('tasks'),
      fetchTable('saisie_records'),
      fetchTable('roles'),
      fetchTable('services'),
      fetchTable('entites'),
      fetchTable('transactions_inter_entites'),
      fetchTable('lignes_personnel')
    ]);

    if (tenants.length === 0) return null;

    // Map back to camelCase frontend structures
    const mappedTenants: Tenant[] = tenants.map(t => ({
      id: t.id,
      name: t.name,
      sector: t.sector,
      dbSchema: t.db_schema,
      status: t.status,
      createdAt: t.created_at?.substring(0, 10) || new Date().toISOString().substring(0, 10),
      primaryColor: t.primary_color || '#4f46e5',
      hasERP: t.has_erp || false,
      erpType: t.erp_type,
      diagnosticMaturity: t.diagnostic_maturity,
      legalForm: t.legal_form,
      legalId: t.legal_id,
      country: t.country,
      companySize: t.company_size,
      address: t.address,
      phone: t.phone,
      contactEmail: t.contact_email,
      website: t.website,
      contractOffer: t.contract_offer,
      contractModules: t.contract_modules || [],
      contractStart: t.contract_start,
      contractEnd: t.contract_end,
      maxUsers: t.max_users,
      currency: t.currency,
      language: t.language,
      timezone: t.timezone,
      fiscalYearStart: t.fiscal_year_start
    }));

    const mappedUsers: User[] = users.map(u => ({
      id: u.id,
      tenantId: u.tenant_id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      mfaEnabled: u.mfa_enabled || false,
      password: u.password_hash || 'password',
      fonction: u.fonction
    }));

    const mappedBudgets: Budget[] = budgets.map(b => ({
      id: b.id,
      tenantId: b.tenant_id,
      year: parseInt(b.exercice) || 2026,
      version: b.version,
      status: b.status,
      validatedAt: b.created_at,
      validatedBy: 'Cabinet Admin'
    }));

    const mappedBudgetLines: BudgetLine[] = budgetLines.map(bl => ({
      id: bl.id,
      budgetId: bl.budget_id,
      service: bl.rubrique ? 'Finance' : 'General', // fallback mapping
      accountCode: bl.code_analytique || '',
      accountLabel: bl.rubrique || '',
      amount: Array.isArray(bl.mensualites) ? bl.mensualites.reduce((sum: number, val: number) => sum + val, 0) : 0,
      monthlyBreakdown: bl.mensualites || Array(12).fill(0)
    }));

    const mappedCostCenters: CostCenter[] = costCenters.map(cc => ({
      id: cc.id,
      tenantId: cc.tenant_id,
      code: cc.code,
      name: cc.label,
      type: cc.nature === "Structure" ? "Profit" : "Coût"
    }));

    const mappedAllocationKeys: AllocationKey[] = allocationKeys.map(ak => ({
      id: ak.id,
      tenantId: ak.tenant_id,
      name: ak.name || `Clé Répartition - ${ak.id}`,
      baseCalculation: ak.base_calculation || "Effectifs",
      distribution: ak.distribution || {},
      historyVersion: ak.history_version || 1
    }));

    const mappedAuditLogs: AuditLog[] = auditLogs.map(al => ({
      id: al.id,
      tenantId: al.tenant_id,
      userId: al.user_id,
      userName: al.user_name,
      action: al.action,
      targetObject: al.target_object,
      timestamp: al.timestamp?.replace('T', ' ').substring(0, 19) || new Date().toISOString(),
      ipAddress: al.ip_address || '127.0.0.1'
    }));

    const mappedEcarts: Ecart[] = ecarts.map(e => ({
      id: e.id,
      tenantId: e.tenant_id,
      service: 'Général',
      budgetLineId: e.code_comptable || '',
      accountLabel: e.libelle_compte || '',
      budgetedAmount: parseFloat(e.montant_budget) || 0,
      realizedAmount: parseFloat(e.montant_reel) || 0,
      varianceAmount: parseFloat(e.ecart_valeur) || 0,
      effectVolume: 0,
      effectPrice: 0,
      effectMix: 0,
      justificationStatus: e.statut || 'Non Justifié',
      justificationComment: e.commentaire || undefined
    }));

    const mappedTasks: Task[] = tasks.map(t => ({
      id: t.id,
      tenantId: t.tenant_id,
      title: t.titre || '',
      description: t.description || '',
      type: 'Clôture',
      service: t.service_responsable || 'Général',
      assignedTo: t.responsable_nom || '',
      dueDate: t.date_echeance || '',
      status: t.statut || 'À faire',
      comments: []
    }));

    const mappedSaisieRecords: SaisieNativeRecord[] = saisieRecords.map(sr => ({
      id: sr.id,
      tenantId: sr.tenant_id,
      type: sr.type_saisie === 'Recette' ? 'Vente' : 'Achat',
      label: sr.description || '',
      amount: parseFloat(sr.montant) || 0,
      date: sr.date_saisie || '',
      service: sr.service || '',
      author: 'Comptable',
      status: sr.statut === 'Validated' ? 'Contrôlé' : sr.statut === 'Rejected' ? 'Rejeté' : 'En attente'
    }));

    const mappedRoles: Role[] = roles.map(r => ({
      id: r.id,
      tenantId: r.tenant_id,
      name: r.nom || '',
      description: r.description || '',
      modulePermissions: r.permissions_json || {},
      moduleVisibility: r.visibilites_json || {}
    }));

    const mappedServices: string[] = services.map(s => s.nom);

    const mappedEntites: Entite[] = entites.map(e => ({
      id: e.id,
      EntrepriseCliente_id: e.tenant_id,
      nom: e.nom || '',
      type: e.type_entite || 'Siège'
    }));

    const mappedTransactions: TransactionInterEntites[] = transactions.map(t => ({
      id: t.id,
      entite_emettrice_id: t.entite_emettrice_id,
      entite_receveuse_id: t.entite_receveuse_id,
      produit_service: t.produit_service || '',
      quantite: parseInt(t.quantite) || 0,
      periode: t.periode || '',
      methode_valorisation: t.methode_valorisation || 'cout_plus_marge',
      taux_marge: t.taux_marge ? parseFloat(t.taux_marge) : undefined,
      prix_unitaire_cession: parseFloat(t.prix_unitaire_cession) || 0,
      montant_total: parseFloat(t.montant_total) || 0,
      justification_prix_negocie: t.justification_prix_negocie
    }));

    const mappedLignesPersonnel: LignePersonnel[] = lignesPersonnel.map(lp => ({
      id: lp.id,
      EntrepriseCliente_id: lp.tenant_id,
      matricule: lp.matricule || '',
      categorie: lp.categorie || 'Employé',
      salaire_mensuel_brut: parseFloat(lp.salaire_mensuel_brut) || 0,
      date_entree: lp.date_entree || '',
      historique_augmentations: lp.historique_augmentations_json || []
    }));

    console.log("🎉 Reconstructed complete application state from all 15 individual relational tables!");
    return {
      tenants: mappedTenants,
      users: mappedUsers,
      budgets: mappedBudgets,
      budgetLines: mappedBudgetLines,
      costCenters: mappedCostCenters,
      allocationKeys: mappedAllocationKeys,
      auditLogs: mappedAuditLogs,
      ecarts: mappedEcarts,
      tasks: mappedTasks,
      saisieRecords: mappedSaisieRecords,
      roles: mappedRoles,
      services: mappedServices.length > 0 ? mappedServices : ["Direction Générale", "Finance", "Commercial", "Production", "RH", "Achats", "DSI", "Marketing"],
      currency: "F CFA",
      entites: mappedEntites,
      transactionsInterEntites: mappedTransactions,
      lignesPersonnel: mappedLignesPersonnel
    };
  } catch (error) {
    console.warn("Failed to fetch from individual tables:", error);
  }

  return null;
}
