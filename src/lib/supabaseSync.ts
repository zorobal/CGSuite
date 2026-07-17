import { Tenant, User, Budget, BudgetLine, CostCenter, AllocationKey, AuditLog, SaisieNativeRecord, Task, Role } from "../types";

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
  source_center_id: ak.id,
  target_centers_json: ak.distribution || {},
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
    // We try to save the entire state in cgsuite_metadata. If the metadata table doesn't exist yet, we catch it.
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
    }).catch(err => console.log("cgsuite_metadata table not available yet, syncing normal relational tables instead."));

    // B. Relational tables upsert
    const tenantsData = (data.tenants || []).map(mapTenant);
    const usersData = (data.users || []).map(mapUser);
    const budgetsData = (data.budgets || []).map((b: Budget) => mapBudget(b, data.budgetLines || []));
    const budgetLinesData = (data.budgetLines || []).map(mapBudgetLine);
    const costCentersData = (data.costCenters || []).map(mapCostCenter);
    const allocationKeysData = (data.allocationKeys || []).map(mapAllocationKey);
    const auditLogsData = (data.auditLogs || []).map(mapAuditLog);

    // Run parallel upserts
    await Promise.all([
      upsertToSupabaseTable(url, anonKey, 'tenants', tenantsData),
      upsertToSupabaseTable(url, anonKey, 'users', usersData),
      upsertToSupabaseTable(url, anonKey, 'budgets', budgetsData),
      upsertToSupabaseTable(url, anonKey, 'budget_lines', budgetLinesData),
      upsertToSupabaseTable(url, anonKey, 'cost_centers', costCentersData),
      upsertToSupabaseTable(url, anonKey, 'allocation_keys', allocationKeysData),
      upsertToSupabaseTable(url, anonKey, 'audit_logs', auditLogsData)
    ]);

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
      const res = await fetch(`${url}/rest/v1/${table}?select=*`, {
        headers: {
          'apikey': anonKey,
          'Authorization': `Bearer ${anonKey}`
        }
      });
      if (res.ok) {
        return await res.json();
      }
      return [];
    };

    const [tenants, users, budgets, budgetLines, costCenters, allocationKeys, auditLogs] = await Promise.all([
      fetchTable('tenants'),
      fetchTable('users'),
      fetchTable('budgets'),
      fetchTable('budget_lines'),
      fetchTable('cost_centers'),
      fetchTable('allocation_keys'),
      fetchTable('audit_logs')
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
      name: `Clé Répartition - ${ak.id}`,
      baseCalculation: "Effectifs",
      distribution: ak.target_centers_json || {},
      historyVersion: 1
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

    console.log("Reconstructed partial state from relational tables.");
    return {
      tenants: mappedTenants,
      users: mappedUsers,
      budgets: mappedBudgets,
      budgetLines: mappedBudgetLines,
      costCenters: mappedCostCenters,
      allocationKeys: mappedAllocationKeys,
      auditLogs: mappedAuditLogs,
      ecarts: [],
      tasks: [],
      saisieRecords: [],
      roles: [],
      services: [],
      currency: "F CFA"
    };
  } catch (error) {
    console.warn("Failed to fetch from individual tables:", error);
  }

  return null;
}
