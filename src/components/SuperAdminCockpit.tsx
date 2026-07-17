import React, { useState, useEffect } from "react";
import { Tenant, User, AuditLog } from "../types";
import { 
  Building, Users, Activity, PlusCircle, Lock, 
  Unlock, Trash2, FileText, Database, CheckCircle2,
  Phone, Coins, Clock, ArrowRight, Info, Edit,
  Settings, Server, HelpCircle, HardDrive, ShieldCheck, 
  Sliders, Copy, AlertCircle, Mail, Key
} from "lucide-react";

import SuperAdminSupabase from "./SuperAdminSupabase";
import SuperAdminBackups from "./SuperAdminBackups";
import SuperAdminContracts from "./SuperAdminContracts";
import SuperAdminDiagnostics from "./SuperAdminDiagnostics";
import SuperAdminWizard from "./SuperAdminWizard";

interface SuperAdminCockpitProps {
  tenants: Tenant[];
  users: User[];
  auditLogs: AuditLog[];
  currentUser: User;
  onUpdateTenants: (tenants: Tenant[]) => void;
  onUpdateUsers: (users: User[]) => void;
  onAddAuditLog: (action: string, target: string, tenantId?: string) => void;
  onEnterTransverse: (tenant: Tenant) => void;
  activeAdminTab: "dashboard" | "clients" | "contracts" | "admins" | "backup" | "supervision" | "support" | "settings" | "supabase";
  setActiveAdminTab: (tab: any) => void;
  globalData?: any;
}

