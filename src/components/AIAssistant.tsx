import React, { useState } from "react";
import { Tenant, Budget, BudgetLine, Ecart } from "../types";
import { 
  Cpu, MessageSquare, Send, Sparkles, TrendingUp, 
  HelpCircle, Sliders, RefreshCw, AlertTriangle, ArrowRight 
} from "lucide-react";

interface AIAssistantProps {
  currentTenant: Tenant;
  budgets: Budget[];
  budgetLines: BudgetLine[];
  ecarts: Ecart[];
  onAddAuditLog: (action: string, target: string) => void;
  currency?: string;
  permissions?: any;
  selectedYear?: number;
  selectedMonth?: string;
}

export default function AIAssistant({
  currentTenant,
  budgets,
  budgetLines,
  ecarts,
  onAddAuditLog,
  currency = "F CFA",
  permissions,
  selectedYear,
  selectedMonth
}: AIAssistantProps) {
  const [activeSubTab, setActiveSubTab] = useState<"chat" | "forecast" | "whatif">("chat");

  const activePeriodStr = selectedMonth === "Tous" 
    ? `l'Exercice ${selectedYear || 2026}` 
    : `${selectedMonth || "Tous"} ${selectedYear || 2026}`;

  // Chat States
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ sender: "user" | "ai"; text: string }[]>([
    {
      sender: "ai",
      text: `Bonjour ! Je suis l'expert de gestion IA de CGSuite. J'ai chargé les données analytiques de ${currentTenant.name} pour la période cible : ${activePeriodStr}. Posez-moi vos questions budgétaires ou demandez une analyse d'écart.`
    }
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // Time Series Forecast States
  const [forecastMetric, setForecastMetric] = useState("Ventes Produits Finis");
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastResult, setForecastResult] = useState<string | null>(null);

  // What-If Sliders State
  const [inflationRate, setInflationRate] = useState(4); // 4% inflation materials
  const [payrollIncr, setPayrollIncr] = useState(2); // 2% wage increase
  const [salesGrowth, setSalesGrowth] = useState(5); // 5% sales increase

  // Handle Conversational Chat
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { sender: "user", text: userMsg }]);
    setChatInput("");
    setChatLoading(true);

    // Prepare tenant financial summarization for Gemini context
    const contextSummary = {
      tenantName: currentTenant.name,
      sector: currentTenant.sector,
      ecartsSignificatifs: ecarts.filter(e => e.tenantId === currentTenant.id).map(e => ({
        compte: e.accountLabel,
        montantEcart: e.varianceAmount,
        effetPrix: e.effectPrice,
        effetVolume: e.effectVolume
      }))
    };

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg,
          context: contextSummary
        })
      });

      const data = await response.json();
      if (response.ok && data.text) {
        setChatMessages(prev => [...prev, { sender: "ai", text: data.text }]);
        onAddAuditLog("AI_CHAT_QUERY", `Question posée par l'utilisateur: "${userMsg.substring(0, 30)}..."`);
      } else {
        setChatMessages(prev => [...prev, { sender: "ai", text: "Désolé, j'ai rencontré une erreur technique." }]);
      }
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { sender: "ai", text: "Impossible de joindre le contrôleur de gestion IA." }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Run Time Series forecast
  const handleCalculateForecast = async () => {
    setForecastLoading(true);
    setForecastResult(null);

    // Prepare mock series based on the chosen metric
    const historyData = forecastMetric === "Ventes Produits Finis"
      ? [280000, 290000, 285000, 280000, 295000, 290000, 275000, 280000, 290000, 300000, 285000, 280000]
      : [80000, 82000, 85000, 88000, 92000, 91000, 89000, 90000, 88000, 85000, 86000, 86000];

    try {
      const response = await fetch("/api/gemini/forecast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metricName: forecastMetric,
          historyData
        })
      });

      const data = await response.json();
      if (response.ok && data.text) {
        setForecastResult(data.text);
        onAddAuditLog("AI_FORECAST_GENERATION", `Calcul prédictif pour: ${forecastMetric}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setForecastLoading(false);
    }
  };

  // What-If Math calculations based on active Acme-like metrics
  // Base model Acme: Sales=3.6M, Materials=1.0M, Wages=1.4M
  const baseSales = 3600000;
  const baseMaterials = 960000;
  const baseWages = 1440000;
  const baseOther = 180000;
  const baseEBITDA = baseSales - baseMaterials - baseWages - baseOther;

  // Simulated metrics
  const simSales = baseSales * (1 + salesGrowth / 100);
  const simMaterials = baseMaterials * (1 + inflationRate / 100);
  const simWages = baseWages * (1 + payrollIncr / 100);
  const simEBITDA = simSales - simMaterials - simWages - baseOther;

  const ebitdaDelta = simEBITDA - baseEBITDA;
  const marginShiftPercent = ((simEBITDA / simSales) - (baseEBITDA / baseSales)) * 100;

  return (
    <div className="space-y-8">
      {/* Sub tabs */}
      <div className="flex border-b border-slate-200 bg-white p-4 rounded-2xl shadow-sm justify-between items-center">
        <div className="flex space-x-6">
          <button
            onClick={() => setActiveSubTab("chat")}
            className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all ${
              activeSubTab === "chat"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-900"
            }`}
          >
            Assistant Conversationnel IA
          </button>
          <button
            onClick={() => setActiveSubTab("forecast")}
            className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all ${
              activeSubTab === "forecast"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-900"
            }`}
          >
            Prévisions Séries Temporelles
          </button>
          <button
            onClick={() => setActiveSubTab("whatif")}
            className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all ${
              activeSubTab === "whatif"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-900"
            }`}
          >
            Simulations Macroéconomiques "What-If"
          </button>
        </div>
        <Sparkles className="text-indigo-600 shrink-0" size={18} />
      </div>

      {/* ================= CHAT WORKSPACE ================= */}
      {activeSubTab === "chat" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[540px] overflow-hidden">
            {/* Messages box */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {chatMessages.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[80%] rounded-xl p-4 text-xs leading-relaxed shadow-xs ${
                    msg.sender === "user" 
                      ? "bg-indigo-600 text-white rounded-br-none" 
                      : "bg-slate-50 border border-slate-200 text-slate-800 rounded-bl-none"
                  }`}>
                    {msg.sender === "ai" && (
                      <div className="flex items-center space-x-1.5 text-indigo-600 font-black uppercase tracking-wider text-[10px] mb-2">
                        <Cpu size={12} />
                        <span>Contrôleur IA CGSuite</span>
                      </div>
                    )}
                    <p className="whitespace-pre-wrap font-medium">{msg.text}</p>
                  </div>
                </div>
              ))}
              
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500 flex items-center space-x-2 font-bold">
                    <RefreshCw className="animate-spin text-indigo-600" size={14} />
                    <span>L'IA analyse le plan budgétaire en temps réel...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input bar */}
            <form onSubmit={handleSendChatMessage} className="p-4 border-t border-slate-100 flex space-x-2 bg-slate-50/50">
              <input
                type="text"
                placeholder="Ex: Explique-moi les causes de l'écart sur les Matières Premières"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-4 py-3 bg-white text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-bold text-[#0F172A]"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 rounded-lg flex items-center justify-center transition-colors cursor-pointer shadow-xs"
              >
                <Send size={15} />
              </button>
            </form>
          </div>

          {/* Prompt suggestions sidebar */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit space-y-4">
            <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Suggestions de requêtes</h3>
            <div className="space-y-3 text-xs">
              <button 
                onClick={() => setChatInput("Fais un bilan synthétique de mes écarts budgétaires de Juin")}
                className="w-full p-4 bg-slate-50 hover:bg-slate-100 rounded-xl text-left text-slate-700 font-bold transition-all block border border-slate-200 cursor-pointer"
              >
                "Fais un bilan de mes écarts de Juin"
              </button>
              <button 
                onClick={() => setChatInput("Quels services nécessitent une attention budgétaire urgente ?")}
                className="w-full p-4 bg-slate-50 hover:bg-slate-100 rounded-xl text-left text-slate-700 font-bold transition-all block border border-slate-200 cursor-pointer"
              >
                "Quels services nécessitent une attention urgente ?"
              </button>
              <button 
                onClick={() => setChatInput("Que me conseilles-tu pour réduire le dépassement de budget ?")}
                className="w-full p-4 bg-slate-50 hover:bg-slate-100 rounded-xl text-left text-slate-700 font-bold transition-all block border border-slate-200 cursor-pointer"
              >
                "Que me conseilles-tu pour réduire le dépassement ?"
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= SERIES FORECASTS ================= */}
      {activeSubTab === "forecast" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex justify-between items-center flex-wrap gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-black text-[#0F172A] text-base uppercase tracking-tight">Modélisation Prédictive de Trésorerie & Ventes</h3>
                <p className="text-xs text-slate-500 mt-1 font-medium">Analyse des cycles saisonniers par algorithmes statistiques hébergés.</p>
              </div>

              <div className="flex items-center space-x-3">
                <select
                  value={forecastMetric}
                  onChange={(e) => setForecastMetric(e.target.value)}
                  className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden text-slate-700 font-bold bg-slate-50"
                >
                  <option value="Ventes Produits Finis">Chiffre d'Affaires</option>
                  <option value="Achats Matières Premières (Métal)">Achats de production</option>
                </select>

                <button
                  onClick={handleCalculateForecast}
                  disabled={forecastLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-[10px] rounded font-black uppercase tracking-wider transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                >
                  <Sparkles size={13} />
                  <span>Calculer Prévision IA</span>
                </button>
              </div>
            </div>

            {forecastLoading ? (
              <div className="p-12 text-center text-slate-500 space-y-3">
                <RefreshCw className="animate-spin mx-auto text-indigo-600" size={28} />
                <p className="text-xs font-black uppercase tracking-widest text-slate-400">Gemini calcule les probabilités d'atteintes budgétaires...</p>
              </div>
            ) : forecastResult ? (
              <div className="p-5 bg-indigo-50/40 rounded-xl border border-indigo-100 space-y-3">
                <h4 className="text-[10px] font-black text-indigo-900 flex items-center uppercase tracking-widest">
                  <Cpu size={14} className="mr-1.5" />
                  Prévisions calculées (Modèle de séries temporelles) :
                </h4>
                <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap italic font-medium">
                  {forecastResult}
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-center py-12 font-bold uppercase tracking-widest text-xs">Sélectionnez une métrique et cliquez sur 'Calculer Prévision IA' pour obtenir les projections glissantes.</p>
            )}
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit space-y-4">
            <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Explication Méthodologique</h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Le contrôleur de gestion utilise des séries glissantes de type Prophet ou ARIMA pour modéliser les prévisions. L'IA de CGSuite affine la projection en croisant l'historique financier avec des signaux de marché sectoriels externes.
            </p>
          </div>
        </div>
      )}

      {/* ================= WHAT-IF SIMULATOR ================= */}
      {activeSubTab === "whatif" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Modèle Macroéconomique "What-If"</h3>
            <p className="text-xs text-slate-500 font-medium">Testez les hypothèses de tension pour réajuster le Rolling Forecast annuel.</p>

            <div className="space-y-5 text-xs">
              {/* Slider 1 */}
              <div className="space-y-3">
                <div className="flex justify-between font-bold uppercase tracking-wide">
                  <span className="text-slate-500">Inflation des Matières Premières</span>
                  <span className="text-indigo-600 font-mono font-black">+{inflationRate}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={inflationRate}
                  onChange={(e) => setInflationRate(parseInt(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Slider 2 */}
              <div className="space-y-3">
                <div className="flex justify-between font-bold uppercase tracking-wide">
                  <span className="text-slate-500">Croissance de la Masse Salariale</span>
                  <span className="text-indigo-600 font-mono font-black">+{payrollIncr}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  value={payrollIncr}
                  onChange={(e) => setPayrollIncr(parseInt(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Slider 3 */}
              <div className="space-y-3">
                <div className="flex justify-between font-bold uppercase tracking-wide">
                  <span className="text-slate-500">Croissance des Volumes de Vente</span>
                  <span className="text-indigo-600 font-mono font-black">+{salesGrowth}%</span>
                </div>
                <input
                  type="range"
                  min="-10"
                  max="20"
                  value={salesGrowth}
                  onChange={(e) => setSalesGrowth(parseInt(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Results display */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="space-y-5">
              <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Impact Estimé sur l'EBITDA & la Marge</h3>
              <p className="text-xs text-slate-500 font-medium">Calcul analytique instantané basé sur les ratios d'élasticité opérationnelle de {currentTenant.name}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Nouvel EBITDA Estimé</span>
                  <p className="text-2xl font-black text-[#0F172A] mt-2 uppercase tracking-tight">{simEBITDA.toLocaleString("fr-FR")} {currency}</p>
                  <span className={`text-[10px] font-black uppercase tracking-wider mt-2 inline-block ${ebitdaDelta >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {ebitdaDelta >= 0 ? "+" : ""}{ebitdaDelta.toLocaleString("fr-FR")} {currency} vs initial
                  </span>
                </div>

                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Évolution de la Marge EBITDA</span>
                  <p className={`text-2xl font-black mt-2 uppercase tracking-tight ${marginShiftPercent >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {marginShiftPercent >= 0 ? "+" : ""}{marginShiftPercent.toFixed(2)} %
                  </p>
                  <span className="text-[10px] font-bold text-slate-400 mt-2 inline-block">Élasticté opérationnelle de la structure</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start space-x-3 mt-6 leading-relaxed">
              <AlertTriangle className="shrink-0 mt-0.5 text-amber-700" size={16} />
              <div>
                <p className="font-black uppercase tracking-wider text-[10px] text-amber-950">Recommandation d'Arbitrage budgétaire :</p>
                <p className="mt-1 font-medium text-amber-800">
                  {marginShiftPercent < 0 
                    ? "Les dérives d'inflation matières et charges salariales ne sont pas absorbées par la croissance de volume commerciale. Ajuster vos prix de vente de +1.5% est requis pour préserver votre rentabilité brute."
                    : "Votre structure absorbe sainement la dérive de coûts. Les marges sont résilientes, permettant de valider les recrutements planifiés."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
