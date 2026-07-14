import { useState } from "react";
import { 
  Tenant, Budget, BudgetLine, Ecart, User, RoleType 
} from "../types";
import { 
  TrendingUp, TrendingDown, Users, AlertTriangle, 
  Layers, CheckCircle, Database, ShieldAlert,
  ArrowRight, FileText, ChevronRight, BarChart3, PieChart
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
  permissions
}: DashboardProps) {
  const isCabinetUser = currentUser.role === "SUPER_ADMIN";
  const [dashboardView, setDashboardView] = useState<"cabinet" | "tenant">(isCabinetUser ? "cabinet" : "tenant");

  // Calculate Tenant KPIs
  const tenantBudgets = budgets.filter(b => b.tenantId === currentTenant.id);
  const initBudget = tenantBudgets.find(b => b.version === "Initial");
  const realBudget = tenantBudgets.find(b => b.version === "Réalisé");

  const initLines = initBudget ? budgetLines.filter(l => l.budgetId === initBudget.id) : [];
  const realLines = realBudget ? budgetLines.filter(l => l.budgetId === realBudget.id) : [];

  const totalBudgeted = initLines.reduce((acc, l) => acc + l.amount, 0);
  const totalRealized = realLines.reduce((acc, l) => acc + l.amount, 0);
  const globalVariance = totalBudgeted - totalRealized;
  const globalVariancePct = totalBudgeted ? (Math.abs(globalVariance) / totalBudgeted) * 100 : 0;

  // Revenue specific accounts starting with 7
  const revenueBudgeted = initLines.filter(l => l.accountCode.startsWith("7")).reduce((acc, l) => acc + l.amount, 0);
  const revenueRealized = realLines.filter(l => l.accountCode.startsWith("7")).reduce((acc, l) => acc + l.amount, 0);
  const revenueVariance = revenueRealized - revenueBudgeted; // Positive is good for revenue

  // Expenses accounts starting with 6
  const expensesBudgeted = initLines.filter(l => l.accountCode.startsWith("6")).reduce((acc, l) => acc + l.amount, 0);
  const expensesRealized = realLines.filter(l => l.accountCode.startsWith("6")).reduce((acc, l) => acc + l.amount, 0);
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
            
            <div className="flex items-center space-x-3">
              <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md flex items-center ${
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
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Chiffre d'Affaires 2026</p>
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
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Total Charges 2026</p>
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
    </div>
  );
}
