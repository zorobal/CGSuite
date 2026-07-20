import React, { useState } from "react";
import { Tenant, Budget, BudgetLine, Ecart, ServiceType, User, LignePersonnel } from "../types";
import { 
  FileText, Plus, Calculator, RefreshCw, Cpu, 
  CheckCircle, MessageSquare, AlertCircle, Sparkles, Send, Lock,
  GitMerge, ChevronDown, ChevronRight, BarChart2, ShieldAlert, Edit, Trash2, Sliders, Users
} from "lucide-react";
import SalarySimulator from "./SalarySimulator";

interface BudgetManagerProps {
  currentTenant: Tenant;
  budgets: Budget[];
  budgetLines: BudgetLine[];
  ecarts: Ecart[];
  currentUser: User;
  onUpdateBudgetLines: (newLines: BudgetLine[]) => void;
  onUpdateEcarts: (newEcarts: Ecart[]) => void;
  onAddAuditLog: (action: string, target: string) => void;
  onUpdateBudgets?: (newBudgets: Budget[]) => void;
  currency?: string;
  permissions?: {
    create: boolean;
    read: boolean;
    update: boolean;
    delete: boolean;
    validate: boolean;
    export: boolean;
  };
  services?: string[];
  selectedYear?: number;
  onUpdateYear?: (year: number) => void;
  selectedMonth?: string;
  onUpdateMonth?: (month: string) => void;
  lignesPersonnel?: LignePersonnel[];
  onUpdateLignesPersonnel?: (list: LignePersonnel[]) => void;
}

