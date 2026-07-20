import { useState } from "react";
import { 
  Tenant, Budget, BudgetLine, Ecart, User, RoleType 
} from "../types";
import { 
  TrendingUp, TrendingDown, Users, AlertTriangle, 
  Layers, CheckCircle, Database, ShieldAlert,
  ArrowRight, FileText, ChevronRight, BarChart3, PieChart,
  Mail, Tv, Calendar, X
} from "lucide-react";

interface DashboardProps {
  currentTenant: Tenant;
  tenants: Tenant[];
  currentUser: User;
  budgets: Budget[];
  budgetLines: BudgetLine[];
  ecarts: Ecart[];
  onSelectTenant: (tenant: Tenant) => void;
  onNavigateToTab: (tab: string) => void;
  currency?: string;
  permissions?: any;
  services?: string[];
  selectedYear?: number;
  onUpdateYear?: (year: number) => void;
  selectedMonth?: string;
  onUpdateMonth?: (month: string) => void;
}

export default function Dashboard({
  currentTenant,
  tenants,
  currentUser,
  budgets,
  budgetLines,
  ecarts,
  onSelectTenant,
  onNavigateToTab,
  currency = "F CFA",
  permissions,
  services = [],
  selectedYear,
  selectedMonth
}: DashboardProps) {
  const isCabinetUser = currentUser.role === "SUPER_ADMIN";
  const [dashboardView, setDashboardView] = useState<"cabinet" | "tenant">(isCabinetUser ? "cabinet" : "tenant");

  // Presentation and Diffusion states
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [showDiffusionModal, setShowDiffusionModal] = useState(false);
  const [diffusionEmailList, setDiffusionEmailList] = useState("dg.fournil@entreprise.com, daf.fournil@entreprise.com");
  const [diffusionFrequency, setDiffusionFrequency] = useState("Hebdomadaire (Lundi 8h)");
  const [diffusionFormat, setDiffusionFormat] = useState("PDF");
  const [selectedReports, setSelectedReports] = useState<string[]>(["Tableau de Bord de Performance", "Analyse des Écarts de Clôture"]);
  const [diffusionSchedules, setDiffusionSchedules] = useState<any[]>([
    { id: "1", reports: ["Tableau de Bord de Performance"], format: "PDF", frequency: "Hebdomadaire (Lundi 8h)", emails: "dir.general@fournil.com", status: "Actif" }
  ]);
  const [diffusionStatusMsg, setDiffusionStatusMsg] = useState("");
  const [diffusionLoading, setDiffusionLoading] = useState(false);

  // Calculate Tenant KPIs
  const activeYear = selectedYear || 2026;
  const activeMonth = selectedMonth || "Tous";

  const tenantBudgets = budgets.filter(b => b.tenantId === currentTenant.id && b.year === activeYear);
  const initBudget = tenantBudgets.find(b => b.version === "Initial");
  const realBudget = tenantBudgets.find(b => b.version === "Réalisé");

  const initLines = initBudget ? budgetLines.filter(l => l.budgetId === initBudget.id) : [];
  const realLines = realBudget ? budgetLines.filter(l => l.budgetId === realBudget.id) : [];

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

  const totalBudgeted = initLines.reduce((acc, l) => acc + getLineVal(l), 0);
  const totalRealized = realLines.reduce((acc, l) => acc + getLineVal(l), 0);
  const globalVariance = totalBudgeted - totalRealized;
  const globalVariancePct = totalBudgeted ? (Math.abs(globalVariance) / totalBudgeted) * 100 : 0;

  // Revenue specific accounts starting with 7
  const revenueBudgeted = initLines.filter(l => l.accountCode.startsWith("7")).reduce((acc, l) => acc + getLineVal(l), 0);
  const revenueRealized = realLines.filter(l => l.accountCode.startsWith("7")).reduce((acc, l) => acc + getLineVal(l), 0);
  const revenueVariance = revenueRealized - revenueBudgeted; // Positive is good for revenue

  // Expenses accounts starting with 6
  const expensesBudgeted = initLines.filter(l => l.accountCode.startsWith("6")).reduce((acc, l) => acc + getLineVal(l), 0);
  const expensesRealized = realLines.filter(l => l.accountCode.startsWith("6")).reduce((acc, l) => acc + getLineVal(l), 0);
  const expensesVariance = expensesBudgeted - expensesRealized; // Positive is under budget (good), negative is over spent

  // Current active tenant ecarts
  const activeEcarts = ecarts.filter(e => e.tenantId === currentTenant.id);
  const nonJustifiedCount = activeEcarts.filter(e => e.justificationStatus === "Non Justifié").length;

  return (
    <div className="space-y-8">
      {/* Upper Mode Selector for Cabinet Users */}
      {isCabinetUser && (
        <div className="flex bg-slate-200/60 p-1 rounded w-fit">
          <button
            onClick={() => setDashboardView("cabinet")}
            className={`px-4 py-2 text-xs font-black uppercase tracking-widest rounded transition-colors ${
              dashboardView === "cabinet"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Vue Portefeuille Cabinet
          </button>
          <button
            onClick={() => setDashboardView("tenant")}
            className={`px-4 py-2 text-xs font-black uppercase tracking-widest rounded transition-colors ${
              dashboardView === "tenant"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Vue Client : {currentTenant.name}
          </button>
        </div>
      )}

      {/* ================= CABINET PORTFOLIO VIEW ================= */}
      {dashboardView === "cabinet" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded">
                <Users size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Clients Actifs</p>
                <p className="text-3xl font-black text-[#0F172A] mt-1">{tenants.length}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded">
                <Database size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Clients avec ERP</p>
                <p className="text-3xl font-black text-[#0F172A] mt-1">{tenants.filter(t => t.hasERP).length}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
              <div className="p-3 bg-amber-50 text-amber-700 rounded">
                <Layers size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Saisie Native</p>
                <p className="text-3xl font-black text-[#0F172A] mt-1">{tenants.filter(t => !t.hasERP).length}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
              <div className="p-3 bg-red-50 text-red-600 rounded">
                <AlertTriangle size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Écarts Critiques</p>
                <p className="text-3xl font-black text-red-600 mt-1">{ecarts.filter(e => e.varianceAmount < -50000).length}</p>
              </div>
            </div>
          </div>

          {/* Tenants Grid Portfolio */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h2 className="text-lg font-black uppercase tracking-tight text-[#0F172A]">Portefeuille Clients du Cabinet</h2>
                <p className="text-xs text-slate-500 mt-1 font-medium">Suivi des clôtures, de la maturité et de l'isolation multi-tenant (Schémas PG SQL dédiés)</p>
              </div>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-black uppercase tracking-widest px-2.5 py-1 rounded">Région Cloud France</span>
            </div>

            <div className="divide-y divide-slate-100">
              {tenants.map(tenant => {
                const tenantEcarts = ecarts.filter(e => e.tenantId === tenant.id);
                const pendingJustifications = tenantEcarts.filter(e => e.justificationStatus === "Non Justifié").length;
                const progressColor = tenant.primaryColor;
                
                return (
                  <div key={tenant.id} className="p-6 hover:bg-slate-50/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex items-start space-x-4">
                      <div className="w-2.5 h-12 rounded-full" style={{ backgroundColor: progressColor }} />
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-black text-[#0F172A] text-base uppercase tracking-tight">{tenant.name}</h3>
                          <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-wider ${
                            tenant.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                          }`}>
                            {tenant.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-semibold mt-1">{tenant.sector}</p>
                        <div className="flex items-center space-x-4 mt-2">
                          <span className="text-[10px] text-slate-400 font-bold font-mono uppercase tracking-wide">Schema: {tenant.dbSchema}</span>
                          <span className="text-slate-200 font-bold">|</span>
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide flex items-center">
                            <Database size={11} className="mr-1" />
                            {tenant.hasERP ? `ERP : ${tenant.erpType}` : "Saisie Native (Sans ERP)"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 lg:text-right">
                      <div>
                        <p className="text-[10px] uppercase font-black text-slate-400 tracking-[0.15em]">Maturité Digitale</p>
                        <span className={`text-[10px] font-black uppercase tracking-wider inline-block mt-1.5 px-2.5 py-1 rounded ${
                          tenant.diagnosticMaturity === "Élevé" ? "bg-emerald-50 text-emerald-700" :
                          tenant.diagnosticMaturity === "Moyen" ? "bg-indigo-50 text-indigo-700" : "bg-amber-50 text-amber-800"
                        }`}>
                          {tenant.diagnosticMaturity || "N/A"}
                        </span>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-black text-slate-400 tracking-[0.15em]">Écarts non justifiés</p>
                        <span className={`text-xs font-black inline-block mt-1.5 uppercase ${pendingJustifications > 0 ? "text-red-600" : "text-emerald-600"}`}>
                          {pendingJustifications} en attente
                        </span>
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex items-center lg:justify-end">
                        <button
                          onClick={() => {
                            onSelectTenant(tenant);
                            setDashboardView("tenant");
                          }}
                          className="flex items-center space-x-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-wider px-3.5 py-2 rounded shadow-sm transition-all"
                        >
                          <span>Piloter ce client</span>
                          <ArrowRight size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= TENANT INDIVIDUAL VIEW ================= */}
      {dashboardView === "tenant" && (
        <div className="space-y-8">
          {/* Tenant Top Bar Summary */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-3">
                <span className="w-3 h-8 rounded-full" style={{ backgroundColor: currentTenant.primaryColor }} />
                <h1 className="text-3xl font-black uppercase tracking-tight text-[#0F172A]">{currentTenant.name}</h1>
              </div>
              <p className="text-xs text-slate-500 font-semibold mt-2">
                ESPACE CLOISONNÉ SÉCURISÉ &bull; SECTEUR : {currentTenant.sector.toUpperCase()} &bull; DIAGNOSTIC : {currentTenant.diagnosticMaturity.toUpperCase()}
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPresentationMode(true)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest px-3.5 py-2 rounded-lg flex items-center space-x-1.5 cursor-pointer shadow-xs"
                title="Lancer le mode présentation plein écran"
              >
                <Tv size={12} className="text-indigo-400" />
                <span>Mode Présentation</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowDiffusionModal(true);
                  setDiffusionStatusMsg("");
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest px-3.5 py-2 rounded-lg flex items-center space-x-1.5 cursor-pointer shadow-xs"
                title="Paramétrer la diffusion automatique des rapports par e-mail"
              >
                <Mail size={12} />
                <span>Diffusion Auto</span>
              </button>

              <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-lg flex items-center ${
                currentTenant.hasERP ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              }`}>
                <Database size={13} className="mr-1.5" />
                {currentTenant.hasERP ? `Connecté à ${currentTenant.erpType}` : "Saisie Native Active"}
              </span>
            </div>
          </div>

          {/* Operational & Financial expert KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Chiffre d'Affaires {activeYear}</p>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">{revenueRealized.toLocaleString("fr-FR")} {currency}</p>
                </div>
                <div className={`p-2 rounded ${revenueVariance >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                  {revenueVariance >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                </div>
              </div>
              <div className="mt-4 flex items-center text-xs text-slate-500 font-medium">
                <span className={`font-bold mr-1.5 ${revenueVariance >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {revenueVariance >= 0 ? "+" : ""}{revenueVariance.toLocaleString("fr-FR")} {currency}
                </span>
                vs initial ({revenueBudgeted.toLocaleString("fr-FR")} {currency})
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Total Charges {activeYear}</p>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">{expensesRealized.toLocaleString("fr-FR")} {currency}</p>
                </div>
                <div className={`p-2 rounded ${expensesVariance >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                  {expensesVariance >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                </div>
              </div>
              <div className="mt-4 flex items-center text-xs text-slate-500 font-medium">
                <span className={`font-bold mr-1.5 ${expensesVariance >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {expensesVariance >= 0 ? "Économie de" : "Surcoût de"} {Math.abs(expensesVariance).toLocaleString("fr-FR")} {currency}
                </span>
                vs initial
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Écart Budgétaire Global</p>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">
                    {Math.abs(globalVariance).toLocaleString("fr-FR")} {currency}
                  </p>
                </div>
                <div className={`p-2 rounded ${globalVariance >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                  <AlertTriangle size={18} />
                </div>
              </div>
              <div className="mt-4 flex items-center text-xs font-semibold">
                <span className={`font-bold mr-1.5 ${globalVariance >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {globalVariancePct.toFixed(1)}% {globalVariance >= 0 ? "Favorable" : "Défavorable"}
                </span>
                d'écart moyen
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Alertes de Clôture</p>
                  <p className="text-3xl font-black text-[#0F172A] mt-2">{nonJustifiedCount}</p>
                </div>
                <div className={`p-2 rounded ${nonJustifiedCount > 0 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                  <ShieldAlert size={18} />
                </div>
              </div>
              <div className="mt-4 flex items-center text-xs text-slate-500 font-medium">
                <span>{nonJustifiedCount > 0 ? "Justifications d'écarts en attente" : "Tous les écarts justifiés pour Juin"}</span>
              </div>
            </div>
          </div>

          {/* Main Visual Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Visual Budget vs Realized breakdown */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-black text-[#0F172A] text-base uppercase tracking-tight">Budget Initial vs Réalisations</h3>
                  <p className="text-xs text-slate-500 mt-1">Comparaison consolidée de l'exercice par poste analytique</p>
                </div>
                <BarChart3 size={20} className="text-slate-400" />
              </div>

              <div className="space-y-6">
                {initLines.map(initLine => {
                  const correspondingReal = realLines.find(r => r.accountCode === initLine.accountCode);
                  const realAmt = correspondingReal ? correspondingReal.amount : 0;
                  const ratio = Math.min((realAmt / (initLine.amount || 1)) * 100, 100);
                  const overspent = realAmt > initLine.amount;

                  return (
                    <div key={initLine.id} className="space-y-2">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-800 font-mono text-[11px] font-bold">{initLine.accountCode} - {initLine.accountLabel}</span>
                        <span className="text-[#0F172A] font-bold">
                          {realAmt.toLocaleString("fr-FR")} {currency} / {initLine.amount.toLocaleString("fr-FR")} {currency}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 mt-1 rounded-full overflow-hidden flex">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            overspent && !initLine.accountCode.startsWith("7")
                              ? "bg-rose-500" 
                              : initLine.accountCode.startsWith("7") && realAmt < initLine.amount
                              ? "bg-amber-500"
                              : "bg-indigo-600"
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Actions and Strategic Insights */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div>
                <h3 className="font-black text-[#0F172A] text-base uppercase tracking-tight">Actions de Pilotage</h3>
                <p className="text-xs text-slate-500 mt-1">Raccourcis vers les workflows prioritaires de contrôle</p>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={() => onNavigateToTab("budget")}
                  className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 rounded-xl text-left border border-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-3 text-sm text-[#0F172A]">
                    <FileText size={17} className="text-indigo-600" />
                    <div>
                      <p className="font-extrabold uppercase tracking-tight text-xs">Vérifier les Écarts</p>
                      <p className="text-[11px] text-slate-500 font-medium">Calcul volume/prix/mix</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400" />
                </button>

                <button 
                  onClick={() => onNavigateToTab("analytic")}
                  className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 rounded-xl text-left border border-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-3 text-sm text-[#0F172A]">
                    <Layers size={17} className="text-amber-700" />
                    <div>
                      <p className="font-extrabold uppercase tracking-tight text-xs">Simuler les clés analytiques</p>
                      <p className="text-[11px] text-slate-500 font-medium">Activity Based Costing (ABC)</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400" />
                </button>

                <button 
                  onClick={() => onNavigateToTab("ingestion")}
                  className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 rounded-xl text-left border border-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-3 text-sm text-[#0F172A]">
                    <Database size={17} className="text-blue-600" />
                    <div>
                      <p className="font-extrabold uppercase tracking-tight text-xs">Saisie Native & OCR</p>
                      <p className="text-[11px] text-slate-500 font-medium">Pour clients sans ERP</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400" />
                </button>

                <button 
                  onClick={() => onNavigateToTab("ai")}
                  className="w-full flex items-center justify-between p-4 bg-indigo-50 hover:bg-indigo-100/60 rounded-xl text-left border border-indigo-100 transition-colors"
                >
                  <div className="flex items-center space-x-3 text-sm text-[#0F172A]">
                    <TrendingUp size={17} className="text-indigo-700" />
                    <div>
                      <p className="font-black uppercase tracking-tight text-xs text-indigo-900">Assistant Financier IA</p>
                      <p className="text-[11px] text-indigo-700 font-bold">Projections prédictives Gemini</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-indigo-600" />
                </button>

                {currentTenant.integration_active && (
                  <button 
                    onClick={() => onNavigateToTab("risksflow")}
                    className="w-full flex items-center justify-between p-4 bg-emerald-50 hover:bg-emerald-100/60 rounded-xl text-left border border-emerald-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center space-x-3 text-sm text-[#0F172A]">
                      <ShieldAlert size={17} className="text-emerald-700" />
                      <div>
                        <p className="font-black uppercase tracking-tight text-xs text-emerald-950">Contrôle interne RisksFlow</p>
                        <p className="text-[11px] text-emerald-700 font-bold">Consulter les risques & audits</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-emerald-600" />
                  </button>
                )}
              </div>

              {/* Status information warning */}
              {nonJustifiedCount > 0 && (
                <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start space-x-3">
                  <AlertTriangle className="text-amber-700 shrink-0 mt-0.5" size={16} />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">En retard de clôture</h4>
                    <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                      {nonJustifiedCount} lignes d'écarts significatifs exigent une justification motivée par vos opérationnels de service.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE PRESENTATION OVERLAY ================= */}
      {isPresentationMode && (
        <div className="fixed inset-0 bg-slate-950 text-slate-100 z-50 overflow-y-auto p-8 flex flex-col space-y-8 animate-fadeIn">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <div className="flex items-center space-x-3">
                <span className="w-3.5 h-8 rounded-full bg-indigo-500 animate-pulse shrink-0" />
                <h2 className="text-2xl font-black uppercase tracking-wider text-white">Mode Présentation : {currentTenant.name}</h2>
              </div>
              <p className="text-xs text-slate-400 mt-1 uppercase font-black tracking-widest">
                Revue Stratégique & Tableau de Bord d'EBITDA &bull; Temps Réel
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsPresentationMode(false)}
              className="bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2.5 rounded-xl shadow-lg transition-colors flex items-center space-x-2 w-fit cursor-pointer"
            >
              <X size={14} />
              <span>Quitter la Présentation</span>
            </button>
          </div>

          {/* Grid of Large KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 space-y-2 shadow-xl">
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Chiffre d'Affaires Actuel</p>
              <p className="text-4xl font-black text-emerald-400 mt-2">{revenueRealized.toLocaleString("fr-FR")} {currency}</p>
              <div className="h-1 w-full bg-slate-800 rounded-full mt-3 overflow-hidden">
                <div className="bg-emerald-400 h-full" style={{ width: "85%" }} />
              </div>
              <p className="text-[10px] text-slate-400 font-bold pt-1">
                Budget initial: {revenueBudgeted.toLocaleString("fr-FR")} {currency} ({revenueVariance >= 0 ? "+" : ""}{revenueBudgeted ? ((revenueVariance/revenueBudgeted)*100).toFixed(1) : 0}%)
              </p>
            </div>

            <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 space-y-2 shadow-xl">
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Charges Consommées</p>
              <p className="text-4xl font-black text-rose-400 mt-2">{expensesRealized.toLocaleString("fr-FR")} {currency}</p>
              <div className="h-1 w-full bg-slate-800 rounded-full mt-3 overflow-hidden">
                <div className="bg-rose-400 h-full" style={{ width: "68%" }} />
              </div>
              <p className="text-[10px] text-slate-400 font-bold pt-1">
                Budget alloué: {expensesBudgeted.toLocaleString("fr-FR")} {currency} ({expensesVariance >= 0 ? "Sous-consommé de" : "Sur-consommé de"} {expensesBudgeted ? Math.abs((expensesVariance/expensesBudgeted)*100).toFixed(1) : 0}%)
              </p>
            </div>

            <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 space-y-2 shadow-xl">
              <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Atterrissage d'EBITDA Estimé</p>
              <p className="text-4xl font-black text-indigo-400 mt-2">{(revenueRealized - expensesRealized).toLocaleString("fr-FR")} {currency}</p>
              <div className="h-1 w-full bg-slate-800 rounded-full mt-3 overflow-hidden">
                <div className="bg-indigo-400 h-full" style={{ width: "75%" }} />
              </div>
              <p className="text-[10px] text-slate-400 font-bold pt-1">
                Rentabilité d'exploitation : {revenueRealized ? (((revenueRealized - expensesRealized) / revenueRealized) * 100).toFixed(1) : 0}% du CA
              </p>
            </div>
          </div>

          {/* Large visual Charts and insights */}
          <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 space-y-6 shadow-xl flex-1 flex flex-col justify-center">
            <div>
              <h3 className="font-black text-white text-base uppercase tracking-wider">Écarts Budgétaires Globaux (Comparatif Réalisé vs Initial)</h3>
              <p className="text-xs text-slate-400 mt-1">Comparaison consolidée des comptes généraux de l'entreprise tenant.</p>
            </div>
            
            <div className="space-y-6 pt-4">
              <div>
                <div className="flex justify-between text-xs font-black tracking-wider mb-2 text-slate-400">
                  <span>BUDGET INITIAL ALLOUÉ</span>
                  <span className="text-white font-mono">{totalBudgeted.toLocaleString("fr-FR")} {currency}</span>
                </div>
                <div className="w-full bg-slate-800 h-8 rounded-xl overflow-hidden">
                  <div className="bg-indigo-600 h-full rounded-xl flex items-center px-4 font-mono text-[10px] font-black text-indigo-100" style={{ width: "100%" }}>
                    100% CIBLE
                  </div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-black tracking-wider mb-2 text-slate-400">
                  <span>RÉALISÉ ACTUEL (ENCOURS)</span>
                  <span className="text-white font-mono">{totalRealized.toLocaleString("fr-FR")} {currency}</span>
                </div>
                <div className="w-full bg-slate-800 h-8 rounded-xl overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-xl flex items-center px-4 font-mono text-[10px] font-black text-emerald-950 transition-all duration-500" style={{ width: `${Math.min(100, totalBudgeted ? (totalRealized / totalBudgeted) * 100 : 0)}%` }}>
                    {totalBudgeted ? ((totalRealized / totalBudgeted) * 100).toFixed(1) : 0}% CONSOMMÉ
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-800/60 mt-4 text-xs">
              <div className="space-y-2">
                <span className="font-black text-indigo-400 uppercase tracking-wider block">Diagnostics & Insights</span>
                <p className="text-slate-400 leading-relaxed font-medium">
                  Le niveau d'exécution budgétaire est satisfaisant. Les écarts constatés sur la période de clôture sont en cours de justification par les opérationnels métiers de {currentTenant.name}.
                </p>
              </div>
              <div className="space-y-2">
                <span className="font-black text-emerald-400 uppercase tracking-wider block">Sécurité des Données</span>
                <p className="text-slate-400 leading-relaxed font-medium">
                  Cet écran est isolé et chiffré dans le schéma client <code className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono font-bold">{currentTenant.dbSchema}</code>. Aucune fuite inter-locataires n'est possible.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL DIFFUSION AUTOMATIQUE ================= */}
      {showDiffusionModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-6 relative max-h-[90vh] overflow-y-auto">
            
            <button
              type="button"
              onClick={() => setShowDiffusionModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-950 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <Calendar size={20} />
              </div>
              <div>
                <h3 className="font-black text-[#0F172A] text-sm uppercase tracking-wide">Diffusion Automatique de Rapports</h3>
                <p className="text-[11px] text-slate-500 font-medium">Configurez les envois périodiques de vos rapports financiers par e-mail en toute sécurité.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Form panel */}
              <div className="space-y-4">
                <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider block border-b border-slate-100 pb-1">Paramètres d'envoi</span>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase mb-1">E-mails des Destinataires (Séparés par virgules)</label>
                    <input
                      type="text"
                      value={diffusionEmailList}
                      onChange={(e) => setDiffusionEmailList(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase mb-1">Fréquence d'envoi</label>
                      <select
                        value={diffusionFrequency}
                        onChange={(e) => setDiffusionFrequency(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900"
                      >
                        <option value="Quotidien (À 18h)">Quotidien (À 18h)</option>
                        <option value="Hebdomadaire (Lundi 8h)">Hebdomadaire (Lundi 8h)</option>
                        <option value="Mensuel (Le 1er à 8h)">Mensuel (Le 1er à 8h)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase mb-1">Format export</label>
                      <select
                        value={diffusionFormat}
                        onChange={(e) => setDiffusionFormat(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900"
                      >
                        <option value="PDF">Fichier PDF (.pdf)</option>
                        <option value="XLSX">Excel (.xlsx)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase mb-1">Sélection des rapports à inclure</label>
                    <div className="space-y-1.5 mt-1">
                      {["Tableau de Bord de Performance", "Analyse des Écarts de Clôture", "Cartographie des Coûts ABC"].map((rep) => {
                        const isChecked = selectedReports.includes(rep);
                        return (
                          <label key={rep} className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setSelectedReports(selectedReports.filter(x => x !== rep));
                                } else {
                                  setSelectedReports([...selectedReports, rep]);
                                }
                              }}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>{rep}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!diffusionEmailList.trim()) return;
                      const newSched = {
                        id: Date.now().toString(),
                        reports: [...selectedReports],
                        format: diffusionFormat,
                        frequency: diffusionFrequency,
                        emails: diffusionEmailList,
                        status: "Actif"
                      };
                      setDiffusionSchedules([...diffusionSchedules, newSched]);
                      setDiffusionStatusMsg("✓ Nouvelle planification enregistrée avec succès !");
                    }}
                    className="flex-1 bg-[#0F172A] hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider py-2 rounded-lg cursor-pointer text-center"
                  >
                    Enregistrer la planif
                  </button>

                  <button
                    type="button"
                    disabled={diffusionLoading}
                    onClick={() => {
                      setDiffusionLoading(true);
                      setDiffusionStatusMsg("Génération des rapports et envoi en cours...");
                      setTimeout(() => {
                        setDiffusionLoading(false);
                        setDiffusionStatusMsg(`✓ Succès ! Rapports (${selectedReports.join(", ")}) envoyés à [${diffusionEmailList}] au format ${diffusionFormat} !`);
                      }, 1500);
                    }}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider py-2 rounded-lg cursor-pointer text-center flex items-center justify-center space-x-1"
                  >
                    {diffusionLoading ? "Envoi..." : "Diffuser maintenant"}
                  </button>
                </div>
              </div>

              {/* Schedules active panel */}
              <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider block border-b border-slate-200 pb-1">Planifications Actives</span>
                
                <div className="space-y-3 overflow-y-auto max-h-[250px]">
                  {diffusionSchedules.map((sched) => (
                    <div key={sched.id} className="bg-white p-3 rounded-xl border border-slate-150 relative space-y-1">
                      <button
                        type="button"
                        onClick={() => setDiffusionSchedules(diffusionSchedules.filter(s => s.id !== sched.id))}
                        className="absolute top-2 right-2 text-slate-400 hover:text-rose-600 text-xs font-black cursor-pointer"
                        title="Supprimer la planification"
                      >
                        &times;
                      </button>

                      <span className="inline-block bg-indigo-50 text-indigo-700 text-[8px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded">
                        {sched.frequency}
                      </span>
                      <p className="text-[10px] font-extrabold text-slate-800 uppercase mt-1">Rapports : {sched.reports.join(", ")}</p>
                      <p className="text-[9px] text-slate-400 font-mono mt-0.5">Destinataires : {sched.emails}</p>
                      <p className="text-[9px] text-indigo-600 font-bold mt-1">Format : {sched.format} | Statut : <span className="text-emerald-600">{sched.status}</span></p>
                    </div>
                  ))}

                  {diffusionSchedules.length === 0 && (
                    <p className="text-xs text-slate-400 italic text-center py-8">Aucun envoi automatique configuré pour le moment.</p>
                  )}
                </div>
              </div>

            </div>

            {diffusionStatusMsg && (
              <div className={`p-3.5 rounded-xl text-xs font-bold ${
                diffusionStatusMsg.startsWith("✓") 
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-100" 
                  : "bg-indigo-50 text-indigo-800 border border-indigo-100"
              } animate-fadeIn`}>
                {diffusionStatusMsg}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDiffusionModal(false)}
                className="bg-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-wider px-4 py-2 rounded-lg cursor-pointer"
              >
                Fermer la fenêtre
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
