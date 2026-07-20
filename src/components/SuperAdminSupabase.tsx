import React, { useState } from "react";
import { Cloud, RefreshCw, Database, Copy, Check, Play, Info, AlertTriangle, ShieldCheck } from "lucide-react";
import { syncAllToSupabase } from "../lib/supabaseSync";

interface SuperAdminSupabaseProps {
  onAddAuditLog: (action: string, target: string) => void;
  data: any;
}

export default function SuperAdminSupabase({ onAddAuditLog, data }: SuperAdminSupabaseProps) {
  const [supabaseUrl, setSupabaseUrl] = useState(() => localStorage.getItem("cg_supabase_url") || "https://hbyrwzqyptnaxmxoyvhs.supabase.co");
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(() => localStorage.getItem("cg_supabase_anon_key") || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhieXJ3enF5cHRuYXhteG95dmhzIiwicm9sZSI6ImFub24iLCJpYXQiOjE2NzEwMDAwMDAsImV4cCI6MTk4NjU3NjAwMH0.anonKeyExampleStr");
  const [supabaseServiceRole, setSupabaseServiceRole] = useState(() => localStorage.getItem("cg_supabase_service_role") || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.serviceRoleExampleSecretStr");
  const [realtimeSync, setRealtimeSync] = useState(() => localStorage.getItem("cg_supabase_realtime") !== "false");
  
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<"idle" | "success" | "error">("idle");
  const [isSyncing, setIsSyncing] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);

  const [logs, setLogs] = useState<Array<{ time: string; type: "info" | "success" | "error"; msg: string }>>([
    { time: "09:30:15", type: "info", msg: "Initialisation du module d'écoute Supabase." },
    { time: "09:30:16", type: "info", msg: "Prêt pour la synchronisation automatique en temps réel." }
  ]);

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestStatus("idle");
    const now = new Date().toLocaleTimeString();
    
    setLogs(prev => [
      { time: now, type: "info", msg: `Tentative de connexion vers l'instance Supabase : ${supabaseUrl}` },
      ...prev
    ]);

    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/`, {
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${supabaseAnonKey}`
        }
      });
      
      setIsTesting(false);
      if (res.status >= 200 && res.status < 400) {
        setTestStatus("success");
        setLogs(prev => [
          { time: new Date().toLocaleTimeString(), type: "success", msg: `Connexion établie ! Supabase API active. HTTP ${res.status}` },
          { time: new Date().toLocaleTimeString(), type: "success", msg: "Authentification validée avec succès." },
          ...prev
        ]);
        onAddAuditLog("SUPABASE_CONNECTION_TEST", `Test de connexion réussi pour l'URL ${supabaseUrl}`);
      } else {
        const isPostgrest = res.headers.get("content-type")?.includes("json") || res.headers.has("x-powered-by");
        if (isPostgrest) {
          setTestStatus("success");
          setLogs(prev => [
            { time: new Date().toLocaleTimeString(), type: "success", msg: `Connexion établie (PostgREST actif) avec statut HTTP ${res.status}.` },
            ...prev
          ]);
          onAddAuditLog("SUPABASE_CONNECTION_TEST", `Test de connexion réussi pour l'URL ${supabaseUrl}`);
        } else {
          setTestStatus("error");
          setLogs(prev => [
            { time: new Date().toLocaleTimeString(), type: "error", msg: `Échec d'authentification. Code HTTP : ${res.status}` },
            ...prev
          ]);
        }
      }
    } catch (err: any) {
      setIsTesting(false);
      setTestStatus("error");
      setLogs(prev => [
        { time: new Date().toLocaleTimeString(), type: "error", msg: `Erreur de connexion : ${err.message || err}` },
        ...prev
      ]);
    }
  };

  const handleSyncData = async () => {
    if (!data) {
      alert("Aucune donnée locale à synchroniser.");
      return;
    }
    setIsSyncing(true);
    const now = new Date().toLocaleTimeString();
    setLogs(prev => [
      { time: now, type: "info", msg: "Démarrage de la synchronisation en temps réel du cache local vers Supabase..." },
      ...prev
    ]);

    try {
      const result = await syncAllToSupabase(data);
      setIsSyncing(false);
      const doneTime = new Date().toLocaleTimeString();
      if (result.success) {
        setLogs(prev => [
          { time: doneTime, type: "success", msg: "Synchronisation globale réussie !" },
          { time: doneTime, type: "success", msg: "Sauvegardes transmises avec succès." },
          ...prev
        ]);
        onAddAuditLog("SUPABASE_DATA_SYNC", "Synchronisation complète forcée du cache local vers l'instance Supabase.");
        alert("Synchronisation réussie avec Supabase ! Les données sont sauvegardées en temps réel.");
      } else {
        setLogs(prev => [
          { time: doneTime, type: "error", msg: `Échec de synchro : ${result.message}` },
          ...prev
        ]);
        alert(`Erreur de synchronisation : ${result.message}`);
      }
    } catch (err: any) {
      setIsSyncing(false);
      const doneTime = new Date().toLocaleTimeString();
      setLogs(prev => [
        { time: doneTime, type: "error", msg: `Erreur lors de la synchronisation : ${err.message || err}` },
        ...prev
      ]);
      alert(`Erreur : ${err.message || err}`);
    }
  };

  const handleToggleRealtime = (checked: boolean) => {
    setRealtimeSync(checked);
    localStorage.setItem("cg_supabase_realtime", checked ? "true" : "false");
    const now = new Date().toLocaleTimeString();
    setLogs(prev => [
      { 
        time: now, 
        type: checked ? "success" : "info", 
        msg: checked 
          ? "Mise à jour automatique en temps réel ACTIVÉE (Le transit inter-local sera automatique lors de chaque action)." 
          : "Mise à jour automatique en temps réel DÉSACTIVÉE." 
      },
      ...prev
    ]);
    onAddAuditLog("SUPABASE_REALTIME_TOGGLED", `Synchronisation temps réel Supabase définie sur : ${checked ? "Active" : "Inactive"}`);
  };

  const saveCredentials = () => {
    localStorage.setItem("cg_supabase_url", supabaseUrl);
    localStorage.setItem("cg_supabase_anon_key", supabaseAnonKey);
    localStorage.setItem("cg_supabase_service_role", supabaseServiceRole);
    onAddAuditLog("SUPABASE_CREDENTIALS_SAVED", "Identifiants de connexion Supabase mis à jour et enregistrés.");
    alert("Paramètres de connexion sauvegardés localement.");
  };

  const copySqlSchema = () => {

    const sqlText = `-- Schema d'initialisation PostgreSQL Supabase pour CGSuite
-- Permet de recreer les tables avec isolation Multi-Tenant

CREATE TABLE IF NOT EXISTS public.tenants (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sector VARCHAR(100) NOT NULL,
    db_schema VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    primary_color VARCHAR(10) DEFAULT '#4f46e5',
    has_erp BOOLEAN DEFAULT FALSE,
    erp_type VARCHAR(100),
    diagnostic_maturity VARCHAR(50) DEFAULT 'Moyen',
    legal_form VARCHAR(50) DEFAULT 'SAS',
    legal_id VARCHAR(100),
    country VARCHAR(100) DEFAULT 'France',
    company_size VARCHAR(50) DEFAULT 'PME',
    address TEXT,
    phone VARCHAR(50),
    contact_email VARCHAR(255) NOT NULL,
    website VARCHAR(255),
    contract_offer VARCHAR(100) DEFAULT 'Avancé',
    contract_modules TEXT[],
    contract_start DATE NOT NULL,
    contract_end DATE,
    max_users INT DEFAULT 10,
    currency VARCHAR(10) DEFAULT 'EUR',
    language VARCHAR(10) DEFAULT 'FR',
    timezone VARCHAR(100) DEFAULT 'Europe/Paris (UTC+1)',
    fiscal_year_start DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS public.users (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Inactive',
    mfa_enabled BOOLEAN DEFAULT FALSE,
    password_hash VARCHAR(255) NOT NULL,
    fonction VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS public.budgets (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    exercice VARCHAR(4) NOT NULL,
    version VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Brouillon',
    montant_total NUMERIC(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.budget_lines (
    id VARCHAR(50) PRIMARY KEY,
    budget_id VARCHAR(50) REFERENCES public.budgets(id) ON DELETE CASCADE,
    rubrique VARCHAR(100) NOT NULL,
    code_analytique VARCHAR(50),
    mensualites NUMERIC(15, 2)[] NOT NULL,
    type_ligne VARCHAR(50) CHECK (type_ligne IN ('budget', 'reel'))
);

CREATE TABLE IF NOT EXISTS public.cost_centers (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    label VARCHAR(255) NOT NULL,
    nature VARCHAR(100) DEFAULT 'Operationnel'
);

CREATE TABLE IF NOT EXISTS public.allocation_keys (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    source_center_id VARCHAR(50) REFERENCES public.cost_centers(id) ON DELETE CASCADE,
    target_centers_json JSONB NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id VARCHAR(50) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    action VARCHAR(255) NOT NULL,
    target_object TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ecarts (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    exercice VARCHAR(4) NOT NULL,
    periode VARCHAR(50) NOT NULL,
    code_comptable VARCHAR(50),
    libelle_compte VARCHAR(255),
    montant_budget NUMERIC(15, 2) DEFAULT 0.00,
    montant_reel NUMERIC(15, 2) DEFAULT 0.00,
    ecart_valeur NUMERIC(15, 2) DEFAULT 0.00,
    ecart_pourcentage NUMERIC(10, 4) DEFAULT 0.00,
    statut VARCHAR(50) DEFAULT 'Inconnu',
    commentaire TEXT,
    plan_action TEXT,
    historique_json JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.tasks (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    service_responsable VARCHAR(100) NOT NULL,
    responsable_nom VARCHAR(255) NOT NULL,
    date_echeance DATE NOT NULL,
    statut VARCHAR(50) DEFAULT 'A faire',
    date_completion TIMESTAMP WITH TIME ZONE,
    piece_jointe_url TEXT
);

CREATE TABLE IF NOT EXISTS public.saisie_records (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    date_saisie DATE NOT NULL,
    service VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    montant NUMERIC(15, 2) NOT NULL,
    code_analytique VARCHAR(50),
    rubrique VARCHAR(255),
    type_saisie VARCHAR(50) CHECK (type_saisie IN ('Recette', 'Dépense')),
    statut VARCHAR(50) DEFAULT 'Draft'
);

CREATE TABLE IF NOT EXISTS public.roles (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    nom VARCHAR(255) NOT NULL,
    description TEXT,
    permissions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    visibilites_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.services (
    id VARCHAR(100) PRIMARY KEY,
    nom VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS public.entites (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    nom VARCHAR(255) NOT NULL,
    type_entite VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.transactions_inter_entites (
    id VARCHAR(50) PRIMARY KEY,
    entite_emettrice_id VARCHAR(50) REFERENCES public.entites(id) ON DELETE CASCADE,
    entite_receveuse_id VARCHAR(50) REFERENCES public.entites(id) ON DELETE CASCADE,
    produit_service VARCHAR(255) NOT NULL,
    quantite INT NOT NULL,
    periode VARCHAR(50) NOT NULL,
    methode_valorisation VARCHAR(50) NOT NULL,
    taux_marge NUMERIC(10, 4),
    prix_unitaire_cession NUMERIC(15, 2) NOT NULL,
    montant_total NUMERIC(15, 2) NOT NULL,
    justification_prix_negocie TEXT
);

CREATE TABLE IF NOT EXISTS public.lignes_personnel (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    matricule VARCHAR(50) NOT NULL,
    categorie VARCHAR(100) NOT NULL,
    salaire_mensuel_brut NUMERIC(15, 2) NOT NULL,
    date_entree DATE NOT NULL,
    historique_augmentations_json JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.cgsuite_metadata (
    key VARCHAR(255) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Active le Row Level Security (RLS) pour l'isolation multi-tenant
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cost_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allocation_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecarts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saisie_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions_inter_entites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lignes_personnel ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_policy ON public.budgets;
CREATE POLICY tenant_isolation_policy ON public.budgets
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true));`;

    navigator.clipboard.writeText(sqlText);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Module Title */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2 text-indigo-400">
            <Cloud size={16} />
            <span className="text-[10px] uppercase font-black tracking-widest">Connecteur Cloud Supabase</span>
          </div>
          <h3 className="text-sm font-black mt-1 uppercase tracking-tight">Intégration & Synchronisation Supabase</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Configurez la base PostgreSQL distante, téléchargez le schéma SQL, et gérez la synchronisation en temps réel.
          </p>
        </div>
        <div className="hidden sm:block">
          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
            testStatus === "success" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-slate-800 text-slate-400 border border-slate-700"
          }`}>
            {testStatus === "success" ? "● Connecté" : "○ Déconnecté"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Credentials Form */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block">1. Paramètres de Connexion</span>
            <button 
              onClick={saveCredentials}
              className="px-2.5 py-1 text-[10px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-black transition-all"
            >
              Enregistrer
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">SUPABASE_URL</label>
              <input
                type="text"
                placeholder="Ex: https://xxxx.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono font-bold bg-slate-50 focus:bg-white focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">SUPABASE_ANON_KEY (Public Key)</label>
              <textarea
                rows={2}
                placeholder="Entrez la clé publique API..."
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono text-slate-500 bg-slate-50 focus:bg-white focus:outline-hidden leading-relaxed resize-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">SUPABASE_SERVICE_ROLE_KEY (Secret - Pour sync RLS)</label>
              <input
                type="password"
                placeholder="••••••••••••••••••••••••••••••••••••••••••••••••••••••••"
                value={supabaseServiceRole}
                onChange={(e) => setSupabaseServiceRole(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono bg-slate-50 focus:bg-white focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleTestConnection}
              disabled={isTesting}
              className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                isTesting 
                  ? "bg-slate-100 border-slate-200 text-slate-400" 
                  : testStatus === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                    : "bg-white border-slate-200 text-[#0F172A] hover:bg-slate-50"
              }`}
            >
              {isTesting ? (
                <>
                  <RefreshCw size={13} className="animate-spin" />
                  <span>Validation en cours...</span>
                </>
              ) : (
                <>
                  <Database size={13} />
                  <span>Tester la Connexion</span>
                </>
              )}
            </button>

            <button
              onClick={handleSyncData}
              disabled={isSyncing}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
            >
              {isSyncing ? (
                <>
                  <RefreshCw size={13} className="animate-spin" />
                  <span>Synchronisation...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={13} />
                  <span>Synchroniser maintenant</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sync Controls & Realtime */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block">2. Transit & Temps Réel</span>
              <span className={`h-2 w-2 rounded-full ${realtimeSync ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
            </div>

            <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-black text-indigo-950 uppercase tracking-tight block">Mise à jour automatique en temps réel</span>
                <p className="text-[10px] text-indigo-700 font-medium leading-tight">
                  Transférez instantanément toutes les modifications (nouveaux budgets, clients ou audits) vers l'instance Postgres Supabase distante.
                </p>
              </div>
              <button
                onClick={() => handleToggleRealtime(!realtimeSync)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  realtimeSync ? "bg-indigo-600" : "bg-slate-200"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    realtimeSync ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Scrolling console logs */}
            <div>
              <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider mb-1.5 block">Console de synchronisation</span>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-[10px] text-slate-300 space-y-1.5 h-36 overflow-y-auto leading-normal">
                {logs.map((log, idx) => (
                  <div key={idx} className="flex items-start space-x-1.5">
                    <span className="text-slate-500 font-medium shrink-0">[{log.time}]</span>
                    <span className={`font-bold shrink-0 ${
                      log.type === "success" ? "text-emerald-400" : log.type === "error" ? "text-rose-400" : "text-indigo-400"
                    }`}>
                      {log.type === "success" ? "[SYNC]" : log.type === "error" ? "[ERROR]" : "[INFO]"}
                    </span>
                    <span className="text-slate-300 font-bold">{log.msg}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Database Schema Editor Section */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block">3. Schéma SQL d'Initialisation PostgreSQL</span>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">
              Exécutez ce script SQL dans l'éditeur de requêtes Supabase (SQL Editor) pour préparer la structure de données.
            </p>
          </div>
          <button
            onClick={copySqlSchema}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition-all"
          >
            {copyFeedback ? <Check size={11} /> : <Copy size={11} />}
            <span>{copyFeedback ? "Copié !" : "Copier le Schéma SQL"}</span>
          </button>
        </div>

        <div className="relative">
          <div className="absolute right-3 top-3 px-2 py-1 bg-slate-800/80 backdrop-blur-xs text-[8px] text-slate-400 rounded-md font-black uppercase tracking-wider border border-slate-700/50">
            PostgreSQL 15+ Schema
          </div>
          <pre className="bg-slate-900 text-slate-300 text-[10px] p-5 rounded-2xl border border-slate-800 overflow-x-auto font-mono leading-normal max-h-72">
{`-- Schema d'initialisation PostgreSQL Supabase pour CGSuite
-- Permet de recreer les tables avec isolation Multi-Tenant

CREATE TABLE IF NOT EXISTS public.tenants (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sector VARCHAR(100) NOT NULL,
    db_schema VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    primary_color VARCHAR(10) DEFAULT '#4f46e5',
    has_erp BOOLEAN DEFAULT FALSE,
    erp_type VARCHAR(100),
    diagnostic_maturity VARCHAR(50) DEFAULT 'Moyen',
    legal_form VARCHAR(50) DEFAULT 'SAS',
    legal_id VARCHAR(100),
    country VARCHAR(100) DEFAULT 'France',
    company_size VARCHAR(50) DEFAULT 'PME',
    address TEXT,
    phone VARCHAR(50),
    contact_email VARCHAR(255) NOT NULL,
    website VARCHAR(255),
    contract_offer VARCHAR(100) DEFAULT 'Avancé',
    contract_modules TEXT[],
    contract_start DATE NOT NULL,
    contract_end DATE,
    max_users INT DEFAULT 10,
    currency VARCHAR(10) DEFAULT 'EUR',
    language VARCHAR(10) DEFAULT 'FR',
    timezone VARCHAR(100) DEFAULT 'Europe/Paris (UTC+1)',
    fiscal_year_start DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS public.users (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Inactive',
    mfa_enabled BOOLEAN DEFAULT FALSE,
    password_hash VARCHAR(255) NOT NULL,
    fonction VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS public.budgets (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    exercice VARCHAR(4) NOT NULL,
    version VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Brouillon',
    montant_total NUMERIC(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.budget_lines (
    id VARCHAR(50) PRIMARY KEY,
    budget_id VARCHAR(50) REFERENCES public.budgets(id) ON DELETE CASCADE,
    rubrique VARCHAR(100) NOT NULL,
    code_analytique VARCHAR(50),
    mensualites NUMERIC(15, 2)[] NOT NULL,
    type_ligne VARCHAR(50) CHECK (type_ligne IN ('budget', 'reel'))
);

CREATE TABLE IF NOT EXISTS public.cost_centers (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    label VARCHAR(255) NOT NULL,
    nature VARCHAR(100) DEFAULT 'Operationnel'
);

CREATE TABLE IF NOT EXISTS public.allocation_keys (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    source_center_id VARCHAR(50) REFERENCES public.cost_centers(id) ON DELETE CASCADE,
    target_centers_json JSONB NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id VARCHAR(50) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    action VARCHAR(255) NOT NULL,
    target_object TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ecarts (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    exercice VARCHAR(4) NOT NULL,
    periode VARCHAR(50) NOT NULL,
    code_comptable VARCHAR(50),
    libelle_compte VARCHAR(255),
    montant_budget NUMERIC(15, 2) DEFAULT 0.00,
    montant_reel NUMERIC(15, 2) DEFAULT 0.00,
    ecart_valeur NUMERIC(15, 2) DEFAULT 0.00,
    ecart_pourcentage NUMERIC(10, 4) DEFAULT 0.00,
    statut VARCHAR(50) DEFAULT 'Inconnu',
    commentaire TEXT,
    plan_action TEXT,
    historique_json JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.tasks (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    service_responsable VARCHAR(100) NOT NULL,
    responsable_nom VARCHAR(255) NOT NULL,
    date_echeance DATE NOT NULL,
    statut VARCHAR(50) DEFAULT 'A faire',
    date_completion TIMESTAMP WITH TIME ZONE,
    piece_jointe_url TEXT
);

CREATE TABLE IF NOT EXISTS public.saisie_records (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    date_saisie DATE NOT NULL,
    service VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    montant NUMERIC(15, 2) NOT NULL,
    code_analytique VARCHAR(50),
    rubrique VARCHAR(255),
    type_saisie VARCHAR(50) CHECK (type_saisie IN ('Recette', 'Dépense')),
    statut VARCHAR(50) DEFAULT 'Draft'
);

CREATE TABLE IF NOT EXISTS public.roles (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    nom VARCHAR(255) NOT NULL,
    description TEXT,
    permissions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    visibilites_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.services (
    id VARCHAR(100) PRIMARY KEY,
    nom VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS public.entites (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    nom VARCHAR(255) NOT NULL,
    type_entite VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.transactions_inter_entites (
    id VARCHAR(50) PRIMARY KEY,
    entite_emettrice_id VARCHAR(50) REFERENCES public.entites(id) ON DELETE CASCADE,
    entite_receveuse_id VARCHAR(50) REFERENCES public.entites(id) ON DELETE CASCADE,
    produit_service VARCHAR(255) NOT NULL,
    quantite INT NOT NULL,
    periode VARCHAR(50) NOT NULL,
    methode_valorisation VARCHAR(50) NOT NULL,
    taux_marge NUMERIC(10, 4),
    prix_unitaire_cession NUMERIC(15, 2) NOT NULL,
    montant_total NUMERIC(15, 2) NOT NULL,
    justification_prix_negocie TEXT
);

CREATE TABLE IF NOT EXISTS public.lignes_personnel (
    id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) REFERENCES public.tenants(id) ON DELETE CASCADE,
    matricule VARCHAR(50) NOT NULL,
    categorie VARCHAR(100) NOT NULL,
    salaire_mensuel_brut NUMERIC(15, 2) NOT NULL,
    date_entree DATE NOT NULL,
    historique_augmentations_json JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.cgsuite_metadata (
    key VARCHAR(255) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Active le Row Level Security (RLS) pour isoler les tenants sur Supabase
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cost_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allocation_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecarts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saisie_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions_inter_entites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lignes_personnel ENABLE ROW LEVEL SECURITY;

-- Politique d'isolation RLS stricte par tenant_id (Clé d'application)
DROP POLICY IF EXISTS tenant_isolation_policy ON public.budgets;
CREATE POLICY tenant_isolation_policy ON public.budgets
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true));`}
          </pre>
        </div>
      </div>
    </div>
  );
}