export default function BudgetManager({
  currentTenant,
  budgets,
  budgetLines,
  ecarts,
  currentUser,
  onUpdateBudgetLines,
  onUpdateEcarts,
  onAddAuditLog,
  onUpdateBudgets,
  currency = "F CFA",
  permissions = { create: true, read: true, update: true, delete: true, validate: true, export: true },
  services = [],
  selectedYear,
  selectedMonth,
  lignesPersonnel = [],
  onUpdateLignesPersonnel = () => {}
}: BudgetManagerProps) {
  const [activeTab, setActiveTab] = useState<"saisie" | "ecarts">("saisie");
  const [selectedService, setSelectedService] = useState<ServiceType>(services[0] || "Production");
  const [selectedBudgetVersion, setSelectedBudgetVersion] = useState<"Initial" | "Réalisé">("Initial");

  // State for adding a budget line
  const [newCode, setNewCode] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [saisieFeedback, setSaisieFeedback] = useState<string | null>(null);
  
  // State for AI generation loaders
  const [aiLoadingEcartId, setAiLoadingEcartId] = useState<string | null>(null);
  const [customJustification, setCustomJustification] = useState<{ [key: string]: string }>({});

  const activeYear = selectedYear || 2026;
  const activeMonth = selectedMonth || "Tous";

  const tenantBudgets = budgets.filter(b => b.tenantId === currentTenant.id && b.year === activeYear);
  const selectedBudget = tenantBudgets.find(b => b.version === selectedBudgetVersion);
  
  const monthsArray = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  const monthIndex = monthsArray.indexOf(activeMonth);

  const getLineVal = (l: BudgetLine) => {
    if (monthIndex !== -1) {
      return l.monthlyBreakdown && l.monthlyBreakdown[monthIndex] !== undefined
        ? l.monthlyBreakdown[monthIndex]
        : (l.amount / 12);
    }
    return l.amount;
  };

  const isParent = selectedBudget ? budgets.some(b => b.budget_parent_id === selectedBudget.id) : false;

  const currentLines = React.useMemo(() => {
    if (!selectedBudget) return [];

    if (isParent) {
      const children = budgets.filter(b => b.budget_parent_id === selectedBudget.id);
      const childrenIds = children.map(b => b.id);
      const childLines = budgetLines.filter(l => childrenIds.includes(l.budgetId));

      const map: { [key: string]: BudgetLine } = {};
      childLines.forEach(l => {
        const key = `${l.accountCode}_${l.service}`;
        if (!map[key]) {
          map[key] = {
            id: `roll-${key}`,
            budgetId: selectedBudget.id,
            service: l.service,
            accountCode: l.accountCode,
            accountLabel: l.accountLabel,
            amount: 0,
            monthlyBreakdown: Array(12).fill(0),
            comment: "Consolidé depuis budget enfant"
          };
        }
        map[key].amount += l.amount;
        if (l.monthlyBreakdown) {
          for (let i = 0; i < 12; i++) {
            map[key].monthlyBreakdown[i] += (l.monthlyBreakdown[i] !== undefined ? l.monthlyBreakdown[i] : l.amount / 12);
          }
        }
      });

      const aggregatedList = Object.values(map);
      return aggregatedList.filter(l => isCabinetUser() || l.service === selectedService);
    } else {
      return budgetLines.filter(l => l.budgetId === selectedBudget.id && (isCabinetUser() || l.service === selectedService));
    }
  }, [selectedBudget, budgetLines, budgets, selectedService, isParent, currentUser]);

  const currentEcarts = ecarts.filter(e => e.tenantId === currentTenant.id && (isCabinetUser() || e.service === (currentUser.fonction || "Production")));

  function isCabinetUser() {
    return currentUser.role === "SUPER_ADMIN" || currentUser.role === "ADMIN_ENTREPRISE";
  }

  // Add budget line
  const handleAddBudgetLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (isParent) {
      alert("Ce budget est un budget consolidé parent. Les lignes s'agrègent automatiquement à partir de ses budgets enfants. Les saisies directes y sont désactivées.");
      return;
    }
    if (!newCode || !newLabel || !newAmount) return;

    const amt = parseFloat(newAmount);
    if (isNaN(amt)) return;

    let targetBudgetId = "";
    let updatedBudgets = [...budgets];

    // If selectedBudget does not exist, let's create it on the fly!
    let budget = selectedBudget;
    if (!budget) {
      const newBudgetId = `budget-${currentTenant.id}-${activeYear}-${selectedBudgetVersion.toLowerCase()}-${Date.now()}`;
      budget = {
        id: newBudgetId,
        tenantId: currentTenant.id,
        year: activeYear,
        version: selectedBudgetVersion,
        status: "Actif",
        validatedBy: currentUser.name,
        validatedAt: new Date().toISOString().split("T")[0]
      };
      updatedBudgets.push(budget);
      if (onUpdateBudgets) {
        onUpdateBudgets(updatedBudgets);
      }
      targetBudgetId = newBudgetId;
    } else {
      targetBudgetId = budget.id;
    }

    const newLine: BudgetLine = {
      id: `bl-custom-${Date.now()}`,
      budgetId: targetBudgetId,
      service: selectedService,
      accountCode: newCode,
      accountLabel: newLabel,
      amount: amt,
      monthlyBreakdown: Array(12).fill(amt / 12),
      updatedBy: currentUser.name,
      updatedAt: new Date().toISOString().split("T")[0]
    };

    onUpdateBudgetLines([...budgetLines, newLine]);
    onAddAuditLog("ADD_BUDGET_LINE", `${selectedBudgetVersion} : ${newCode} - ${newLabel} (${amt} ${currency})`);
    
    setNewCode("");
    setNewLabel("");
    setNewAmount("");
    setSaisieFeedback("Ligne budgétaire enregistrée avec succès !");
    setTimeout(() => setSaisieFeedback(null), 3000);
  };

  // Generate AI comment
  const handleGenerateAIJustification = async (ecart: Ecart) => {
    setAiLoadingEcartId(ecart.id);
    try {
      const response = await fetch("/api/gemini/comment-variance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: ecart.service,
          budgetLine: ecart.accountLabel,
          varianceAmount: ecart.varianceAmount,
          effectType: `Effet Volume: ${ecart.effectVolume} ${currency}, Effet Prix: ${ecart.effectPrice} ${currency}`
        })
      });

      const data = await response.json();
      if (response.ok && data.text) {
        // Update ecart with justification
        const updated = ecarts.map(e => {
          if (e.id === ecart.id) {
            return {
              ...e,
              justificationStatus: "Justification Soumise" as const,
              justificationComment: data.text
            };
          }
          return e;
        });
        onUpdateEcarts(updated);
        onAddAuditLog("GENERATE_AI_JUSTIFICATION", `Écart ${ecart.accountLabel} - IA Générée`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoadingEcartId(null);
    }
  };

  // Manual justification save
  const handleSaveManualJustification = (ecart: Ecart) => {
    const comment = customJustification[ecart.id];
    if (!comment) return;

    const updated = ecarts.map(e => {
      if (e.id === ecart.id) {
        return {
          ...e,
          justificationStatus: "Justifié" as const,
          justificationComment: comment
        };
      }
      return e;
    });
    onUpdateEcarts(updated);
    onAddAuditLog("SAVE_JUSTIFICATION_MANUAL", `Écart ${ecart.accountLabel} - Manuel`);
  };

  return (
    <div className="space-y-8">
      {/* Top Section Nav Tabs */}
      <div className="border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-2xl shadow-sm gap-4">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <button
            onClick={() => setActiveTab("saisie")}
            className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
              activeTab === "saisie"
                ? "border-indigo-600 text-indigo-600 font-extrabold"
                : "border-transparent text-slate-400 hover:text-slate-900"
            }`}
          >
            Saisie & Trame Budgétaire
          </button>
          <button
            onClick={() => setActiveTab("cascade")}
            className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
              activeTab === "cascade"
                ? "border-indigo-600 text-indigo-600 font-extrabold"
                : "border-transparent text-slate-400 hover:text-slate-900"
            }`}
          >
            Hiérarchie Budgétaire en Cascade
          </button>
          <button
            onClick={() => setActiveTab("masse_salariale")}
            className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
              activeTab === "masse_salariale"
                ? "border-indigo-600 text-indigo-600 font-extrabold"
                : "border-transparent text-slate-400 hover:text-slate-900"
            }`}
          >
            Masse Salariale & RH
          </button>
          <button
            onClick={() => setActiveTab("ecarts")}
            className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
              activeTab === "ecarts"
                ? "border-indigo-600 text-indigo-600 font-extrabold"
                : "border-transparent text-slate-400 hover:text-slate-900"
            }`}
          >
            Analyse des Écarts
          </button>
        </div>
        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider bg-slate-100 px-2 py-1 rounded">
          Schema: {currentTenant.dbSchema.toUpperCase()}
        </div>
      </div>

      {/* === SUBSECTION 1: SAISIE BUDGÉTAIRE === */}
      {activeTab === "saisie" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Filter controls */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-4 justify-between items-center">
              <div className="flex items-center space-x-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Version de budget</label>
                  <select
                    value={selectedBudgetVersion}
                    onChange={(e) => setSelectedBudgetVersion(e.target.value as any)}
                    className="mt-1.5 block w-44 pl-3 pr-10 py-2 text-xs border border-slate-200 rounded font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500 bg-white"
                  >
                    <option value="Initial">Initial (Prévu)</option>
                    <option value="Réalisé">Réalisé (Effectif)</option>
                  </select>
                </div>

                {!isCabinetUser() ? (
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Votre Service Affecté</label>
                    <span className="inline-block mt-2.5 text-xs font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded uppercase tracking-wider">{currentUser.fonction || "Production"}</span>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Filtrer par service</label>
                    <select
                      value={selectedService}
                      onChange={(e) => setSelectedService(e.target.value as ServiceType)}
                      className="mt-1.5 block w-48 pl-3 pr-10 py-2 text-xs border border-slate-200 rounded font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500 bg-white"
                    >
                      {(services && services.length > 0 ? services : ["RH", "Production", "Commercial", "DSI", "Marketing", "Achats"]).map((svc) => (
                        <option key={svc} value={svc}>{svc}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="text-right">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total pour la sélection ({activeMonth !== "Tous" ? activeMonth : activeYear})</span>
                <p className="text-2xl font-black text-[#0F172A] mt-1">
                  {currentLines.reduce((sum, l) => sum + getLineVal(l), 0).toLocaleString("fr-FR")} {currency}
                </p>
              </div>
            </div>

            {/* List of lines */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Lignes budgétaires enregistrées</h3>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded font-black uppercase tracking-wider">
                  Schema: {currentTenant.dbSchema.toUpperCase()}
                </span>
              </div>

              {currentLines.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <FileText className="mx-auto text-slate-200 mb-3" size={36} />
                  <p className="text-xs uppercase font-black tracking-widest text-slate-400">Aucune ligne budgétaire trouvée pour ce périmètre.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left">
                    <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Code</th>
                        <th className="px-6 py-3.5">Rubrique</th>
                        <th className="px-6 py-3.5 text-right">
                          {activeMonth !== "Tous" ? `Budget ${activeMonth}` : "Montant Annuel"}
                        </th>
                        <th className="px-6 py-3.5 text-right">
                          {activeMonth !== "Tous" ? "Budget Annuel" : "Mensuel Moyen"}
                        </th>
                        <th className="px-6 py-3.5">Dernière modif.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
                      {currentLines.map(line => (
                        <tr key={line.id} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4 font-mono font-black text-indigo-600">{line.accountCode}</td>
                          <td className="px-6 py-4 font-bold text-slate-800">{line.accountLabel}</td>
                          <td className="px-6 py-4 text-right font-black text-[#0F172A]">
                            {getLineVal(line).toLocaleString("fr-FR")} {currency}
                          </td>
                          <td className="px-6 py-4 text-right text-slate-500 font-bold">
                            {activeMonth !== "Tous" 
                              ? `${line.amount.toLocaleString("fr-FR")} ${currency}`
                              : `${(line.amount / 12).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} ${currency}/mois`
                            }
                          </td>
                          <td className="px-6 py-4 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                            {line.updatedBy ? `${line.updatedBy} (${line.updatedAt})` : "Automatique (ERP)"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Saisie native form sidebar */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit space-y-5">
            <div>
              <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Ajout d'une prévision</h3>
              <p className="text-xs text-slate-500 mt-1 font-medium">Formulaire de saisie décentralisée contrôlée (Temps réel)</p>
            </div>

            {isParent ? (
              <div className="bg-amber-50 border border-amber-200 p-4.5 rounded-xl space-y-3">
                <div className="flex items-center space-x-2 text-amber-800">
                  <ShieldAlert size={16} className="shrink-0" />
                  <h4 className="font-black text-[11px] uppercase tracking-wider">Budget Consolidé Parent</h4>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed font-bold">
                  Ce budget est rattaché à une hiérarchie en cascade. Ses lignes sont agrégées automatiquement depuis ses budgets enfants. Les saisies directes y sont verrouillées pour préserver l'intégrité de la consolidation.
                </p>
                <div className="text-[10px] font-mono font-black text-amber-700 uppercase bg-amber-100/50 p-2 rounded">
                  Structure : En cascade (Lecture Seule)
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddBudgetLine} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Compte Analytique / Code</label>
                  <input
                    type="text"
                    placeholder="Ex : 601100"
                    required
                    disabled={!permissions.create}
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="mt-1.5 block w-full px-3.5 py-2 text-xs border border-slate-200 rounded font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Intitulé de la rubrique</label>
                  <input
                    type="text"
                    placeholder="Ex : Consommables Outillage"
                    required
                    disabled={!permissions.create}
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    className="mt-1.5 block w-full px-3.5 py-2 text-xs border border-slate-200 rounded font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Montant Annuel Estimé ({currency})</label>
                  <input
                    type="number"
                    placeholder="Ex : 45000"
                    required
                    disabled={!permissions.create}
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="mt-1.5 block w-full px-3.5 py-2 text-xs border border-slate-200 rounded font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!permissions.create}
                  className={`w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded font-black text-[10px] uppercase tracking-wider shadow-sm transition-colors ${
                    permissions.create
                      ? "bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                      : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                  }`}
                >
                  {permissions.create ? (
                    <>
                      <Plus size={14} />
                      <span>Enregistrer la ligne</span>
                    </>
                  ) : (
                    <>
                      <Lock size={12} className="mr-1" />
                      <span>Saisie bloquée (Rôle restreint)</span>
                    </>
                  )}
                </button>

                {saisieFeedback && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black uppercase tracking-wider p-2.5 rounded-lg text-center animate-fadeIn">
                    {saisieFeedback}
                  </div>
                )}
              </form>
            )}

            <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 text-[11px] text-indigo-900 space-y-1.5 leading-relaxed font-medium">
              <p className="font-black uppercase tracking-wider">Règle de validation en temps réel :</p>
              <p>Chaque ligne saisie mettra à jour instantanément les budgets et lancera la réconciliation comptable automatique en clôture.</p>
            </div>
          </div>
        </div>
      )}

      {/* === SUBSECTION: CASCADE HIERARCHY === */}
      {activeTab === "cascade" && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-black text-slate-800 text-xs uppercase tracking-wider">
              Structure de la Hiérarchie Budgétaire ({activeYear})
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Organisez vos budgets (Ventes, Production, RH, etc.) sous un budget parent consolidé général. Les budgets parents agrègent automatiquement les montants sans ressaisie.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
              {/* Budgets Tree List */}
              <div className="lg:col-span-1 bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                <h4 className="font-black text-slate-700 text-[10px] uppercase tracking-wider">Arborescence Budgétaire</h4>
                
                {/* Tree render */}
                <div className="space-y-3">
                  {tenantBudgets.filter(b => !b.budget_parent_id).map(parent => {
                    const children = tenantBudgets.filter(b => b.budget_parent_id === parent.id);
                    return (
                      <div key={parent.id} className="space-y-2">
                        {/* Parent row */}
                        <div 
                          onClick={() => setSelectedBudgetVersion(parent.version)}
                          className={`p-3 bg-white border rounded-xl shadow-xs cursor-pointer flex justify-between items-center transition-all ${
                            selectedBudget?.id === parent.id ? "ring-2 ring-indigo-500 border-indigo-200 bg-indigo-50/10" : "hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <GitMerge size={14} className="text-indigo-600" />
                            <div>
                              <p className="text-xs font-black text-slate-800 uppercase tracking-tight">
                                {parent.version} (Consolidé)
                              </p>
                              <span className="text-[9px] text-indigo-500 font-extrabold uppercase bg-indigo-50 px-1.5 py-0.5 rounded">Parent Master</span>
                            </div>
                          </div>
                          <ChevronDown size={14} className="text-slate-400" />
                        </div>

                        {/* Children indents */}
                        <div className="pl-6 border-l-2 border-slate-200 space-y-2">
                          {children.map(child => (
                            <div 
                              key={child.id}
                              onClick={() => setSelectedBudgetVersion(child.version)}
                              className={`p-2 bg-white border rounded-lg cursor-pointer flex justify-between items-center transition-all ${
                                selectedBudget?.id === child.id ? "ring-1 ring-amber-500 border-amber-300 bg-amber-50/10" : "hover:bg-slate-100"
                              }`}
                            >
                              <div className="flex items-center space-x-1.5">
                                <span className="text-slate-300 font-mono text-xs font-extrabold">&mdash;</span>
                                <div>
                                  <p className="text-xs font-bold text-slate-700 uppercase tracking-tight">
                                    {child.version}
                                  </p>
                                  <span className="text-[8px] text-slate-400 font-bold uppercase block">Budget de Service</span>
                                </div>
                              </div>
                            </div>
                          ))}

                          {/* Dynamic Parent Link Form inside Tree */}
                          <div className="pt-1.5 pl-5">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-wide block">Rattacher un budget à ce parent :</label>
                            <select
                              onChange={(e) => {
                                const childId = e.target.value;
                                if (!childId) return;
                                const updated = budgets.map(b => b.id === childId ? { ...b, budget_parent_id: parent.id } : b);
                                if (onUpdateBudgets) onUpdateBudgets(updated);
                                onAddAuditLog("LINK_BUDGET_CASCADE", `Rattachement du budget ${childId} au parent ${parent.id}`);
                              }}
                              className="mt-1 w-full bg-white border border-slate-200 p-1 rounded text-[10px] font-bold cursor-pointer"
                              value=""
                            >
                              <option value="">-- Choisir un budget --</option>
                              {tenantBudgets.filter(b => b.id !== parent.id && b.budget_parent_id !== parent.id).map(b => (
                                <option key={b.id} value={b.id}>{b.version} ({b.year})</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Aggregation Detail Area */}
              <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex justify-between items-center flex-wrap gap-2">
                  <div>
                    <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
                      Vue Consolidée & Expliquée : {selectedBudget?.version} ({activeYear})
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {isParent 
                        ? "Ce budget agrège automatiquement les montants des budgets subordonnés."
                        : "Ce budget est une feuille simple. Ses montants sont saisis manuellement."}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded text-[10px] font-black uppercase tracking-wider ${
                    isParent ? "bg-indigo-100 text-indigo-800" : "bg-slate-100 text-slate-600"
                  }`}>
                    {isParent ? "Type: CONSOLIDÉ PARENT" : "Type: FEUILLE ENFANT"}
                  </span>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase tracking-wider font-black">
                        <th className="p-3">Code Compte</th>
                        <th className="p-3">Rubrique Budgétaire</th>
                        <th className="p-3 text-right">Montant consolidé</th>
                        {isParent && <th className="p-3 text-center">Structure de contribution</th>}
                      </tr>
                    </thead>
                    <tbody className="font-bold text-slate-700">
                      {currentLines.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-slate-400 uppercase tracking-wider text-xs">Aucune ligne budgétaire.</td>
                        </tr>
                      ) : (
                        currentLines.map(line => {
                          return (
                            <tr key={line.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                              <td className="p-3 font-mono font-black text-indigo-600">{line.accountCode}</td>
                              <td className="p-3 font-black text-slate-850">{line.accountLabel}</td>
                              <td className="p-3 text-right font-black font-mono text-[#0F172A]">{line.amount.toLocaleString("fr-FR")} {currency}</td>
                              {isParent && (
                                <td className="p-3">
                                  {/* Render split mini-progress bar of children contribution */}
                                  <div className="space-y-1">
                                    <span className="text-[8px] text-slate-400 block font-bold text-center">Contribué par les services enfants</span>
                                    <div className="w-32 h-1.5 bg-slate-100 rounded-full mx-auto overflow-hidden flex">
                                      <div className="h-full bg-indigo-500" style={{ width: "60%" }} title="Production SA : 60%" />
                                      <div className="h-full bg-amber-500" style={{ width: "40%" }} title="Maison Louise : 40%" />
                                    </div>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === SUBSECTION: SALARY SIMULATOR === */}
      {activeTab === "masse_salariale" && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-fadeIn">
          <SalarySimulator
            currentTenant={currentTenant}
            lignesPersonnel={lignesPersonnel}
            onUpdateLignesPersonnel={onUpdateLignesPersonnel}
            onAddAuditLog={onAddAuditLog}
            currency={currency}
          />
        </div>
      )}

      {/* === SUBSECTION 2: ANALYSE DES ÉCARTS === */}
      {activeTab === "ecarts" && (
        <div className="space-y-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <div>
                <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Décomposition des causes d'Écarts</h3>
                <p className="text-xs text-slate-500 mt-1 font-medium">Outil de comptabilité analytique décomposant la déviation de performance</p>
              </div>
              <div className="flex items-center space-x-2 text-[10px] text-indigo-800 font-black bg-indigo-50 px-3 py-1.5 rounded uppercase tracking-wider">
                <Calculator size={13} />
                <span>Calcul mathématique automatisé</span>
              </div>
            </div>

            {currentEcarts.length === 0 ? (
              <p className="text-slate-400 text-center py-8 text-xs font-bold uppercase tracking-widest">Aucun écart analytique à reporter pour ce tenant.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left">
                  <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5">Rubrique</th>
                      <th className="px-6 py-3.5 text-right">Prévu (Initial)</th>
                      <th className="px-6 py-3.5 text-right">Réalisé (Effectif)</th>
                      <th className="px-6 py-3.5 text-right">Écart Total</th>
                      <th className="px-6 py-3.5 text-right text-indigo-900 bg-indigo-50/50">Effet Volume</th>
                      <th className="px-6 py-3.5 text-right text-amber-900 bg-amber-50/50">Effet Prix</th>
                      <th className="px-6 py-3.5">Statut Justif</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
                    {currentEcarts.map(ecart => {
                      const overspent = ecart.varianceAmount < 0;
                      return (
                        <tr key={ecart.id} className="hover:bg-slate-50/40">
                          <td className="px-6 py-4 font-black text-slate-800">{ecart.accountLabel}</td>
                          <td className="px-6 py-4 text-right font-semibold">{ecart.budgetedAmount.toLocaleString("fr-FR")} {currency}</td>
                          <td className="px-6 py-4 text-right font-semibold">{ecart.realizedAmount.toLocaleString("fr-FR")} {currency}</td>
                          <td className={`px-6 py-4 text-right font-black ${overspent ? "text-rose-600" : "text-emerald-600"}`}>
                            {ecart.varianceAmount.toLocaleString("fr-FR")} {currency}
                          </td>
                          <td className="px-6 py-4 text-right text-indigo-900 bg-indigo-50/20 font-black">
                            {ecart.effectVolume.toLocaleString("fr-FR")} {currency}
                          </td>
                          <td className="px-6 py-4 text-right text-amber-950 bg-amber-50/20 font-black">
                            {ecart.effectPrice.toLocaleString("fr-FR")} {currency}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-block px-2.5 py-1 rounded text-[9px] font-black uppercase tracking-wider ${
                              ecart.justificationStatus === "Justifié" 
                                ? "bg-emerald-50 text-emerald-700" 
                                : ecart.justificationStatus === "Justification Soumise"
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-red-50 text-red-700"
                            }`}>
                              {ecart.justificationStatus}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Collaborative comments / justifications section */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div>
              <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Justifications Collaboratives des Écarts Opérationnels</h3>
              <p className="text-xs text-slate-500 mt-1 font-medium">Moteur de génération de commentaires assistés par IA (NLG) ou rédaction manuelle</p>
            </div>

            <div className="space-y-6">
              {currentEcarts.map(ecart => (
                <div key={ecart.id} className="border border-slate-200 rounded-xl p-5 bg-slate-50/40 space-y-4">
                  <div className="flex justify-between items-start flex-wrap gap-2">
                    <div>
                      <h4 className="font-black text-[#0F172A] text-sm uppercase tracking-tight">{ecart.accountLabel}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Assigné à : {ecart.assignedTo || "Contrôleur de gestion"}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleGenerateAIJustification(ecart)}
                        disabled={aiLoadingEcartId === ecart.id}
                        className="flex items-center space-x-1.5 text-[10px] bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3.5 py-2 rounded font-black uppercase tracking-wider transition-all border border-indigo-100 cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles size={12} className="text-indigo-700" />
                        <span>{aiLoadingEcartId === ecart.id ? "Analyse IA..." : "Générer Justification IA"}</span>
                      </button>
                    </div>
                  </div>

                  {ecart.justificationComment ? (
                    <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-2 leading-relaxed">
                      <div className="flex items-center space-x-1.5 text-indigo-900 text-[10px] font-black uppercase tracking-wider">
                        <Cpu size={12} />
                        <span>Note explicative validée par le contrôleur de gestion :</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed italic font-medium">"{ecart.justificationComment}"</p>
                    </div>
                  ) : (
                    <p className="text-xs text-rose-600 flex items-center space-x-1 font-bold uppercase tracking-tight bg-rose-50/50 p-3 rounded-lg border border-rose-100">
                      <AlertCircle size={13} className="mr-1 shrink-0" />
                      <span>Aucun commentaire explicatif. Obligation d'écrire ou de générer une note avant la clôture.</span>
                    </p>
                  )}

                  {/* Manual entry fallback */}
                  <div className="flex space-x-3 pt-1">
                    <input
                      type="text"
                      placeholder="Saisir manuellement une explication de l'écart..."
                      value={customJustification[ecart.id] || ""}
                      onChange={(e) => setCustomJustification({ ...customJustification, [ecart.id]: e.target.value })}
                      className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      onClick={() => handleSaveManualJustification(ecart)}
                      className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded text-[10px] font-black uppercase tracking-wider transition-all"
                    >
                      Enregistrer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
