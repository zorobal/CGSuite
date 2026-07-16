import React, { useState } from "react";
import { FileText, ShieldCheck, Edit, Check, Calendar, Info, Users, ArrowRight, Layers, RefreshCw } from "lucide-react";
import { Tenant } from "../types";

interface SuperAdminContractsProps {
  tenants: Tenant[];
  onUpdateTenants: (updated: Tenant[]) => void;
  onAddAuditLog: (action: string, target: string, tenantId?: string) => void;
  setFeedback: (msg: string | null) => void;
}

export default function SuperAdminContracts({
  tenants,
  onUpdateTenants,
  onAddAuditLog,
  setFeedback
}: SuperAdminContractsProps) {
  const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
  const [editOffer, setEditOffer] = useState("Avancé");
  const [editMaxUsers, setEditMaxUsers] = useState(10);
  const [editModules, setEditModules] = useState<string[]>([]);

  const handleRenewContract = (tenant: Tenant) => {
    // Extend contractEnd by 1 year
    let baseDate = new Date();
    if (tenant.contractEnd) {
      const parsedEnd = new Date(tenant.contractEnd);
      // If end date is in the future, extend from that; otherwise from today
      if (parsedEnd > baseDate) {
        baseDate = parsedEnd;
      }
    }
    baseDate.setFullYear(baseDate.getFullYear() + 1);
    const newEndDate = baseDate.toISOString().substring(0, 10);

    const updated = tenants.map(t => {
      if (t.id === tenant.id) {
        return {
          ...t,
          contractEnd: newEndDate,
          status: "Active" as const // Automatically ensure tenant is active
        };
      }
      return t;
    });

    onUpdateTenants(updated);
    onAddAuditLog(
      "CONTRACT_RENEWED", 
      `Contrat renouvelé pour 1 an supplémentaire jusqu'au ${newEndDate} pour l'entreprise "${tenant.name}"`, 
      tenant.id
    );
    setFeedback(`Le contrat pour "${tenant.name}" a été renouvelé avec succès jusqu'au ${newEndDate} !`);
    setTimeout(() => setFeedback(null), 4000);
  };

  const startEditing = (tenant: Tenant) => {
    setEditingTenantId(tenant.id);
    setEditOffer(tenant.contractOffer || "Avancé");
    setEditMaxUsers(tenant.maxUsers || 10);
    setEditModules(tenant.contractModules || ["saisie", "ecarts"]);
  };

  const handleSave = (tenantId: string) => {
    const updated = tenants.map(t => {
      if (t.id === tenantId) {
        return {
          ...t,
          contractOffer: editOffer,
          maxUsers: editMaxUsers,
          contractModules: editModules
        };
      }
      return t;
    });

    onUpdateTenants(updated);
    setEditingTenantId(null);
    onAddAuditLog(
      "CONTRACT_LICENSE_UPDATED", 
      `Mise à jour du contrat. Offre : ${editOffer}, Max ${editMaxUsers} utilisateurs, Modules activés: ${editModules.join(", ")}`, 
      tenantId
    );
    setFeedback("Contrat client mis à jour avec succès !");
    setTimeout(() => setFeedback(null), 3000);
  };

  const toggleModule = (moduleKey: string) => {
    if (editModules.includes(moduleKey)) {
      setEditModules(editModules.filter(m => m !== moduleKey));
    } else {
      setEditModules([...editModules, moduleKey]);
    }
  };

  const availableModules = [
    { key: "saisie", label: "Saisie Native", desc: "Saisie de caisse & achats" },
    { key: "ecarts", label: "Analyse Écarts", desc: "Calculs volume/prix" },
    { key: "repartition", label: "Clés de Répartition", desc: "Coûts analytiques" },
    { key: "cloture", label: "Workflows Clôture", desc: "Tâches & validations" },
    { key: "ia", label: "IA & Prévisions", desc: "Commentaires Gemini" },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2 text-indigo-400">
            <FileText size={16} />
            <span className="text-[10px] uppercase font-black tracking-widest">Gestion des quotas d'abonnement</span>
          </div>
          <h3 className="text-sm font-black mt-1 uppercase tracking-tight">Licences, Offres & Modules Clients</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Gérez les quotas d'utilisateurs autorisés par tenant et attribuez des modules fonctionnels à la carte.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Main Directory & Inline Editor */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block border-b border-slate-100 pb-3">
            Registre Contractuel des Tenants Isolés
          </span>

          <div className="space-y-4">
            {tenants.map(tenant => {
              const isEditing = editingTenantId === tenant.id;

              return (
                <div 
                  key={tenant.id} 
                  className={`p-5 rounded-2xl border transition-all ${
                    isEditing 
                      ? "bg-slate-50 border-indigo-400/80 shadow-md ring-1 ring-indigo-400/20" 
                      : "bg-white border-slate-150 hover:border-slate-300 shadow-xs"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    {/* Tenant Info */}
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <span className="text-sm font-black text-slate-800 truncate">{tenant.name}</span>
                        <span className="text-[9px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-mono">
                          {tenant.id}
                        </span>
                        <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          tenant.status === "Active" 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}>
                          {tenant.status === "Active" ? "Actif" : "Suspendu"}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-4 text-[10.5px] text-slate-500 font-medium">
                        <span className="flex items-center space-x-1">
                          <Users size={12} className="text-slate-400" />
                          <span>Limite : <strong>{tenant.maxUsers || 10} admins</strong></span>
                        </span>
                        <span>•</span>
                        <span>Offre : <strong className="text-indigo-600">{tenant.contractOffer || "Avancé"}</strong></span>
                        <span>•</span>
                        <span>Mandat : <strong className="font-mono">{tenant.contractStart}</strong> {tenant.contractEnd && <>à <strong className="font-mono">{tenant.contractEnd}</strong></>}</span>
                      </div>
                    </div>

                     {/* Action buttons */}
                    <div className="shrink-0 flex items-center gap-2">
                      {isEditing ? (
                        <button
                          onClick={() => handleSave(tenant.id)}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-1.5 cursor-pointer shadow-md"
                        >
                          <Check size={13} />
                          <span>Enregistrer le Contrat</span>
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => handleRenewContract(tenant)}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center space-x-1 cursor-pointer"
                          >
                            <RefreshCw size={11} className="text-emerald-600" />
                            <span>Renouveler (+1 an)</span>
                          </button>
                          <button
                            onClick={() => startEditing(tenant)}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center space-x-1 cursor-pointer"
                          >
                            <Edit size={11} />
                            <span>Gérer le Contrat</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Edit Panel Content */}
                  {isEditing && (
                    <div className="mt-5 pt-5 border-t border-slate-200/60 grid grid-cols-1 md:grid-cols-12 gap-6 animate-fadeIn text-xs">
                      {/* Formule selector */}
                      <div className="md:col-span-4 space-y-3.5">
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                            Formule d'Abonnement
                          </label>
                          <select
                            value={editOffer}
                            onChange={(e) => {
                              const offer = e.target.value;
                              setEditOffer(offer);
                              if (offer === "Essentiel") {
                                setEditMaxUsers(3);
                                setEditModules(["saisie", "ecarts"]);
                              } else if (offer === "Avancé") {
                                setEditMaxUsers(10);
                                setEditModules(["saisie", "ecarts", "repartition", "cloture"]);
                              } else {
                                setEditMaxUsers(50);
                                setEditModules(["saisie", "ecarts", "repartition", "cloture", "ia"]);
                              }
                            }}
                            className="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          >
                            <option value="Essentiel">Formule Essentiel (Max 3 utilisateurs)</option>
                            <option value="Avancé">Formule Avancé (Max 10 utilisateurs)</option>
                            <option value="Sur-mesure">Formule Premium (Sur-mesure)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                            Nombre maximal d'utilisateurs
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={editMaxUsers}
                            onChange={(e) => setEditMaxUsers(parseInt(e.target.value) || 1)}
                            className="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl font-bold text-[#0F172A] focus:outline-hidden"
                          />
                        </div>
                      </div>

                      {/* Modules Checklist */}
                      <div className="md:col-span-8 space-y-2">
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                          Modules Fonctionnels Autorisés
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {availableModules.map(mod => {
                            const active = editModules.includes(mod.key);
                            return (
                              <div
                                key={mod.key}
                                onClick={() => toggleModule(mod.key)}
                                className={`p-2.5 rounded-xl border-2 cursor-pointer transition-all ${
                                  active 
                                    ? "bg-indigo-50/50 border-indigo-400 shadow-2xs" 
                                    : "bg-white border-slate-200 hover:border-slate-300"
                                }`}
                              >
                                <div className="flex items-center space-x-2">
                                  <input
                                    type="checkbox"
                                    checked={active}
                                    readOnly
                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                  />
                                  <span className="font-black text-[#0F172A] text-[11px]">{mod.label}</span>
                                </div>
                                <span className="text-[9px] text-slate-400 mt-0.5 block font-medium leading-tight">{mod.desc}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Static modules indicator when not editing */}
                  {!isEditing && (
                    <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                      <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Modules Actifs :</span>
                      {tenant.contractModules && tenant.contractModules.length > 0 ? (
                        tenant.contractModules.map(modKey => {
                          const mInfo = availableModules.find(m => m.key === modKey);
                          return (
                            <span 
                              key={modKey} 
                              className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[9px] font-black rounded border border-indigo-100"
                            >
                              {mInfo?.label || modKey}
                            </span>
                          );
                        })
                      ) : (
                        <span className="text-[9px] text-slate-400 font-bold italic">Aucun module activé</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