export default function SuperAdminCockpit({
  tenants,
  users,
  auditLogs,
  currentUser,
  onUpdateTenants,
  onUpdateUsers,
  onAddAuditLog,
  onEnterTransverse,
  activeAdminTab,
  setActiveAdminTab,
  globalData
}: SuperAdminCockpitProps) {
  // Navigation & General UI states
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);

  useEffect(() => {
    setShowAddForm(false);
    setEditingTenant(null);
  }, [activeAdminTab]);

  // Search/Filters
  const [clientSearch, setClientSearch] = useState("");
  const [adminSearch, setAdminSearch] = useState("");
  const [selectedTenantAdminFilter, setSelectedTenantAdminFilter] = useState("all");

  // Local settings states
  const [priceEssentiel, setPriceEssentiel] = useState(149);
  const [priceAvance, setPriceAvance] = useState(399);
  const [pricePremium, setPricePremium] = useState(999);
  const [forceMfaGlobally, setForceMfaGlobally] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState(30);

  // Backup states managed in parent to maintain simulation history
  const [backups, setBackups] = useState<Array<{ id: string; tenantId: string; tenantName: string; date: string; size: string; file: string; tables: number; status: string }>>([
    { id: "b1", tenantId: "tenant-louise", tenantName: "Louise SAS", date: "2026-07-10 23:00", size: "1.4 MB", file: "backup_louise_2026-07-10.sql", tables: 9, status: "Validé & Chiffré AES-256" },
    { id: "b2", tenantId: "tenant-carrefour", tenantName: "Carrefour SAS", date: "2026-07-12 04:15", size: "4.8 MB", file: "backup_carrefour_2026-07-12.sql", tables: 12, status: "Validé & Chiffré AES-256" }
  ]);

  // Derived dashboard stats
  const activeTenantsCount = tenants.filter(t => t.status === "Active").length;
  const suspendedTenantsCount = tenants.filter(t => t.status === "Suspended").length;
  const totalUsersCount = users.length;

  const handleSaveEditTenant = (updatedTenant: Tenant) => {
    const updated = tenants.map(t => t.id === updatedTenant.id ? updatedTenant : t);
    onUpdateTenants(updated);
    onAddAuditLog("UPDATE_TENANT_INFO", `Le SuperAdmin a modifié les informations de l'entreprise "${updatedTenant.name}"`, updatedTenant.id);
    setFeedback(`L'entreprise "${updatedTenant.name}" a été mise à jour avec succès.`);
    setEditingTenant(null);
    setTimeout(() => setFeedback(null), 3000);
  };

  // Actions for Client directory
  const handleToggleTenantStatus = (tenant: Tenant) => {
    const newStatus = tenant.status === "Active" ? "Suspended" : "Active";
    const updated = tenants.map(t => {
      if (t.id === tenant.id) {
        return { ...t, status: newStatus as any };
      }
      return t;
    });
    onUpdateTenants(updated);
    onAddAuditLog("TOGGLE_TENANT_STATUS", `Le SuperAdmin a modifié le statut de l'entreprise "${tenant.name}" vers : ${newStatus}`, tenant.id);
    setFeedback(`Le statut de l'entreprise "${tenant.name}" a été modifié avec succès.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleDeleteTenant = (tenant: Tenant) => {
    if (confirm(`Êtes-vous certain de vouloir supprimer définitivement l'entreprise "${tenant.name}" et tous ses utilisateurs rattachés ? Cette action est irréversible.`)) {
      onUpdateTenants(tenants.filter(t => t.id !== tenant.id));
      onUpdateUsers(users.filter(u => u.tenantId !== tenant.id));
      onAddAuditLog("DELETE_CLIENT_ENTERPRISE", `Suppression définitive du tenant client "${tenant.name}" par le cabinet.`, tenant.id);
      setFeedback(`L'entreprise "${tenant.name}" a été supprimée définitivement.`);
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  // Callback from Onboarding Wizard
  const handleCreateEnterpriseFromWizard = (payload: any) => {
    const newTenantId = `tenant-${Date.now()}`;
    const newAdminUserId = `user-${Date.now()}`;

    // 1. Construct Tenant object
    const newTenant: Tenant = {
      id: newTenantId,
      name: payload.name.trim(),
      sector: payload.sector,
      dbSchema: `schema_${payload.name.trim().toLowerCase().replace(/[^a-z0-9]/g, "_")}`,
      status: "Active",
      createdAt: new Date().toISOString().substring(0, 10),
      primaryColor: payload.primaryColor,
      hasERP: payload.hasERP,
      erpType: payload.hasERP ? payload.erpType : undefined,
      diagnosticMaturity: payload.diagnosticMaturity,
      legalForm: payload.legalForm,
      legalId: payload.legalId.trim() || undefined,
      country: payload.country,
      companySize: payload.companySize,
      logoUrl: payload.logoUrl || undefined,
      address: payload.address.trim() || undefined,
      phone: payload.phone.trim() || undefined,
      contactEmail: payload.contactEmail.trim(),
      contractOffer: payload.contractOffer,
      contractModules: payload.contractModules,
      contractStart: payload.contractStart,
      contractEnd: payload.contractEnd || undefined,
      maxUsers: payload.maxUsers,
      currency: payload.currency,
      language: payload.language,
      timezone: payload.timezone,
      fiscalYearStart: payload.fiscalYearStart
    };

    // 2. Construct simultaneous Administrator User (Section 7.3 Step 1)
    const newAdmin: User = {
      id: newAdminUserId,
      name: payload.adminName.trim(),
      email: payload.adminEmail.trim(),
      role: "ADMIN_ENTREPRISE",
      tenantId: newTenantId,
      mfaEnabled: true,
      status: "Inactive", // "En attente d'activation" par défaut
      password: payload.adminPassword || "password",
      fonction: `Administrateur ${payload.name.trim()}`
    };

    onUpdateTenants([...tenants, newTenant]);
    onUpdateUsers([...users, newAdmin]);

    // 3. Log actions in trail
    onAddAuditLog("CREATE_CLIENT_ENTERPRISE", `Création de l'entreprise ${newTenant.name}`, newTenantId);
    onAddAuditLog("CREATE_COMPANY_ADMIN", `Provisionnement simultané de l'administrateur ${newAdmin.name} (${newAdmin.email}) - Statut: En attente d'activation`, newTenantId);

    setFeedback(`L'entreprise "${newTenant.name}" et son compte Administrateur ont été créés avec succès.`);
    setShowAddForm(false);
    setActiveAdminTab("clients");

    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  // Simulated activation trigger for admins
  const handleSimulateActivationLink = (user: User) => {
    onAddAuditLog("SEND_ACTIVATION_LINK", `Simulation d'envoi de mail d'activation à ${user.name} (${user.email})`, user.tenantId);
    alert(`✨ Mail d'activation envoyé à ${user.email} ! (Simulation d'envoi de lien CGSuite)`);
  };

  // Toggle MFA for individual admins
  const handleToggleUserMFA = (user: User) => {
    const updated = users.map(u => {
      if (u.id === user.id) {
        return { ...u, mfaEnabled: !u.mfaEnabled };
      }
      return u;
    });
    onUpdateUsers(updated);
    onAddAuditLog("TOGGLE_MFA_ADMIN", `Modification de l'état MFA pour ${user.name} (Nouveau : ${!user.mfaEnabled ? 'Activé' : 'Désactivé'})`, user.tenantId);
  };

  // Filter lists based on inputs
  const filteredTenants = tenants.filter(t => 
    t.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    (t.sector && t.sector.toLowerCase().includes(clientSearch.toLowerCase()))
  );

  const filteredAdmins = users.filter(u => {
    const isAdmin = u.role === "ADMIN_ENTREPRISE" || (u.role as string) === "ADMIN_CLIENT" || (u.role as string) === "ADMIN";
    if (!isAdmin) return false;
    const matchesSearch = u.name.toLowerCase().includes(adminSearch.toLowerCase()) || 
                          u.email.toLowerCase().includes(adminSearch.toLowerCase());
    const matchesTenant = selectedTenantAdminFilter === "all" || u.tenantId === selectedTenantAdminFilter;
    return matchesSearch && matchesTenant;
  });

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
      {/* SuperAdmin Global Console Header */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-400">
            <Activity size={18} className="animate-pulse" />
            <span className="text-[10px] uppercase font-black tracking-widest">Console Globale SuperAdmin CGSuite</span>
          </div>
          <h2 className="text-xl font-black mt-1 uppercase tracking-tight">Espace Supervision Cabinet & Multi-Tenant</h2>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Pilotez l'ensemble de vos clients, schémas de données, diagnostics informatiques et configurations de synchronisation Supabase.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setShowAddForm(true); setActiveAdminTab("clients"); }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer shadow-md"
          >
            <PlusCircle size={15} />
            <span>Créer Entreprise</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-2xl text-xs flex items-center space-x-2 font-bold shadow-sm">
          <CheckCircle2 size={18} className="text-indigo-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* STANDARD TABS ROUTER */}
      {showAddForm && activeAdminTab === "clients" ? (
        <SuperAdminWizard 
          onCancel={() => setShowAddForm(false)} 
          onSave={handleCreateEnterpriseFromWizard} 
        />
      ) : (
        /* STANDARD TABS ROUTER */
        <div className="space-y-6">
          
          {/* TAB 1: TABLEAU DE BORD GLOBAL */}
          {activeAdminTab === "dashboard" && (
            <div className="space-y-6 animate-fadeIn">
              {/* Platform Stats Bento */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Entreprises Totales</span>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">{tenants.length}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-[9px] uppercase font-black text-emerald-500 tracking-wider block">Accès Actifs (Isolation OK)</span>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">{activeTenantsCount}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-[9px] uppercase font-black text-rose-500 tracking-wider block">Entreprises Suspendues</span>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">{suspendedTenantsCount}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-[9px] uppercase font-black text-indigo-500 tracking-wider block">Utilisateurs Multi-Tenants</span>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">{totalUsersCount}</p>
                </div>
              </div>

              {/* Grid with Tenant Quick Stats & Status */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                  <div>
                    <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
                      <Building size={14} className="text-indigo-600" />
                      Statut des Schémas SQL Clients Récent
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Vérification de l'intégrité de la structure relationnelle multi-tenant.</p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {tenants.map(t => (
                      <div key={t.id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-800">{t.name}</p>
                          <span className="text-[9px] font-mono text-slate-400">Database Schema: {t.dbSchema}</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {t.companySize || "PME"}
                          </span>
                          <span className={`px-2 py-0.5 text-[8px] font-black uppercase tracking-wide rounded-md ${
                            t.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}>
                            {t.status === "Active" ? "Active" : "Suspendu"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                  <div>
                    <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-indigo-600" />
                      Normes RGPD & Cabinet
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Isolation totale et respect des audits de traçabilité.</p>
                  </div>
                  <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 space-y-2 text-[11px] leading-relaxed text-indigo-950 font-medium">
                    <p>🔒 <strong>Isolation Physique :</strong> Chaque entreprise possède son propre identifiant de partition. Aucun transit de données inter-tenant n'est possible.</p>
                    <p>📝 <strong>Audit en continu :</strong> Toute entrée SuperAdmin sur l'espace d'un client déclenche un log d'audit non modifiable.</p>
                  </div>
                </div>
              </div>

              {/* Added sections: Alerte d'Exploitation et Usage & Modules les plus Utilisés */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Alerte d'Exploitation et Usage */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                  <div>
                    <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
                      <AlertCircle size={14} className="text-amber-500 animate-pulse" />
                      Alertes d'Exploitation & Usage
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Événements de supervision, tentatives de connexion et anomalies d'isolation.</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-3 bg-rose-50 border border-rose-100 rounded-2xl">
                      <ShieldCheck size={16} className="text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-black text-rose-900">Tentative MFA Ignorée - Acme Production SA</p>
                        <p className="text-[10px] text-rose-700 font-medium mt-0.5">Un administrateur a tenté de désactiver le MFA requis globalement. Bloqué par la politique cabinet.</p>
                        <span className="text-[9px] text-rose-400 font-mono mt-1 block">Il y a 14 min • IP 92.145.2.10</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-100 rounded-2xl">
                      <Database size={16} className="text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-black text-amber-900">Synchronisation ERP en suspens</p>
                        <p className="text-[10px] text-amber-700 font-medium mt-0.5">Le tenant Maison Louise a un décalage de synchronisation de factures depuis 24 heures.</p>
                        <span className="text-[9px] text-amber-400 font-mono mt-1 block">Il y a 2 heures • Connecteur Odoo API</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-emerald-50 border border-emerald-100 rounded-2xl">
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-black text-emerald-900">Sauvegarde Hebdomadaire Réussie</p>
                        <p className="text-[10px] text-emerald-700 font-medium mt-0.5">Toutes les bases clients ont été sauvegardées et chiffrées en AES-256 avec succès.</p>
                        <span className="text-[9px] text-emerald-400 font-mono mt-1 block">Ce matin à 04:00 • 3/3 Tenants</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Modules les plus Utilisés */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                  <div>
                    <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
                      <Sliders size={14} className="text-indigo-600" />
                      Modules les plus Utilisés
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">Taux d'utilisation et d'engagement par module d'application.</p>
                  </div>

                  <div className="space-y-4 pt-2">
                    {[
                      { name: "Saisie Collaborative (OCR & IA)", usage: 88, color: "bg-indigo-600" },
                      { name: "Suivi des Écarts Budgétaires", usage: 74, color: "bg-emerald-500" },
                      { name: "Validation & Budgétisation", usage: 58, color: "bg-amber-500" },
                      { name: "Assistant Cabinet IA (Gemini)", usage: 45, color: "bg-cyan-500" },
                      { name: "Suivi des Tâches & Clôtures", usage: 32, color: "bg-slate-400" },
                    ].map((mod, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-700">{mod.name}</span>
                          <span className="font-mono font-black text-indigo-600">{mod.usage}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${mod.color} rounded-full transition-all duration-500`} style={{ width: `${mod.usage}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ENTREPRISES CLIENTES DIRECTORY */}
          {activeAdminTab === "clients" && (
            <div className="space-y-6 animate-fadeIn">
              {editingTenant ? (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden p-6 md:p-8 space-y-6 animate-fadeIn">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-sm font-black text-[#0F172A] uppercase tracking-tight flex items-center gap-2">
                        <span>Modifier l'Entreprise Client</span>
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[9px] rounded-full font-black uppercase font-mono">
                          {editingTenant.id}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5 font-medium">Modifiez tous les paramètres de l'entreprise, y compris les informations d'onboarding, de contrat et techniques.</p>
                    </div>
                    <button
                      onClick={() => setEditingTenant(null)}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase rounded-lg transition-all cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveEditTenant(editingTenant);
                    }}
                    className="space-y-6 text-xs text-slate-700"
                  >
                    {/* Sector 1: Identification */}
                    <div className="space-y-4">
                      <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider border-b border-indigo-50 pb-1 flex items-center gap-1">
                        <Building size={14} />
                        1. Identification de l'Entreprise
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Nom de l'entreprise</label>
                          <input
                            type="text"
                            required
                            value={editingTenant.name}
                            onChange={(e) => setEditingTenant({ ...editingTenant, name: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Secteur d'activité</label>
                          <input
                            type="text"
                            required
                            value={editingTenant.sector || ""}
                            onChange={(e) => setEditingTenant({ ...editingTenant, sector: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Forme Juridique</label>
                          <select
                            value={editingTenant.legalForm || "SAS"}
                            onChange={(e) => setEditingTenant({ ...editingTenant, legalForm: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden bg-white"
                          >
                            <option value="SAS">SAS</option>
                            <option value="SARL">SARL</option>
                            <option value="SA">SA</option>
                            <option value="EURL">EURL</option>
                            <option value="SNC">SNC</option>
                            <option value="Profession Libérale">Profession Libérale</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">SIRET / ID Légal</label>
                          <input
                            type="text"
                            value={editingTenant.legalId || ""}
                            onChange={(e) => setEditingTenant({ ...editingTenant, legalId: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Taille d'entreprise</label>
                          <select
                            value={editingTenant.companySize || "PME"}
                            onChange={(e) => setEditingTenant({ ...editingTenant, companySize: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden bg-white"
                          >
                            <option value="TPE">TPE (&lt; 10 salariés)</option>
                            <option value="PME">PME (&lt; 250 salariés)</option>
                            <option value="ETI">ETI (&lt; 5000 salariés)</option>
                            <option value="GE">Grande Entreprise</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Pays</label>
                          <input
                            type="text"
                            value={editingTenant.country || "France"}
                            onChange={(e) => setEditingTenant({ ...editingTenant, country: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">URL Logo (Image)</label>
                          <input
                            type="text"
                            placeholder="https://..."
                            value={editingTenant.logoUrl || ""}
                            onChange={(e) => setEditingTenant({ ...editingTenant, logoUrl: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Couleur primaire du thème</label>
                          <div className="flex items-center space-x-2">
                            <input
                              type="color"
                              value={editingTenant.primaryColor || "#4f46e5"}
                              onChange={(e) => setEditingTenant({ ...editingTenant, primaryColor: e.target.value })}
                              className="w-10 h-9 p-0 border border-slate-200 rounded-xl cursor-pointer bg-white"
                            />
                            <input
                              type="text"
                              value={editingTenant.primaryColor || "#4f46e5"}
                              onChange={(e) => setEditingTenant({ ...editingTenant, primaryColor: e.target.value })}
                              className="flex-1 px-3 py-2 border border-slate-200 rounded-xl font-mono font-bold text-slate-700 focus:outline-hidden text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sector 2: Coordonnées */}
                    <div className="space-y-4 pt-2">
                      <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider border-b border-indigo-50 pb-1 flex items-center gap-1">
                        <Phone size={14} />
                        2. Coordonnées de Contact
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Adresse Siège Social</label>
                          <input
                            type="text"
                            value={editingTenant.address || ""}
                            onChange={(e) => setEditingTenant({ ...editingTenant, address: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Téléphone de contact</label>
                          <input
                            type="text"
                            value={editingTenant.phone || ""}
                            onChange={(e) => setEditingTenant({ ...editingTenant, phone: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Adresse E-mail principale</label>
                          <input
                            type="email"
                            value={editingTenant.contactEmail || ""}
                            onChange={(e) => setEditingTenant({ ...editingTenant, contactEmail: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Sector 3: Fonctionnalités & Diagnostic */}
                    <div className="space-y-4 pt-2">
                      <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider border-b border-indigo-50 pb-1 flex items-center gap-1">
                        <Sliders size={14} />
                        3. Paramétrage Fonctionnel, ERP & Diagnostic
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Devise de l'entreprise</label>
                          <input
                            type="text"
                            value={editingTenant.currency || "EUR"}
                            onChange={(e) => setEditingTenant({ ...editingTenant, currency: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Langue de l'interface</label>
                          <input
                            type="text"
                            value={editingTenant.language || "FR"}
                            onChange={(e) => setEditingTenant({ ...editingTenant, language: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Fuseau horaire</label>
                          <input
                            type="text"
                            value={editingTenant.timezone || "Europe/Paris (UTC+1)"}
                            onChange={(e) => setEditingTenant({ ...editingTenant, timezone: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Début de l'exercice fiscal</label>
                          <input
                            type="date"
                            value={editingTenant.fiscalYearStart ? editingTenant.fiscalYearStart.substring(0, 10) : ""}
                            onChange={(e) => setEditingTenant({ ...editingTenant, fiscalYearStart: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Maturité de diagnostic financier</label>
                          <select
                            value={editingTenant.diagnosticMaturity || "Moyen"}
                            onChange={(e) => setEditingTenant({ ...editingTenant, diagnosticMaturity: e.target.value as any })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden bg-white"
                          >
                            <option value="Faible">Maturité Faible</option>
                            <option value="Moyen">Maturité Moyenne</option>
                            <option value="Élevé">Maturité Élevée</option>
                          </select>
                        </div>
                        <div className="flex flex-col justify-center bg-slate-50 p-3.5 rounded-2xl border border-slate-150">
                          <label className="flex items-center space-x-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={!!editingTenant.hasERP}
                              onChange={(e) => setEditingTenant({ ...editingTenant, hasERP: e.target.checked })}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                            />
                            <div>
                              <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide">Connecté à un ERP</span>
                              <p className="text-[9px] text-slate-400 font-medium">Permet l'intégration automatique des factures</p>
                            </div>
                          </label>
                        </div>
                        {editingTenant.hasERP && (
                          <div>
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Type d'ERP Connecté</label>
                            <input
                              type="text"
                              value={editingTenant.erpType || ""}
                              onChange={(e) => setEditingTenant({ ...editingTenant, erpType: e.target.value })}
                              placeholder="SAP, Odoo, Sage..."
                              className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Save Buttons */}
                    <div className="flex items-center justify-end space-x-2 border-t border-slate-100 pt-5">
                      <button
                        type="button"
                        onClick={() => setEditingTenant(null)}
                        className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-500 font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md"
                      >
                        Sauvegarder les Modifications
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
                        <Building size={14} className="text-indigo-600" />
                        Répertoire des Entreprises Clientes (Tenants Isolés)
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 font-medium">Accès transverse tracé et pilotage d'isolation RGPD.</p>
                    </div>

                    <input
                      type="text"
                      placeholder="Filtrer par nom ou secteur..."
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      className="px-3.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50 w-full sm:w-64 focus:outline-hidden"
                    />
                  </div>

                  <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                          <th className="px-6 py-4">Nom de l'Entreprise</th>
                          <th className="px-6 py-4">Secteur</th>
                          <th className="px-6 py-4">Schéma SQL Isolé</th>
                          <th className="px-6 py-4">Statut de l'Accès</th>
                          <th className="px-6 py-4">Date de Création</th>
                          <th className="px-6 py-4">Maturité ERP</th>
                          <th className="px-6 py-4 text-right">Actions de Supervision</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {filteredTenants.map(t => {
                          const isSuspended = t.status === "Suspended";
                          return (
                            <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-4 font-bold text-slate-800">
                                <div className="flex items-center space-x-2">
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.primaryColor || '#4f46e5' }} />
                                  <span>{t.name}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-slate-600 text-xs font-medium">{t.sector || "Industrie"}</td>
                              <td className="px-6 py-4 text-xs font-mono font-bold text-indigo-600">{t.dbSchema}</td>
                              <td className="px-6 py-4">
                                <span className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md ${
                                  isSuspended ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                                }`}>
                                  {isSuspended ? "Suspendu" : "Actif (Isolé)"}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-xs text-slate-400 font-medium">{t.createdAt}</td>
                              <td className="px-6 py-4 text-xs">
                                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                  t.diagnosticMaturity === "Élevé" 
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                                    : t.diagnosticMaturity === "Faible"
                                      ? "bg-amber-50 text-amber-700 border border-amber-100"
                                      : "bg-slate-100 text-slate-700"
                                }`}>
                                  {t.diagnosticMaturity || "Moyen"}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end space-x-2">
                                  <button
                                    onClick={() => setEditingTenant(t)}
                                    className="text-[9px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-black uppercase tracking-wider px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit size={10} />
                                    <span>Modifier</span>
                                  </button>
                                  <button
                                    onClick={() => onEnterTransverse(t)}
                                    className="text-[9px] bg-slate-900 hover:bg-slate-800 text-white font-black uppercase tracking-wider px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                                  >
                                    <Lock size={10} />
                                    <span>Mode Transverse</span>
                                  </button>
                                  <button
                                    onClick={() => handleToggleTenantStatus(t)}
                                    className={`text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1 cursor-pointer ${
                                      isSuspended 
                                        ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white" 
                                        : "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white"
                                    }`}
                                  >
                                    {isSuspended ? <Unlock size={10} /> : <Lock size={10} />}
                                    <span>{isSuspended ? "Activer" : "Suspendre"}</span>
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTenant(t)}
                                    className="bg-slate-50 hover:bg-rose-600 hover:text-white border border-slate-200 text-slate-500 hover:border-rose-600 p-1.5 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LICENCES ET CONTRATS */}
          {activeAdminTab === "contracts" && (
            <div className="animate-fadeIn">
              <SuperAdminContracts 
                tenants={tenants} 
                onUpdateTenants={onUpdateTenants} 
                onAddAuditLog={onAddAuditLog} 
                setFeedback={setFeedback} 
              />
            </div>
          )}

          {/* TAB 4: COMPTES ACCES ADMINISTRATEUR ENTREPRISE */}
          {activeAdminTab === "admins" && (
            <div className="space-y-6 animate-fadeIn">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
                      <Users size={14} className="text-indigo-600" />
                      Comptes Administrateurs d'Entreprises
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Gérez les accès administrateurs isolés de chaque tenant.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={selectedTenantAdminFilter}
                      onChange={(e) => setSelectedTenantAdminFilter(e.target.value)}
                      className="px-3.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-hidden"
                    >
                      <option value="all">Toutes les entreprises</option>
                      {tenants.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>

                    <input
                      type="text"
                      placeholder="Rechercher par nom / mail..."
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      className="px-3.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-hidden w-full sm:w-48"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        <th className="px-6 py-4">Administrateur</th>
                        <th className="px-6 py-4">Adresse E-mail</th>
                        <th className="px-6 py-4">Entreprise rattachée</th>
                        <th className="px-6 py-4">MFA Double Facteur</th>
                        <th className="px-6 py-4">Statut d'Activation</th>
                        <th className="px-6 py-4 text-right">Actions administratives</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredAdmins.map(u => {
                        const tenant = tenants.find(t => t.id === u.tenantId);
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/50">
                            <td className="px-6 py-4 font-bold text-slate-800">
                              <div>
                                <p className="text-xs">{u.name}</p>
                                <span className="text-[9px] text-slate-400 font-medium">{u.fonction}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-xs font-mono font-bold text-slate-600">{u.email}</td>
                            <td className="px-6 py-4 text-xs font-bold text-slate-700">{tenant ? tenant.name : "Non rattaché"}</td>
                            <td className="px-6 py-4">
                              <label className="flex items-center space-x-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={!!u.mfaEnabled}
                                  onChange={() => handleToggleUserMFA(u)}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                                />
                                <span className="text-[10px] text-slate-500 font-bold">Exiger double facteur</span>
                              </label>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md ${
                                u.status === "Active" 
                                  ? "bg-emerald-100 text-emerald-800" 
                                  : "bg-amber-100 text-amber-800"
                              }`}>
                                {u.status === "Active" ? "Activé" : "En attente d'activation"}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end space-x-2">
                                <button
                                  onClick={() => handleSimulateActivationLink(u)}
                                  className="text-[9px] bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-200 hover:border-indigo-600 font-black uppercase tracking-wider px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                >
                                  <Mail size={10} />
                                  <span>Renvoyer l'activation</span>
                                </button>
                                <button
                                  onClick={() => {
                                    const updated = users.map(user => user.id === u.id ? { ...user, status: user.status === "Active" ? "Inactive" : "Active" as any } : user);
                                    onUpdateUsers(updated);
                                    onAddAuditLog("TOGGLE_ADMIN_STATUS", `Modification de l'état d'activation pour ${u.name}`);
                                  }}
                                  className="text-[9px] bg-slate-50 hover:bg-slate-200 text-slate-600 font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border border-slate-200 transition-all cursor-pointer"
                                >
                                  Basculer l'accès
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SAUVEGARDE ET RESTITUTION */}
          {activeAdminTab === "backup" && (
            <div className="animate-fadeIn">
              <SuperAdminBackups 
                tenants={tenants} 
                backups={backups} 
                setBackups={setBackups} 
                onAddAuditLog={onAddAuditLog} 
                setFeedback={setFeedback} 
              />
            </div>
          )}

          {/* TAB 6: SUPERVISION TECHNIQUE */}
          {activeAdminTab === "supervision" && (
            <div className="animate-fadeIn">
              <SuperAdminDiagnostics 
                tenants={tenants} 
                users={users} 
                auditLogs={auditLogs} 
                onAddAuditLog={onAddAuditLog} 
                setFeedback={setFeedback} 
                initialTab="supervision" 
              />
            </div>
          )}

          {/* TAB 7: DIAGNOSTIC & SUPPORT */}
          {activeAdminTab === "support" && (
            <div className="animate-fadeIn">
              <SuperAdminDiagnostics 
                tenants={tenants} 
                users={users} 
                auditLogs={auditLogs} 
                onAddAuditLog={onAddAuditLog} 
                setFeedback={setFeedback} 
                initialTab="support" 
              />
            </div>
          )}

          {/* TAB 8: INTEGRATION SUPABASE */}
          {activeAdminTab === "supabase" && (
            <div className="animate-fadeIn">
              <SuperAdminSupabase onAddAuditLog={onAddAuditLog} data={globalData} />
            </div>
          )}

          {/* TAB 9: PARAMÈTRES GLOBAUX */}
          {activeAdminTab === "settings" && (
            <div className="space-y-6 animate-fadeIn">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6 max-w-3xl mx-auto">
                <div>
                  <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
                    <Settings size={14} className="text-indigo-600" />
                    Paramètres d'Abonnement & Sécurité Globale
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Configurez les clauses de pricing par défaut du cabinet et les verrous de sécurité.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-b border-slate-100 py-5">
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Tarif Formule Essentiel (€/mois)</label>
                    <input
                      type="number"
                      value={priceEssentiel}
                      onChange={(e) => setPriceEssentiel(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-slate-50 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Tarif Formule Avancé (€/mois)</label>
                    <input
                      type="number"
                      value={priceAvance}
                      onChange={(e) => setPriceAvance(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-slate-50 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Tarif Formule Premium (€/mois)</label>
                    <input
                      type="number"
                      value={pricePremium}
                      onChange={(e) => setPricePremium(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-slate-50 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">Normes d'accès & Sécurité de l'Infrastructure</h4>
                  
                  <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-xs font-bold text-[#0F172A] block">Forcer l'authentification MFA à double facteur</span>
                      <span className="text-[10px] text-slate-400 font-medium">Recommandé pour tous les administrateurs et comptables d'entreprise.</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={forceMfaGlobally}
                        onChange={(e) => {
                          setForceMfaGlobally(e.target.checked);
                          onAddAuditLog("TOGGLE_GLOBAL_MFA", `MFA Global forcé défini sur : ${e.target.checked}`);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100 gap-3">
                    <div>
                      <span className="text-xs font-bold text-[#0F172A] block">Durée de vie maximale d'une session (Minutes)</span>
                      <span className="text-[10px] text-slate-400 font-medium">Déconnexion automatique de l'utilisateur après inactivité.</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="number"
                        min={5}
                        max={180}
                        value={sessionTimeout}
                        onChange={(e) => setSessionTimeout(parseInt(e.target.value) || 30)}
                        className="w-16 px-2.5 py-1 text-xs border border-slate-200 rounded-lg font-bold bg-white focus:outline-hidden"
                      />
                      <span className="text-xs font-bold text-slate-500">minutes</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => {
                      onAddAuditLog("SAVE_GLOBAL_SETTINGS", "Paramètres d'abonnement et de sécurité mis à jour.");
                      setFeedback("Paramètres sauvegardés avec succès !");
                      setTimeout(() => setFeedback(null), 3000);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-xl cursor-pointer transition-all"
                  >
                    Enregistrer les paramètres
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Platform Audit Logs Console */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div>
          <h3 className="text-xs uppercase font-black text-[#0F172A] tracking-wider flex items-center gap-1.5">
            <FileText size={14} className="text-indigo-600" />
            Journal de Traçabilité Global & Audits d'Accès Transverses
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">Conforme RGPD : Historique en temps réel des actions transverses des SuperAdmins et de l'administration.</p>
        </div>

        <div className="max-h-72 overflow-y-auto border border-slate-100 rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Utilisateur Cabinet / Client</th>
                <th className="px-4 py-3">Action Trace</th>
                <th className="px-4 py-3">Objet Ciblé</th>
                <th className="px-4 py-3">Tenant ID</th>
                <th className="px-4 py-3">Adresse IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-mono text-[10px]">
              {auditLogs.map(log => {
                const isTransverse = log.action === "SUPER_ADMIN_TRANSVERSE_ACCESS";
                return (
                  <tr key={log.id} className={`hover:bg-slate-50/50 ${isTransverse ? "bg-amber-50/40" : ""}`}>
                    <td className="px-4 py-2.5 text-slate-400">{log.timestamp}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-700">
                      {log.userName} <span className="text-[8px] uppercase px-1 py-0.5 rounded bg-slate-100 text-slate-500">{log.userId}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wide inline-block ${
                        isTransverse 
                          ? "bg-amber-100 text-amber-800 border border-amber-200" 
                          : log.action.includes("CREATE")
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-slate-100 text-slate-700"
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 font-sans font-bold">{log.targetObject}</td>
                    <td className="px-4 py-2.5 font-bold uppercase text-slate-500">{log.tenantId || "Master Platform"}</td>
                    <td className="px-4 py-2.5 text-slate-400">{log.ipAddress}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
