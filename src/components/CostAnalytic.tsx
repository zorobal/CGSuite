import { useState, useEffect } from "react";
import React from "react";
import { Tenant, CostCenter, AllocationKey, ServiceType, Entite, TransactionInterEntites } from "../types";
import { 
  Layers, Sliders, Play, CheckCircle, RefreshCw, 
  HelpCircle, AlertTriangle, TrendingUp, DollarSign
} from "lucide-react";
import TransferPricingConsole from "./TransferPricingConsole";

interface CostAnalyticProps {
  currentTenant: Tenant;
  costCenters: CostCenter[];
  allocationKeys: AllocationKey[];
  onUpdateAllocationKeys: (newKeys: AllocationKey[]) => void;
  onAddAuditLog: (action: string, target: string) => void;
  currency?: string;
  permissions?: any;
  services?: string[];
  selectedYear?: number;
  onUpdateYear?: (year: number) => void;
  selectedMonth?: string;
  onUpdateMonth?: (month: string) => void;
  entites?: Entite[];
  transactionsInterEntites?: TransactionInterEntites[];
  onUpdateEntites?: (list: Entite[]) => void;
  onUpdateTransactions?: (list: TransactionInterEntites[]) => void;
}

export default function CostAnalytic({
  currentTenant,
  costCenters,
  allocationKeys,
  onUpdateAllocationKeys,
  onAddAuditLog,
  currency = "F CFA",
  permissions,
  services = [],
  selectedYear,
  selectedMonth,
  entites = [],
  transactionsInterEntites = [],
  onUpdateEntites = () => {},
  onUpdateTransactions = () => {}
}: CostAnalyticProps) {
  const activeKeys = allocationKeys.filter(k => k.tenantId === currentTenant.id);
  const activeCenters = costCenters.filter(c => c.tenantId === currentTenant.id);

  const activeYear = selectedYear || 2026;
  const activeMonth = selectedMonth || "Tous";

  // Mode: Production Ledger vs Explanatory Simulation
  const [analyticMode, setAnalyticMode] = useState<"production" | "simulation">("production");

  // Active simulated key
  const [selectedKeyId, setSelectedKeyId] = useState<string>(activeKeys[0]?.id || "");
  const selectedKey = activeKeys.find(k => k.id === selectedKeyId);

  // Sliders simulated percentages
  const [tempDistribution, setTempDistribution] = useState<{ [key in ServiceType]?: number }>(
    selectedKey?.distribution || {}
  );

  // Synchronize the selected key when switching tenants or when allocation keys list loads
  useEffect(() => {
    const tenantKeys = allocationKeys.filter(k => k.tenantId === currentTenant.id);
    if (tenantKeys.length > 0) {
      const exists = tenantKeys.some(k => k.id === selectedKeyId);
      if (!exists) {
        setSelectedKeyId(tenantKeys[0].id);
        setTempDistribution(tenantKeys[0].distribution);
      }
    } else {
      setSelectedKeyId("");
      setTempDistribution({});
    }
  }, [currentTenant.id, allocationKeys.length, selectedKeyId]);

  // Total allocated cost pool to simulate
  const [costPool, setCostPool] = useState<number>(150000); // 150k base cost to split

  // New Key creation form states
  const [showCreateKey, setShowCreateKey] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyBase, setNewKeyBase] = useState("");
  const [newKeyDistribution, setNewKeyDistribution] = useState<{ [key: string]: number }>({});
  const [createKeyError, setCreateKeyError] = useState("");

  const availableServices = services.length > 0 ? services : ["Production", "RH", "Commercial", "Finance"];

  const handleOpenCreateKey = () => {
    // Distribute equally initially
    const dist: { [key: string]: number } = {};
    const equalShare = Math.floor(100 / availableServices.length);
    availableServices.forEach((s, idx) => {
      dist[s] = idx === 0 ? equalShare + (100 - equalShare * availableServices.length) : equalShare;
    });
    setNewKeyDistribution(dist);
    setNewKeyName("");
    setNewKeyBase("");
    setCreateKeyError("");
    setShowCreateKey(true);
  };

  const handleCreateNewKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) {
      setCreateKeyError("Veuillez indiquer un intitulé pour la clé.");
      return;
    }
    if (!newKeyBase.trim()) {
      setCreateKeyError("Veuillez définir le driver / base de calcul.");
      return;
    }

    const total = (Object.values(newKeyDistribution) as number[]).reduce((sum, v) => sum + v, 0);
    if (total !== 100) {
      setCreateKeyError(`Le total des pondérations doit faire exactement 100% (actuel: ${total}%).`);
      return;
    }

    const newKey: AllocationKey = {
      id: `key-custom-${Date.now()}`,
      tenantId: currentTenant.id,
      name: newKeyName.trim(),
      baseCalculation: newKeyBase.trim(),
      distribution: newKeyDistribution,
      historyVersion: 1
    };

    onUpdateAllocationKeys([...allocationKeys, newKey]);
    onAddAuditLog("CREATE_ALLOCATION_KEY", `Nouvelle clé créée : ${newKeyName} (${newKeyBase})`);
    
    // Select this new key immediately
    setSelectedKeyId(newKey.id);
    setTempDistribution(newKey.distribution);
    
    // Reset form states
    setShowCreateKey(false);
    setNewKeyName("");
    setNewKeyBase("");
    setCreateKeyError("");
  };

  // Trigger when selecting another key to simulate
  const handleSelectKey = (id: string) => {
    setSelectedKeyId(id);
    const key = activeKeys.find(k => k.id === id);
    if (key) {
      setTempDistribution(key.distribution);
    }
  };

  // Slider change handler
  const handleSliderChange = (service: ServiceType, value: number) => {
    const updated = { ...tempDistribution, [service]: value };
    setTempDistribution(updated);
  };

  // Normalize/Scale weights to sum to 100%
  const handleNormalizeWeights = () => {
    const services = Object.keys(tempDistribution) as ServiceType[];
    const total = services.reduce((acc, s) => acc + (tempDistribution[s] || 0), 0);
    
    if (total === 0) return;
    
    const normalized: { [key in ServiceType]?: number } = {};
    services.forEach(s => {
      normalized[s] = Math.round(((tempDistribution[s] || 0) / total) * 100);
    });

    // Make sure it sums to exactly 100
    const sum = (Object.keys(normalized) as ServiceType[]).reduce((acc, s) => acc + (normalized[s] || 0), 0);
    if (sum !== 100 && services.length > 0) {
      const firstS = services[0];
      normalized[firstS] = (normalized[firstS] || 0) + (100 - sum);
    }

    setTempDistribution(normalized);
  };

  // Save the simulated distribution as the new active key version
  const handleValidateNewKey = () => {
    const services = Object.keys(tempDistribution) as ServiceType[];
    const total = services.reduce((acc, s) => acc + (tempDistribution[s] || 0), 0);

    if (total !== 100) {
      alert("Le total des clés de répartition doit être égal à 100% pour être validé. Cliquez sur 'Équilibrer' pour corriger.");
      return;
    }

    if (!selectedKey) return;

    const updatedKeys = allocationKeys.map(k => {
      if (k.id === selectedKey.id) {
        return {
          ...k,
          distribution: tempDistribution,
          historyVersion: k.historyVersion + 1
        };
      }
      return k;
    });

    onUpdateAllocationKeys(updatedKeys);
    onAddAuditLog("UPDATE_ALLOCATION_KEY_SIMULATED", `${selectedKey.name} - Passage à la version ${selectedKey.historyVersion + 1}`);
    alert(`La clé de répartition '${selectedKey.name}' a été mise à jour avec succès (Version ${selectedKey.historyVersion + 1}).`);
  };

  return (
    <div className="space-y-8">
      {/* Top Description */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black uppercase tracking-tight text-[#0F172A]">
            Comptabilité Analytique & Affectation des Coûts ({activeMonth !== "Tous" ? `${activeMonth} ${activeYear}` : activeYear})
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Paramétrez vos clés de répartition analytique et répartissez l'impact financier inter-services en production pour l'exercice {activeYear}.
          </p>
        </div>
        <div className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded">
          Modèle ABC (Activity Based Costing) supporté
        </div>
      </div>

      {/* Main Mode Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setAnalyticMode("production");
            if (selectedKey) setTempDistribution(selectedKey.distribution);
          }}
          className={`pb-3 px-6 text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            analyticMode === "production"
              ? "border-indigo-600 text-indigo-700 font-extrabold"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Répartition Analytique (ABC) - Actif
        </button>
        <button
          type="button"
          onClick={() => {
            setAnalyticMode("simulation");
            if (selectedKey) setTempDistribution(selectedKey.distribution);
          }}
          className={`pb-3 px-6 text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            analyticMode === "simulation"
              ? "border-indigo-600 text-indigo-700 font-extrabold"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Simulation Explicative (ABC)
        </button>
        {currentTenant?.structure_multi_entites && (
          <button
            type="button"
            onClick={() => setAnalyticMode("prix_cession")}
            className={`pb-3 px-6 text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              analyticMode === "prix_cession"
                ? "border-amber-600 text-amber-700 font-extrabold"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Prix de Cession Internes (P.C.I)
          </button>
        )}
      </div>

      {analyticMode === "prix_cession" ? (
        <TransferPricingConsole
          currentTenant={currentTenant}
          entites={entites}
          transactions={transactionsInterEntites}
          onUpdateEntites={onUpdateEntites}
          onUpdateTransactions={onUpdateTransactions}
          currency={currency}
          onAddAuditLog={onAddAuditLog}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cost Centers & Keys Management */}
        <div className="space-y-6 lg:col-span-1">
          {/* List of Cost Centers */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Centres de Coûts & Profits</h3>
            <div className="space-y-3">
              {activeCenters.map(center => (
                <div key={center.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <p className="font-black text-slate-800 uppercase tracking-tight text-xs">{center.name}</p>
                    <p className="text-[10px] text-slate-400 font-bold font-mono mt-1">Code: {center.code}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                    center.type === "Profit" ? "bg-emerald-50 text-emerald-700" : "bg-indigo-50 text-indigo-700"
                  }`}>
                    {center.type}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* List of Keys selection */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Clés de répartition actives</h3>
                <p className="text-[10px] text-slate-500 font-medium mt-1">Sélectionnez une clé ci-dessous pour charger et visualiser son affectation analytique active :</p>
              </div>
              {!showCreateKey && (
                <button
                  type="button"
                  onClick={handleOpenCreateKey}
                  className="text-[9px] bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-wider px-2 py-1 rounded cursor-pointer transition-colors shadow-2xs"
                >
                  ➕ Nouvelle Clé
                </button>
              )}
            </div>

            {showCreateKey ? (
              <form onSubmit={handleCreateNewKeySubmit} className="bg-slate-50 p-4 rounded-xl border border-indigo-100 space-y-3 text-xs animate-fadeIn">
                <div className="flex justify-between items-center border-b border-indigo-100 pb-1.5">
                  <span className="font-black text-indigo-950 text-[10px] uppercase tracking-wider">🆕 Créer une Clé de répartition</span>
                  <button
                    type="button"
                    onClick={() => setShowCreateKey(false)}
                    className="text-slate-400 hover:text-slate-600 text-[9px] uppercase font-black"
                  >
                    Fermer
                  </button>
                </div>

                {createKeyError && (
                  <p className="p-2 bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold rounded">
                    {createKeyError}
                  </p>
                )}

                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase mb-1">Intitulé de la Clé *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Répartition loyer par m2"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded font-bold bg-white text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase mb-1">Driver / Base de calcul *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Surface occupée en m²"
                    value={newKeyBase}
                    onChange={(e) => setNewKeyBase(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded font-bold bg-white text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-2 border-t border-indigo-100 pt-2.5">
                  <span className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Pondération par service (%) :</span>
                  {availableServices.map(service => (
                    <div key={service} className="flex items-center justify-between gap-2 bg-white/50 p-1.5 rounded border border-slate-100">
                      <span className="font-extrabold text-[10px] text-slate-700 uppercase tracking-tight">{service}</span>
                      <div className="flex items-center space-x-1.5">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={newKeyDistribution[service] || 0}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 0;
                            setNewKeyDistribution(prev => ({ ...prev, [service]: val }));
                          }}
                          className="w-12 text-center px-1 py-0.5 border border-slate-200 rounded text-xs font-black text-indigo-700"
                        />
                        <span className="text-[10px] text-slate-400 font-bold">%</span>
                      </div>
                    </div>
                  ))}
                  
                  {/* Total indicator */}
                  {(() => {
                    const total = (Object.values(newKeyDistribution) as number[]).reduce((sum, v) => sum + v, 0);
                    return (
                      <div className="flex justify-between items-center text-[10px] font-black pt-1">
                        <span className="text-slate-400 uppercase">Total :</span>
                        <span className={total === 100 ? "text-emerald-600 font-extrabold font-mono" : "text-rose-600 font-extrabold font-mono"}>
                          {total} % / 100 %
                        </span>
                      </div>
                    );
                  })()}
                </div>

                <div className="flex gap-2 pt-2 border-t border-indigo-100">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-wider py-1.5 rounded transition-colors cursor-pointer shadow-xs"
                  >
                    Enregistrer la Clé
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateKey(false)}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-black uppercase text-[10px] tracking-wider py-1.5 px-2.5 rounded transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                {activeKeys.map(key => (
                  <button
                    key={key.id}
                    onClick={() => handleSelectKey(key.id)}
                    className={`w-full p-4 rounded-xl border text-left text-xs transition-all flex justify-between items-center ${
                      selectedKeyId === key.id
                        ? "border-indigo-600 bg-indigo-50/30 shadow-sm font-black"
                        : "border-slate-100 hover:bg-slate-50 bg-white"
                    }`}
                  >
                    <div>
                      <p className="font-black text-[#0F172A] uppercase tracking-tight text-xs">{key.name}</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-wide">{key.baseCalculation}</p>
                    </div>
                    <span className="text-[10px] bg-slate-100 px-2 py-1 rounded font-black text-slate-700 uppercase">v{key.historyVersion}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Slider simulation */}
        <div className="lg:col-span-2 space-y-6">
          {selectedKey ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              
              {/* Header block */}
              <div className="flex justify-between items-start flex-wrap gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-black text-[#0F172A] text-base uppercase tracking-tight">Moteur d'Affectation & d'Impact Analytique</h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium">
                    Clé active : <span className="font-bold text-indigo-600">{selectedKey.name}</span> &bull; Driver: {selectedKey.baseCalculation}
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Pool de coût à répartir ({currency}) :</span>
                  <input
                    type="number"
                    value={costPool}
                    onChange={(e) => setCostPool(parseFloat(e.target.value) || 0)}
                    className="w-32 px-3 py-1.5 text-xs border border-slate-200 rounded font-black text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Mode indicator */}
              <div className="flex border-b border-slate-100 pb-2">
                <span className={`pb-1 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  analyticMode === "production"
                    ? "border-emerald-600 text-emerald-800"
                    : "border-indigo-600 text-indigo-800"
                }`}>
                  {analyticMode === "production" ? `REPARTITION PRODUCTION ACTIVE (v${selectedKey.historyVersion})` : "SIMULATION EXPLICATIVE & AJUSTEMENTS"}
                </span>
              </div>

              {/* Mode Rendering */}
              {analyticMode === "production" ? (
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start space-x-3 text-xs">
                    <CheckCircle className="text-emerald-700 shrink-0 mt-0.5" size={16} />
                    <div>
                      <h4 className="font-black text-emerald-900 uppercase tracking-wider">Valeurs Officielles Appliquées</h4>
                      <p className="text-[11px] text-emerald-800 mt-1 leading-relaxed">
                        Ces clés de répartition sont verrouillées dans le grand livre de production. Pour modéliser de nouveaux scénarios sans affecter la comptabilité réelle, basculez vers l'onglet <strong>Simulation Explicative</strong> ci-dessus.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(Object.keys(selectedKey.distribution) as ServiceType[]).map(service => {
                      const pct = selectedKey.distribution[service] || 0;
                      const allocatedCost = (costPool * pct) / 100;

                      return (
                        <div key={service} className="p-4 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-between text-xs">
                          <div>
                            <span className="font-extrabold text-slate-800 uppercase tracking-tight">{service}</span>
                            <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase">Indicateur : {selectedKey.baseCalculation}</p>
                          </div>
                          
                          <div className="flex items-center space-x-4">
                            <div className="text-right">
                              <p className="font-black text-slate-900">{pct}%</p>
                              <p className="text-[10px] text-slate-500 font-mono font-bold">{allocatedCost.toLocaleString("fr-FR")} {currency}</p>
                            </div>
                            <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded">
                              Appliqué
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* SIMULATION ACTIVE MODE WORKSPACE */
                <div className="space-y-6">
                  <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex items-start space-x-3 text-xs">
                    <Sliders className="text-indigo-700 shrink-0 mt-0.5" size={16} />
                    <div>
                      <h4 className="font-black text-indigo-900 uppercase tracking-wider">Modélisation Explanatoire</h4>
                      <p className="text-[11px] text-indigo-800 mt-1 leading-relaxed">
                        Ajustez les réglettes ci-dessous pour simuler d'autres hypothèses de répartition analytique. Une fois la clé équilibrée à 100%, vous pourrez valider et appliquer la nouvelle version en production.
                      </p>
                    </div>
                  </div>

                  {/* Sliders workspace */}
                  <div className="space-y-4">
                    {(Object.keys(tempDistribution) as ServiceType[]).map(service => {
                      const pct = tempDistribution[service] || 0;
                      const allocatedCost = (costPool * pct) / 100;
                      const originalPct = selectedKey.distribution[service] || 0;
                      const diffPct = pct - originalPct;

                      return (
                        <div key={service} className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-200">
                          <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                            <span className="text-slate-800">{service}</span>
                            <div className="space-x-3 text-right">
                              <span className="text-indigo-600 font-black font-mono">{pct}%</span>
                              <span className="text-slate-500 font-bold">({allocatedCost.toLocaleString("fr-FR")} {currency})</span>
                              {diffPct !== 0 && (
                                <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase ${
                                  diffPct > 0 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"
                                }`}>
                                  {diffPct > 0 ? `+${diffPct}` : diffPct}% vs initial
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center space-x-4">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={pct}
                              onChange={(e) => handleSliderChange(service, parseInt(e.target.value))}
                              className="flex-1 accent-indigo-600 h-1 bg-slate-200 rounded-lg cursor-pointer"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Verification total */}
                  {(() => {
                    const total = (Object.keys(tempDistribution) as ServiceType[]).reduce(
                      (sum, s) => sum + (tempDistribution[s] || 0),
                      0
                    );
                    return (
                      <div className="p-4 rounded-xl border flex justify-between items-center flex-wrap gap-4 bg-slate-50 border-slate-200">
                        <div className="flex items-center space-x-2 text-xs">
                          {total === 100 ? (
                            <span className="text-emerald-700 font-black flex items-center space-x-1.5 uppercase tracking-wider text-[10px]">
                              <CheckCircle size={15} />
                              <span>Clé équilibrée (Total 100%)</span>
                            </span>
                          ) : (
                            <span className="text-rose-700 font-black flex items-center space-x-1.5 uppercase tracking-wider text-[10px]">
                              <AlertTriangle size={15} />
                              <span>Total asymétrique ({total}%). Veuillez rééquilibrer.</span>
                            </span>
                          )}
                        </div>

                        <div className="flex space-x-3">
                          <button
                            type="button"
                            onClick={handleNormalizeWeights}
                            className="bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 font-black uppercase tracking-wider px-4 py-2 rounded text-[10px] transition-colors cursor-pointer"
                          >
                            Équilibrer à 100%
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const services = Object.keys(tempDistribution) as ServiceType[];
                              const sumTotal = services.reduce((acc, s) => acc + (tempDistribution[s] || 0), 0);

                              if (sumTotal !== 100) {
                                alert("Le total doit faire exactement 100% pour être validé. Cliquez sur 'Équilibrer' pour corriger.");
                                return;
                              }
                              
                              // Trigger update
                              handleValidateNewKey();
                              // Switch back to production ledger view
                              setAnalyticMode("production");
                            }}
                            className="bg-indigo-600 text-white hover:bg-indigo-700 font-black uppercase tracking-wider px-4 py-2 rounded text-[10px] transition-colors flex items-center space-x-1.5 cursor-pointer shadow-sm"
                          >
                            <RefreshCw size={13} />
                            <span>Valider la clé v{selectedKey.historyVersion + 1}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-12 font-bold uppercase tracking-widest text-xs">Sélectionnez une clé de répartition pour visualiser l'affectation analytique active.</p>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
