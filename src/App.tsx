import React, { useState, useEffect } from "react";
import { getStoredData, saveStoredData } from "./mockData";
import { isSupabaseConfigured, loadAllFromSupabase, syncAllToSupabase } from "./lib/supabaseSync";
import { 
  Tenant, User, Budget, BudgetLine, Ecart, 
  CostCenter, AllocationKey, Task, SaisieNativeRecord, AuditLog, Role, Droit 
} from "./types";
import Dashboard from "./components/Dashboard";
import BudgetManager from "./components/BudgetManager";
import CostAnalytic from "./components/CostAnalytic";
import Workflows from "./components/Workflows";
import DataIngestion from "./components/DataIngestion";
import AIAssistant from "./components/AIAssistant";
import AdminPanel from "./components/AdminPanel";
import LoginScreen from "./components/LoginScreen";
import SuperAdminCockpit from "./components/SuperAdminCockpit";
import RisksFlowIntegration from "./components/RisksFlowIntegration";
import { 
  Layers, Users, TrendingUp, Cpu, Calendar, Database, 
  ShieldCheck, HelpCircle, LogOut, ChevronDown, Activity, RefreshCw,
  Sparkles, ShieldAlert, ArrowLeft, Terminal,
  Building, FileText, Server, HardDrive, Settings, Lock, Unlock
} from "lucide-react";

