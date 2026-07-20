import React, { useState } from "react";
import { Tenant, User } from "../types";
import { 
  ShieldAlert, CheckCircle2, RefreshCw, ExternalLink, Lock, 
  Activity, UserCheck, AlertTriangle, Send, CheckCircle, Database, HelpCircle
} from "lucide-react";

interface RisksFlowIntegrationProps {
  currentTenant: Tenant;
  currentUser: User;
  onAddAuditLog: (action: string, target: string) => void;
}

interface ActionControl {
  id: string;
  title: string;
  responsible: string;
  status: "Conforme" | "En attente" | "Alerte";
  lastChecked: string;
}

interface RiskItem {
  id: string;
  label: string;
  impact: "Faible" | "Moyen" | "Critique";
  probability: "Faible" | "Moyen" | "Élevé";
  mitigationStatus: "Maîtrisé" | "Vigilance" | "Non géré";
}

export default function RisksFlowIntegration({
  currentTenant,
  currentUser,
  onAddAuditLog
}: RisksFlowIntegrationProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [ssoToken, setSsoToken] = useState<string | null>(null);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  
  // Simulated state for control actions
  const [controls, setControls] = useState<ActionControl[]>([
    { id: "ctrl-1", title: "Rapprochement mensuel facturation vs grand livre", responsible: "Contrôleur de Gestion", status: "Conforme", lastChecked: "2026-07-15" },
    { id: "ctrl-2", title: "Double signature obligatoire pour tout virement > 500 000 F CFA", responsible: "Directeur Financier", status: "Alerte", lastChecked: "2026-07-18" },
    { id: "ctrl-3", title: "Validation et lettrage automatique des comptes clients inter-entités", responsible: "Trésorier", status: "Conforme", lastChecked: "2026-07-20" },
    { id: "ctrl-4", title: "Rapprochement des écarts de transfer-pricing", responsible: "Cabinet d'Audit", status: "En attente", lastChecked: "2026-07-10" }
  ]);

  // Simulated state for active Risks Flow items
  const [risks, setRisks] = useState<RiskItem[]>([
    { id: "risk-1", label: "Surévaluation potentielle de la valorisation de stock de fin d'année", impact: "Critique", probability: "Moyen", mitigationStatus: "Vigilance" },
    { id: "risk-2", label: "Erreurs analytiques ou omissions dans la refacturation inter-entités", impact: "Moyen", probability: "Élevé", mitigationStatus: "Non géré" },
    { id: "risk-3", label: "Anomalies significatives d'écritures manuelles de clôture sans pièce jointe", impact: "Critique", probability: "Faible", mitigationStatus: "Maîtrisé" }
  ]);

  const [newActionLabel, setNewActionLabel] = useState("");
  const [newActionResponsible, setNewActionResponsible] = useState(currentUser.name);

  const handleSync = () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    setTimeout(() => {
      setIsSyncing(false);
      setSyncFeedback("Synchronisation en temps réel avec RisksFlow réussie !");
      onAddAuditLog("RISKSFLOW_SYNC", "Synchronisation des risques et contrôles internes");
    }, 1200);
  };

  const handleGenerateSSO = () => {
    // Generate simulated signed OIDC JWT token payload
    const payload = {
      iss: "cgsuite-idp",
      sub: currentUser.email,
      name: currentUser.name,
      role: currentUser.role,
      tenant: currentTenant.id,
      target_tenant_rf: currentTenant.risksflwo_tenant_id,
      exp: Math.floor(Date.now() / 1000) + 300, // 5 min expiry
      jti: Math.random().toString(36).substring(7)
    };
    const token = "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9." + btoa(JSON.stringify(payload)) + ".SignatureVerifyPass";
    setSsoToken(token);
    onAddAuditLog("RISKSFLOW_SSO_INIT", `Génération jeton SSO pour RisksFlow - ${currentUser.email}`);
  };

  const handleAddControl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionLabel) return;
    const newCtrl: ActionControl = {
      id: `ctrl-${Date.now()}`,
      title: newActionLabel,
      responsible: newActionResponsible,
      status: "En attente",
      lastChecked: new Date().toISOString().split("T")[0]
    };
    setControls([newCtrl, ...controls]);
    setNewActionLabel("");
    onAddAuditLog("RISKSFLOW_ADD_CONTROL", `Nouveau contrôle de gestion interne : ${newActionLabel}`);
  };

  const handleToggleStatus = (id: string) => {
    const nextStatus: { [key: string]: "Conforme" | "En attente" | "Alerte" } = {
      "Conforme": "En attente",
      "En attente": "Alerte",
      "Alerte": "Conforme"
    };
    setControls(controls.map(c => c.id === id ? { ...c, status: nextStatus[c.status], lastChecked: new Date().toISOString().split("T")[0] } : c));
    onAddAuditLog("RISKSFLOW_TOGGLE_CONTROL_STATUS", `Changement statut contrôle ${id}`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-md">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg">
              <Activity size={18} />
            </span>
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-white">
              Passerelle CGSuite &harr; RisksFlow
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Console de supervision de contrôle interne, audits et risques consolidés en temps réel.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-black text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-lg border border-slate-700 cursor-pointer disabled:opacity-50 transition-all"
          >
            <RefreshCw size={13} className={isSyncing ? "animate-spin text-indigo-400" : ""} />
            <span>{isSyncing ? "Synchronisation..." : "Forcer la synchro"}</span>
          </button>

          <button
            onClick={handleGenerateSSO}
            className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-lg cursor-pointer transition-all shadow-xs"
          >
            <ExternalLink size={13} />
            <span>Lancer SSO RisksFlow</span>
          </button>
        </div>
      </div>

      {syncFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold p-3 rounded-xl flex items-center space-x-2 animate-fadeIn">
          <CheckCircle size={14} className="shrink-0" />
          <span>{syncFeedback}</span>
        </div>
      )}

      {/* SSO Token details overlay */}
      {ssoToken && (
        <div className="bg-indigo-950/95 border border-indigo-700/60 p-5 rounded-2xl text-indigo-100 space-y-4 animate-fadeIn">
          <div className="flex justify-between items-center border-b border-indigo-800 pb-3">
            <div className="flex items-center space-x-2">
              <Lock size={15} className="text-indigo-400" />
              <h4 className="font-black text-xs uppercase tracking-wider text-white">Simulateur d'Authentification Unique OIDC/SAML2</h4>
            </div>
            <button 
              onClick={() => setSsoToken(null)}
              className="text-indigo-400 hover:text-white font-bold text-xs uppercase cursor-pointer"
            >
              Masquer
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-black text-indigo-300 block tracking-wider">Fonctionnement technique :</span>
              <p className="text-indigo-200 leading-relaxed font-medium">
                La passerelle exploite un protocole d'authentification fédérée sécurisée. CGSuite signe cryptographiquement l'identité de <strong>{currentUser.name}</strong> et redirige l'utilisateur vers RisksFlow de manière transparente.
              </p>
              <div className="bg-indigo-900/40 p-3 rounded-lg border border-indigo-800/40">
                <span className="text-[9px] font-mono font-black text-indigo-300 block">ENDPOINT CONVENTIONNÉ :</span>
                <code className="text-[10px] font-mono text-emerald-300 block mt-1 truncate">
                  https://risksflow.io/sso/callback?token={ssoToken.substring(0, 32)}...
                </code>
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-black text-indigo-300 block tracking-wider">Jeton de Sécurité Décrypté (JWT Header + Payload) :</span>
              <pre className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[10px] font-mono overflow-x-auto text-cyan-400 max-h-36">
{`{
  "alg": "RS256",
  "typ": "JWT"
}
{
  "iss": "cgsuite-idp",
  "sub": "${currentUser.email}",
  "name": "${currentUser.name}",
  "tenant_id": "${currentTenant.id}",
  "risksflow_tenant_id": "${currentTenant.risksflwo_tenant_id}"
}`}
              </pre>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Risks Matrix (RisksFlow Data) */}
        <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h3 className="font-black text-slate-800 text-xs uppercase tracking-wider">Risques Actifs (RisksFlow)</h3>
            <span className="bg-red-50 text-red-700 px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-wider">
              {risks.length} Identifiés
            </span>
          </div>

          <div className="space-y-3.5">
            {risks.map(r => (
              <div key={r.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2">
                <div className="flex justify-between items-start gap-1">
                  <p className="text-[11px] font-black text-slate-850 leading-tight">{r.label}</p>
                </div>
                
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${
                    r.impact === "Critique" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                  }`}>
                    Impact : {r.impact}
                  </span>
                  <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    Proba : {r.probability}
                  </span>
                  <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${
                    r.mitigationStatus === "Maîtrisé" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-600"
                  }`}>
                    {r.mitigationStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-[11px] text-indigo-900 leading-relaxed font-bold">
            <h4 className="font-black text-[10px] uppercase tracking-wider">Maturité de Contrôle : {currentTenant.diagnosticMaturity || "Moyen"}</h4>
            <p className="mt-1 font-medium">Les risques critiques impactent directement le calcul d'audit de clôture.</p>
          </div>
        </div>

        {/* Right column: Internal Control Checklist */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100 flex-wrap gap-2">
            <div>
              <h3 className="font-black text-slate-800 text-xs uppercase tracking-wider">Contrôles Internes Opérationnels</h3>
              <p className="text-[11px] text-slate-400 font-medium">Cliquez sur un statut pour alterner (Simuler action d'audit)</p>
            </div>
            <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-wider">
              Tenant RF: {currentTenant.risksflwo_tenant_id || "Non connecté"}
            </span>
          </div>

          {/* Action checklist */}
          <div className="space-y-2">
            {controls.map(c => (
              <div key={c.id} className="p-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-3 transition-colors">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-800">{c.title}</p>
                  <div className="flex items-center space-x-2 text-[10px] font-medium text-slate-400">
                    <span className="font-bold text-slate-500 uppercase">{c.responsible}</span>
                    <span>&bull;</span>
                    <span>Modifié le {c.lastChecked}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleToggleStatus(c.id)}
                  className={`text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-full border cursor-pointer select-none transition-colors ${
                    c.status === "Conforme" 
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/60" 
                      : c.status === "Alerte" 
                      ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100/60" 
                      : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100/60"
                  }`}
                >
                  {c.status}
                </button>
              </div>
            ))}
          </div>

          {/* Add a mitigation/control form */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
            <h4 className="font-black text-slate-700 text-[10px] uppercase tracking-wider">Créer un Nouveau Point de Contrôle Interne</h4>
            <form onSubmit={handleAddControl} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Ex: Vérification des pièces justificatives du Grand Livre"
                required
                value={newActionLabel}
                onChange={(e) => setNewActionLabel(e.target.value)}
                className="md:col-span-2 bg-white border border-slate-200 px-3 py-1.5 rounded text-xs font-bold focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white font-black text-[10px] uppercase tracking-wider rounded py-1.5 cursor-pointer transition-colors"
              >
                Ajouter Contrôle
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