export default function App() {
  const [data, setData] = useState<any>(null);
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [activeAdminTab, setActiveAdminTab] = useState<
    "dashboard" | "clients" | "contracts" | "admins" | "backup" | "supervision" | "support" | "settings" | "supabase"
  >("dashboard");

  // Global Period Filters (Dates, Years and Months)
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<string>("Tous");

  // Local session lock states
  const [isSessionLocked, setIsSessionLocked] = useState<boolean>(false);
  const [selectedLockUserEmail, setSelectedLockUserEmail] = useState<string>("");
  const [lockPasswordInput, setLockPasswordInput] = useState<string>("");
  const [lockError, setLockError] = useState<string>("");

  const [isCloudConfigured, setIsCloudConfigured] = useState(false);

  // Load state on mount (with automatic zero-intervention restore from Supabase if configured & online)
  useEffect(() => {
    // 1. Fast offline restore from localStorage
    const stored = getStoredData();
    if (stored) {
      setData(stored);
    }

    // 2. Refresh / restore from Supabase Cloud
    const autoRestoreFromCloud = async () => {
      try {
        const configured = isSupabaseConfigured();
        setIsCloudConfigured(configured);
        if (configured && navigator.onLine) {
          console.log("Supabase config detected on startup. Performing automatic zero-intervention database restore...");
          const cloudData = await loadAllFromSupabase();
          if (cloudData) {
            setData(cloudData);
            saveStoredData(cloudData);
            console.log("🎉 Successfully restored live database from Supabase Cloud!");
          }
        }
      } catch (err) {
        console.warn("Background auto-restore bypassed:", err);
      }
    };
    autoRestoreFromCloud();
  }, []);

  // Automatic real-time background synchronization to Supabase whenever local data changes
  useEffect(() => {
    if (!data || isDemoMode) return;

    const performBackgroundSync = async () => {
      try {
        if (isSupabaseConfigured() && navigator.onLine) {
          await syncAllToSupabase(data);
        }
      } catch (err) {
        console.warn("Background realtime sync failed:", err);
      }
    };

    // Debounced by 2 seconds to optimize performance and prevent network spam during consecutive actions
    const timer = setTimeout(() => {
      performBackgroundSync();
    }, 2000);

    return () => clearTimeout(timer);
  }, [data, isDemoMode]);

  // Network connection listener to auto-sync offline changes immediately upon detecting internet connection
  useEffect(() => {
    const handleOnlineStatus = async () => {
      if (!data || isDemoMode) return;
      console.log("🟢 Connection detected! Triggering automatic background synchronization with Supabase...");
      try {
        if (isSupabaseConfigured()) {
          // Check if cloud has more fresh/initial state, else push local edits
          const cloudData = await loadAllFromSupabase();
          if (cloudData) {
            setData(cloudData);
            saveStoredData(cloudData);
          } else {
            await syncAllToSupabase(data);
          }
        }
      } catch (err) {
        console.warn("Online reconnect sync failed:", err);
      }
    };

    window.addEventListener("online", handleOnlineStatus);
    return () => {
      window.removeEventListener("online", handleOnlineStatus);
    };
  }, [data, isDemoMode]);

  // Sync state back to localStorage when data changes
  const handleUpdateData = (key: string, value: any) => {
    setData((prev: any) => {
      if (!prev) return prev;
      const updated = { ...prev, [key]: value };
      if (!isDemoMode) {
        saveStoredData(updated);
      }
      return updated;
    });
  };

  const handleUpdateCurrency = (newCurrency: string) => {
    setData((prev: any) => {
      if (!prev) return prev;
      const updated = { ...prev, currency: newCurrency };
      if (!isDemoMode) {
        saveStoredData(updated);
        localStorage.setItem("cgsuite_currency", JSON.stringify(newCurrency));
      }
      return updated;
    });
  };

  // Helper to append a secure Audit Log
  const handleAddAuditLog = (action: string, target: string, tenantId?: string) => {
    if (!currentUser) return;
    const newLog: AuditLog = {
      id: `log-custom-${Date.now()}`,
      tenantId: tenantId || currentTenant?.id || undefined,
      userId: currentUser.id,
      userName: currentUser.name,
      action,
      targetObject: target,
      timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
      ipAddress: "194.254.12.87" // Simulated VPN cabinet IP
    };
    setData((prev: any) => {
      if (!prev) return prev;
      const updated = { ...prev, auditLogs: [newLog, ...prev.auditLogs] };
      if (!isDemoMode) {
        saveStoredData(updated);
      }
      return updated;
    });
  };

  // Login Success handler
  const handleLoginSuccess = (user: User, isDemo: boolean) => {
    setIsDemoMode(isDemo);
    if (isDemo) {
      // Setup demo guest session (uses Louise with pre-filled records)
      const louise = data.tenants.find((t: Tenant) => t.id === "tenant-louise") || data.tenants[0];
      setCurrentTenant(louise);
      
      const demoUser: User = {
        id: "user-demo-guest",
        name: "Évaluateur Sandbox",
        email: "demo@cgsuite.fr",
        role: "ADMIN_ENTREPRISE",
        tenantId: louise.id,
        mfaEnabled: false,
        status: "Active"
      };
      setCurrentUser(demoUser);
      setActiveTab("dashboard");
      // Log session start in memory only (no persistence in DB)
      const newLog: AuditLog = {
        id: `log-demo-${Date.now()}`,
        tenantId: louise.id,
        userId: "user-demo-guest",
        userName: "Évaluateur Sandbox",
        action: "START_DEMO_SANDBOX_SESSION",
        targetObject: "Lancement du Mode Démonstration sans écriture en base",
        timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
        ipAddress: "127.0.0.1"
      };
      setData((prev: any) => ({
        ...prev,
        auditLogs: [newLog, ...prev.auditLogs]
      }));
    } else {
      let activeUser = user;
      if (user.status === "Inactive") {
        const updatedUsers = data.users.map((u: User) => u.id === user.id ? { ...u, status: "Active" as const } : u);
        handleUpdateData("users", updatedUsers);
        activeUser = { ...user, status: "Active" };
      }
      setCurrentUser(activeUser);
      if (user.role === "SUPER_ADMIN") {
        setCurrentTenant(null); // Back-office console is the home
        setActiveTab("superadmin");
        handleAddAuditLog("SUPER_ADMIN_LOGIN", "Connexion réussie du SuperAdmin cabinet");
      } else {
        const tenant = data.tenants.find((t: Tenant) => t.id === user.tenantId);
        setCurrentTenant(tenant || null);
        setActiveTab("dashboard");
        if (user.status === "Inactive") {
          handleAddAuditLog("USER_ACTIVATED_ON_LOGIN", `Première connexion de l'administrateur ${user.name} - Compte activé.`);
        } else {
          handleAddAuditLog("USER_LOGIN", `Connexion réussie de ${user.name} sur l'espace ${tenant?.name || "inconnu"}`);
        }
      }
    }
  };

  // Handle Logout
  const handleLogout = () => {
    if (currentUser && !isDemoMode) {
      handleAddAuditLog("LOGOUT", `Déconnexion de l'utilisateur ${currentUser.name}`);
    }
    setCurrentUser(null);
    setCurrentTenant(null);
    setIsDemoMode(false);
  };

  // List of users available for re-authentication in the active enterprise context
  const tenantUsers = data?.users?.filter((u: User) => {
    if (currentTenant) {
      return u.tenantId === currentTenant.id;
    } else {
      return u.role === "SUPER_ADMIN";
    }
  }) || [];

  // Unlock the closed session overlay
  const handleUnlockSession = (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = tenantUsers.find((u: User) => u.email === selectedLockUserEmail);
    if (!targetUser) {
      setLockError("❌ Veuillez sélectionner un collaborateur.");
      return;
    }

    if (lockPasswordInput === (targetUser.password || "password")) {
      setCurrentUser(targetUser);
      setIsSessionLocked(false);
      setLockPasswordInput("");
      setLockError("");
      handleAddAuditLog("UNLOCK_LOCAL_SESSION", `Session locale déverrouillée par ${targetUser.name}`, currentTenant?.id);
    } else {
      setLockError("❌ Mot de passe incorrect.");
    }
  };

  const handleQuitLockedSession = () => {
    setIsSessionLocked(false);
    setLockPasswordInput("");
    setLockError("");
    handleLogout();
  };

  // SuperAdmin enters an enterprise workspace transversely (Section 6.2)
  const handleEnterTransverse = (tenant: Tenant) => {
    if (!currentUser || currentUser.role !== "SUPER_ADMIN") return;
    
    setCurrentTenant(tenant);
    setActiveTab("dashboard");
    handleAddAuditLog(
      "SUPER_ADMIN_TRANSVERSE_ACCESS", 
      `Accès transverse contrôleur initié sur l'entreprise : ${tenant.name}`, 
      tenant.id
    );
  };

  // Exits the transverse context to return to SuperAdmin Console
  const handleExitTransverse = () => {
    if (!currentUser || currentUser.role !== "SUPER_ADMIN" || !currentTenant) return;

    handleAddAuditLog(
      "SUPER_ADMIN_TRANSVERSE_EXIT", 
      `Fin d'accès transverse contrôleur sur l'entreprise : ${currentTenant.name}`, 
      currentTenant.id
    );
    setCurrentTenant(null);
    setActiveTab("superadmin");
  };

  // Loading state
  if (!data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
        <div className="text-center space-y-4">
          <RefreshCw className="animate-spin text-indigo-500 mx-auto" size={32} />
          <p className="text-[11px] font-black uppercase tracking-[0.25em] text-slate-400">CGSUITE DATABASE INITIALIZATION...</p>
        </div>
      </div>
    );
  }

  // Not Authenticated -> Show Unified Login Screen
  if (!currentUser) {
    return (
      <LoginScreen 
        users={data.users} 
        tenants={data.tenants} 
        onLoginSuccess={handleLoginSuccess} 
      />
    );
  }

  // Determine current user's custom role & visibilities
  const userRoleObject = data.roles.find((r: Role) => r.id === currentUser.roleId);

  // Helper to fetch granular permissions for a given tab
  const getPermissionsForTab = (tabId: string) => {
    if (currentUser.role === "SUPER_ADMIN" || currentUser.role === "ADMIN_ENTREPRISE") {
      // Admins have full access
      return { create: true, read: true, update: true, delete: true, validate: true, export: true };
    }
    if (currentUser.role === "UTILISATEUR" && userRoleObject) {
      const perms = userRoleObject.modulePermissions[tabId];
      if (perms) return perms;
    }
    // Fallback: no access
    return { create: false, read: false, update: false, delete: false, validate: false, export: false };
  };

  // Filter navigation items by custom role moduleVisibility (Section 6.3 & 6.4)
  const isTabVisible = (tabId: string) => {
    if (currentUser.role === "SUPER_ADMIN" || currentUser.role === "ADMIN_ENTREPRISE") {
      return true; // Administrators see everything
    }
    if (currentUser.role === "UTILISATEUR" && userRoleObject) {
      return userRoleObject.moduleVisibility[tabId] !== false;
    }
    return false;
  };

  // Dynamically resolve activeTenant to always access the most up-to-date values from central state
  const activeTenant = currentTenant 
    ? (data?.tenants?.find((t: Tenant) => t.id === currentTenant.id) || currentTenant)
    : null;

  const navItems = [
    { id: "dashboard", label: "Dashboard Analytique", icon: Activity },
    { id: "budget", label: "Gestion Budgétaire", icon: TrendingUp },
    { id: "analytic", label: "Comptabilité Analytique", icon: Layers },
    { id: "workflows", label: "Suivi de Clôture & Workflows", icon: Calendar },
    { id: "ingestion", label: "Collecte & Saisie", icon: Database },
    ...(activeTenant?.integration_active ? [{ id: "risksflow", label: "Contrôle & Risques", icon: ShieldAlert }] : []),
    { id: "ai", label: "Copilote IA & Projections", icon: Cpu },
    { id: "admin", label: "Habilitations & SecOps", icon: ShieldCheck }
  ].filter(item => isTabVisible(item.id));

  // Determine is transverse cabinet session active
  const isTransverseActive = currentUser.role === "SUPER_ADMIN" && activeTenant !== null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row text-[#0F172A] font-sans antialiased">
      
      {/* ================= LEFT SIDEBAR (CONTROL DESK) ================= */}
      <aside className="w-full lg:w-72 bg-slate-900 text-white flex flex-col shrink-0 border-r border-slate-800">
        
        {/* App Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center space-x-3">
            <svg className="w-9 h-9 shrink-0" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M50 12C29.01 12 12 29.01 12 50C12 70.99 29.01 88 50 88C60.98 88 70.87 83.33 77.81 75.82L67.11 65.52C62.61 70.21 56.55 72.8 50 72.8C37.41 72.8 27.2 62.59 27.2 50C27.2 37.41 37.41 27.2 50 27.2C56.55 27.2 62.61 29.79 67.11 34.48L77.81 24.18C70.87 16.67 60.98 12 50 12Z" fill="#2563EB" />
              <path d="M50 35C41.72 35 35 41.72 35 50C35 58.28 41.72 65 50 65C58.28 65 65 58.28 65 50V46H50V38H73V50C73 62.7 62.7 73 50 73C37.3 73 27 62.7 27 50C27 37.3 37.3 27 50 27C57.8 27 64.71 30.91 68.82 36.9L59.42 42.1C57.42 38.3 53.92 35 50 35Z" fill="#06B6D4" />
            </svg>
            <div>
              <div className="flex items-baseline space-x-0.5">
                <span className="font-black text-xl tracking-tighter text-white">CG</span>
                <span className="font-black text-xl tracking-tighter text-indigo-400">Suite</span>
              </div>
              <span className="text-[7px] text-slate-400 font-extrabold block uppercase tracking-[0.2em] mt-0.5">
                SaaS Multi-Tenant B2B
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end space-y-1.5">
            <span className="text-[8px] bg-indigo-950 text-indigo-300 font-black px-1.5 py-0.5 rounded border border-indigo-800/80 uppercase tracking-widest shrink-0">
              v2.0
            </span>
            {isCloudConfigured && (
              <span className={`text-[7px] font-black uppercase tracking-wider flex items-center gap-1 ${navigator.onLine ? "text-emerald-400" : "text-amber-400"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${navigator.onLine ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                {navigator.onLine ? "Cloud" : "Hors-ligne"}
              </span>
            )}
          </div>
        </div>

        {/* Current Working Tenant Context (Section 6.2) */}
        {activeTenant && (
          <div className="p-4 border-b border-slate-800 bg-slate-950/70 space-y-1">
            <span className="block text-[8px] uppercase font-black text-slate-400 tracking-[0.2em]">
              Tenant actif (RLS Chiffré)
            </span>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: activeTenant.primaryColor }} />
              <p className="text-xs font-black uppercase text-white truncate">{activeTenant.name}</p>
            </div>
            <p className="text-[9px] font-mono font-bold text-indigo-400">{activeTenant.dbSchema}</p>
          </div>
        )}

        {/* SuperAdmin Specific Navigation to return to the Console */}
        {isTransverseActive && (
          <div className="p-4 border-b border-slate-800 bg-indigo-950/40">
            <button
              onClick={handleExitTransverse}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[10px] uppercase tracking-wider py-2 rounded-lg cursor-pointer transition-colors"
            >
              <ArrowLeft size={12} />
              <span>Quitter Accès Transverse</span>
            </button>
          </div>
        )}

        {/* Navigation Sidebar List */}
        <nav className="flex-1 p-4 space-y-2.5 overflow-y-auto">
          {currentUser.role === "SUPER_ADMIN" && !currentTenant && (
            <div className="space-y-1">
              <div className="flex items-center space-x-2 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-800 mb-1">
                <Terminal size={12} className="text-indigo-400 animate-pulse" />
                <span>Console SuperAdmin</span>
              </div>
              <div className="space-y-1 pl-1">
                {[
                  { id: "dashboard", label: "Tableau de Bord", icon: Activity },
                  { id: "clients", label: "Entreprises Clientes", icon: Building },
                  { id: "contracts", label: "Licences & Contrats", icon: FileText },
                  { id: "admins", label: "Comptes Admin", icon: Users },
                  { id: "backup", label: "Sauvegardes DB", icon: Database },
                  { id: "supervision", label: "Supervision Technique", icon: Server },
                  { id: "support", label: "Diagnostic & Support", icon: HelpCircle },
                  { id: "supabase", label: "Intégration Supabase", icon: HardDrive },
                  { id: "settings", label: "Paramètres", icon: Settings },
                ].map((subTab) => {
                  const Icon = subTab.icon;
                  const isSubActive = activeTab === "superadmin" && activeAdminTab === subTab.id;
                  return (
                    <button
                      key={subTab.id}
                      onClick={() => {
                        setActiveTab("superadmin");
                        setActiveAdminTab(subTab.id as any);
                      }}
                      className={`w-full flex items-center space-x-2.5 px-3 py-2 text-[11px] font-bold rounded-lg uppercase tracking-wider transition-all text-left cursor-pointer ${
                        isSubActive
                          ? "bg-indigo-600 text-white shadow-sm font-black"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/45"
                      }`}
                    >
                      <Icon size={12} className={isSubActive ? "text-white" : "text-slate-400"} />
                      <span>{subTab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTenant && navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 text-xs font-bold rounded-lg uppercase tracking-wider transition-all text-left ${
                  isActive 
                    ? "bg-indigo-600 text-white shadow-sm font-black" 
                    : "text-slate-400 hover:text-white hover:bg-slate-850"
                }`}
              >
                <Icon size={14} className={isActive ? "text-white" : "text-slate-400"} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active User profile drawer info */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center font-black text-xs border border-slate-700 text-white uppercase">
                {currentUser.name.split(" ").map(n => n[0]).join("")}
              </div>
              <div>
                <p className="font-extrabold text-xs text-white leading-none uppercase tracking-wide truncate max-w-40">{currentUser.name}</p>
                <p className="text-[8px] text-indigo-400 font-black mt-1.5 leading-none uppercase tracking-widest">
                  {currentUser.role === "SUPER_ADMIN" ? "SuperAdmin Cabinet" : userRoleObject ? userRoleObject.name : "Administrateur"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-1">
              <button
                onClick={() => {
                  setIsSessionLocked(true);
                  setSelectedLockUserEmail(currentUser.email);
                }}
                className="text-slate-400 hover:text-indigo-400 p-1.5 rounded-lg transition-colors cursor-pointer"
                title="Fermer la session locale / Verrouiller"
              >
                <Lock size={14} />
              </button>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg transition-colors cursor-pointer"
                title="Se déconnecter complètement"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ================= MAIN CONTROLLER WORKSPACE ================= */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Permanent Top Banner - Sandbox Mode (Section 6.4) */}
        {isDemoMode && (
          <div className="bg-gradient-to-r from-indigo-700 to-cyan-700 text-white px-6 py-2.5 text-xs font-black uppercase tracking-wider flex items-center justify-between shadow-md">
            <div className="flex items-center space-x-2">
              <Sparkles size={14} className="animate-spin shrink-0" />
              <span>Mode Démonstration Actif — Les modifications sont éphémères et isolées à cette session (Aucune écriture réelle).</span>
            </div>
            <button
              onClick={handleLogout}
              className="underline text-[10px] hover:text-slate-100 font-extrabold"
            >
              Quitter la Sandbox
            </button>
          </div>
        )}

        {/* Permanent Top Banner - Transverse Access (Section 6.2) */}
        {isTransverseActive && activeTenant && (
          <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white px-6 py-2.5 text-xs font-black uppercase tracking-wider flex items-center justify-between shadow-md">
            <div className="flex items-center space-x-2">
              <ShieldAlert size={14} className="shrink-0 animate-pulse" />
              <span>Session Transverse Active : {currentUser.name} sur le tenant de {activeTenant.name}. Toutes les actions sont explicitement auditées.</span>
            </div>
            <button
              onClick={handleExitTransverse}
              className="underline text-[10px] hover:text-slate-100 font-extrabold uppercase tracking-wider"
            >
              Fermer la session
            </button>
          </div>
        )}

        {/* Workspace Period Filter Bar (Docked / Sticky at the Top for Tenant Views) */}
        {activeTenant && (
          <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0 z-10 shadow-xs">
            <div className="flex items-center space-x-3.5 w-full sm:w-auto">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
                <Calendar size={18} />
              </div>
              <div>
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 leading-none flex items-center gap-1.5">
                  Période d'Exercice & Filtres
                  <span className="inline-flex items-center rounded-full bg-indigo-100 px-1.5 py-0.5 text-[9px] font-mono font-bold text-indigo-700 uppercase">
                    Actif
                  </span>
                </h2>
                <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">
                  Module : <span className="text-indigo-600 font-extrabold">{navItems.find(item => item.id === activeTab)?.label || activeTab}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto justify-start sm:justify-end">
              {/* Year select dropdown */}
              <div className="flex items-center space-x-2">
                <label className="text-[10px] font-black uppercase text-slate-400 font-mono">Année :</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs hover:bg-slate-100 transition-colors"
                >
                  <option value={2025}>2025</option>
                  <option value={2026}>2026</option>
                  <option value={2027}>2027</option>
                </select>
              </div>

              {/* Month select dropdown */}
              <div className="flex items-center space-x-2">
                <label className="text-[10px] font-black uppercase text-slate-400 font-mono">Mois :</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs hover:bg-slate-100 transition-colors"
                >
                  <option value="Tous">Tous les mois (Annuel)</option>
                  <option value="Janvier">Janvier</option>
                  <option value="Février">Février</option>
                  <option value="Mars">Mars</option>
                  <option value="Avril">Avril</option>
                  <option value="Mai">Mai</option>
                  <option value="Juin">Juin</option>
                  <option value="Juillet">Juillet</option>
                  <option value="Août">Août</option>
                  <option value="Septembre">Septembre</option>
                  <option value="Octobre">Octobre</option>
                  <option value="Novembre">Novembre</option>
                  <option value="Décembre">Décembre</option>
                </select>
              </div>

              {/* Filter Display Pill */}
              <div className="bg-slate-50 border border-slate-150 rounded-xl px-3 py-1.5 flex items-center space-x-2 shrink-0">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-mono font-black text-slate-600 uppercase">
                  {selectedMonth === "Tous" ? `Exercice ${selectedYear}` : `${selectedMonth} ${selectedYear}`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Workspace Scroll Area */}
        <div className="flex-1 overflow-y-auto">
          
          {/* SuperAdmin Back-Office console context */}
          {currentUser.role === "SUPER_ADMIN" && !currentTenant && activeTab === "superadmin" && (
            <SuperAdminCockpit
              tenants={data.tenants}
              users={data.users}
              auditLogs={data.auditLogs}
              currentUser={currentUser}
              onUpdateTenants={(tenantsList) => handleUpdateData("tenants", tenantsList)}
              onUpdateUsers={(usersList) => handleUpdateData("users", usersList)}
              onAddAuditLog={handleAddAuditLog}
              onEnterTransverse={handleEnterTransverse}
              activeAdminTab={activeAdminTab}
              setActiveAdminTab={setActiveAdminTab}
              globalData={data}
            />
          )}

          {/* Regular Tenant Modules */}
          {activeTenant && (
            <div className="animate-fadeIn">
              {activeTab === "dashboard" && (
                <Dashboard
                  currentTenant={activeTenant}
                  tenants={data.tenants}
                  currentUser={currentUser}
                  budgets={data.budgets}
                  budgetLines={data.budgetLines}
                  ecarts={data.ecarts}
                  onSelectTenant={setCurrentTenant}
                  onNavigateToTab={setActiveTab}
                  currency={data.currency}
                  permissions={getPermissionsForTab("dashboard")}
                  services={data.services}
                  selectedYear={selectedYear}
                  onUpdateYear={setSelectedYear}
                  selectedMonth={selectedMonth}
                  onUpdateMonth={setSelectedMonth}
                />
              )}

              {activeTab === "budget" && (
                <BudgetManager
                  currentTenant={activeTenant}
                  budgets={data.budgets}
                  budgetLines={data.budgetLines}
                  ecarts={data.ecarts}
                  currentUser={currentUser}
                  onUpdateBudgetLines={(lines) => handleUpdateData("budgetLines", lines)}
                  onUpdateEcarts={(ecartsList) => handleUpdateData("ecarts", ecartsList)}
                  onAddAuditLog={handleAddAuditLog}
                  onUpdateBudgets={(newBudgets) => handleUpdateData("budgets", newBudgets)}
                  currency={data.currency}
                  permissions={getPermissionsForTab("budget")}
                  services={data.services}
                  selectedYear={selectedYear}
                  onUpdateYear={setSelectedYear}
                  selectedMonth={selectedMonth}
                  onUpdateMonth={setSelectedMonth}
                  lignesPersonnel={data.lignesPersonnel || []}
                  onUpdateLignesPersonnel={(list) => handleUpdateData("lignesPersonnel", list)}
                />
              )}

              {activeTab === "analytic" && (
                <CostAnalytic
                  currentTenant={activeTenant}
                  costCenters={data.costCenters}
                  allocationKeys={data.allocationKeys}
                  onUpdateAllocationKeys={(keys) => handleUpdateData("allocationKeys", keys)}
                  onAddAuditLog={handleAddAuditLog}
                  currency={data.currency}
                  permissions={getPermissionsForTab("analytic")}
                  services={data.services}
                  selectedYear={selectedYear}
                  onUpdateYear={setSelectedYear}
                  selectedMonth={selectedMonth}
                  onUpdateMonth={setSelectedMonth}
                  entites={data.entites || []}
                  transactionsInterEntites={data.transactionsInterEntites || []}
                  onUpdateEntites={(list) => handleUpdateData("entites", list)}
                  onUpdateTransactions={(list) => handleUpdateData("transactionsInterEntites", list)}
                />
              )}

              {activeTab === "workflows" && (
                <Workflows
                  currentTenant={activeTenant}
                  tasks={data.tasks}
                  auditLogs={data.auditLogs}
                  currentUser={currentUser}
                  onUpdateTasks={(tasksList) => handleUpdateData("tasks", tasksList)}
                  onAddAuditLog={handleAddAuditLog}
                  permissions={getPermissionsForTab("workflows")}
                  services={data.services}
                  selectedYear={selectedYear}
                  onUpdateYear={setSelectedYear}
                  selectedMonth={selectedMonth}
                  onUpdateMonth={setSelectedMonth}
                />
              )}

              {activeTab === "ingestion" && (
                <DataIngestion
                  currentTenant={activeTenant}
                  saisieRecords={data.saisieRecords}
                  onUpdateSaisieRecords={(records) => handleUpdateData("saisieRecords", records)}
                  onAddAuditLog={handleAddAuditLog}
                  currency={data.currency}
                  permissions={getPermissionsForTab("ingestion")}
                  services={data.services}
                  selectedYear={selectedYear}
                  onUpdateYear={setSelectedYear}
                  selectedMonth={selectedMonth}
                  onUpdateMonth={setSelectedMonth}
                  budgetLines={data.budgetLines}
                  onUpdateBudgetLines={(lines) => handleUpdateData("budgetLines", lines)}
                  budgets={data.budgets}
                  onUpdateBudgets={(newBudgets) => handleUpdateData("budgets", newBudgets)}
                  currentUser={currentUser}
                  onUpdateServices={(newServices) => handleUpdateData("services", newServices)}
                />
              )}

              {activeTab === "ai" && (
                <AIAssistant
                  currentTenant={activeTenant}
                  budgets={data.budgets}
                  budgetLines={data.budgetLines}
                  ecarts={data.ecarts}
                  onAddAuditLog={handleAddAuditLog}
                  currency={data.currency}
                  permissions={getPermissionsForTab("ai")}
                  selectedYear={selectedYear}
                  selectedMonth={selectedMonth}
                />
              )}

              {activeTab === "risksflow" && (
                <RisksFlowIntegration
                  currentTenant={activeTenant}
                  currentUser={currentUser}
                  onAddAuditLog={handleAddAuditLog}
                />
              )}

              {activeTab === "admin" && (
                <AdminPanel
                  currentTenant={activeTenant}
                  currentUser={currentUser}
                  users={data.users}
                  roles={data.roles}
                  onUpdateCurrentUser={setCurrentUser}
                  onUpdateUsers={(usersList) => handleUpdateData("users", usersList)}
                  onUpdateRoles={(rolesList) => handleUpdateData("roles", rolesList)}
                  onAddAuditLog={handleAddAuditLog}
                  currency={data.currency}
                  onUpdateCurrency={handleUpdateCurrency}
                  services={data.services}
                  onUpdateServices={(servicesList) => handleUpdateData("services", servicesList)}
                  selectedYear={selectedYear}
                  onUpdateYear={setSelectedYear}
                  selectedMonth={selectedMonth}
                  onUpdateMonth={setSelectedMonth}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Session Lock Screen Overlay */}
      {isSessionLocked && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <form onSubmit={handleUnlockSession} className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-md space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-indigo-600">
                <Lock size={18} />
                <span className="text-[10px] font-black uppercase tracking-widest">Session Locale Verrouillée</span>
              </div>
              <span className="text-[9px] bg-slate-100 text-slate-500 font-black px-2 py-1 rounded uppercase">
                {currentTenant ? currentTenant.name : "Console Cabinet"}
              </span>
            </div>

            <div className="text-center space-y-1">
              <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Veuillez vous réauthentifier</h2>
              <p className="text-xs text-slate-400 font-medium leading-normal">
                La session a été fermée ou suspendue par mesure de sécurité. Choisissez votre profil pour déverrouiller l'accès.
              </p>
            </div>

            {lockError && (
              <p className="text-[10px] text-rose-600 font-black uppercase bg-rose-50 border border-rose-200 p-3 rounded-xl">
                {lockError}
              </p>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5">Sélectionner votre compte</label>
                <select
                  required
                  value={selectedLockUserEmail}
                  onChange={(e) => setSelectedLockUserEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950 focus:ring-1 focus:ring-indigo-600 focus:outline-hidden"
                >
                  <option value="" disabled>-- Sélectionner votre profil --</option>
                  {tenantUsers.map((u: User) => (
                    <option key={u.id} value={u.email}>
                      {u.name} ({u.role === "SUPER_ADMIN" ? "Cabinet SuperAdmin" : u.fonction || "Collaborateur"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5">Saisir le mot de passe</label>
                <input
                  type="password"
                  required
                  placeholder="Mot de passe confidentiel"
                  value={lockPasswordInput}
                  onChange={(e) => setLockPasswordInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950 focus:ring-1 focus:ring-indigo-600 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-slate-100">
              <button
                type="submit"
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider py-2.5 rounded-xl cursor-pointer shadow-xs"
              >
                Déverrouiller
              </button>
              <button
                type="button"
                onClick={handleQuitLockedSession}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-black uppercase tracking-wider py-2.5 px-4 rounded-xl cursor-pointer"
              >
                Quitter l'Espace
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
