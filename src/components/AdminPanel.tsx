import React, { useState } from "react";
import { Tenant, User, Role, Droit, ServiceType } from "../types";
import { 
  Shield, Key, Users, Eye, EyeOff, Lock, CheckCircle2, 
  HelpCircle, AlertCircle, RefreshCw, Coins, Settings, 
  PlusCircle, Copy, Trash2, ShieldAlert, Sparkles, Sliders 
} from "lucide-react";

interface AdminPanelProps {
  currentTenant: Tenant;
  currentUser: User;
  users: User[];
  roles: Role[];
  onUpdateCurrentUser: (user: User) => void;
  onUpdateUsers: (users: User[]) => void;
  onUpdateRoles: (roles: Role[]) => void;
  onAddAuditLog: (action: string, target: string) => void;
  currency: string;
  onUpdateCurrency: (currency: string) => void;
}

export default function AdminPanel({
  currentTenant,
  currentUser,
  users,
  roles,
  onUpdateCurrentUser,
  onUpdateUsers,
  onUpdateRoles,
  onAddAuditLog,
  currency,
  onUpdateCurrency
}: AdminPanelProps) {
  // MFA simulation loader
  const [mfaLoadingUserId, setMfaLoadingUserId] = useState<string | null>(null);

  // Encryption key
  const [showKey, setShowKey] = useState(false);
  const mockEncryptionKey = `aes_256_key_${currentTenant.dbSchema}_secure_prod`;

  // Filter users of this tenant
  const tenantUsers = users.filter(u => u.tenantId === currentTenant.id);
  const tenantRoles = roles.filter(r => r.tenantId === currentTenant.id);

  // Currency select helper state
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const knownCurrencies = ["F CFA", "€", "$", "£"];
  const isCustomCurrency = !knownCurrencies.includes(currency);
  const [selectedPreset, setSelectedPreset] = useState<string>(isCustomCurrency ? "Custom" : currency);
  const [customValue, setCustomValue] = useState<string>(isCustomCurrency ? currency : "");

  // Role management active selection
  const [selectedRoleId, setSelectedRoleId] = useState<string>(tenantRoles[0]?.id || "");
  const activeRole = tenantRoles.find(r => r.id === selectedRoleId);

  // Forms states
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("password");
  const [newUserFonction, setNewUserFonction] = useState("");
  const [newUserRoleId, setNewUserRoleId] = useState(tenantRoles[0]?.id || "");

  const [showAddRoleForm, setShowAddRoleForm] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Handle active user switches (Simulator mode)
  const handleSwitchUserSimulated = (user: User) => {
    onUpdateCurrentUser(user);
    onAddAuditLog("SWITCH_USER_SIMULATION", `Passage sous l'identité de ${user.name} (${user.role === "UTILISATEUR" ? "Utilisateur" : "Admin"})`);
  };

  // Toggle MFA status for users
  const handleToggleMFA = (user: User) => {
    setMfaLoadingUserId(user.id);
    setTimeout(() => {
      const updated = users.map(u => {
        if (u.id === user.id) {
          const nextVal = !u.mfaEnabled;
          onAddAuditLog("TOGGLE_USER_MFA", `MFA ${nextVal ? "Activée" : "Désactivée"} pour ${u.name}`);
          return { ...u, mfaEnabled: nextVal };
        }
        return u;
      });
      onUpdateUsers(updated);
      setMfaLoadingUserId(null);
    }, 600);
  };

  // Handle Currency change
  const handleCurrencyChange = (preset: string) => {
    setSelectedPreset(preset);
    if (preset !== "Custom") {
      onUpdateCurrency(preset);
      onAddAuditLog("UPDATE_GLOBAL_CURRENCY", `Changement de l'unité monétaire globale vers : ${preset}`);
    } else if (customValue) {
      onUpdateCurrency(customValue);
      onAddAuditLog("UPDATE_GLOBAL_CURRENCY", `Changement de l'unité monétaire globale vers : ${customValue}`);
    }
  };

  const handleCustomCurrencySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customValue.trim()) {
      onUpdateCurrency(customValue.trim());
      onAddAuditLog("UPDATE_GLOBAL_CURRENCY", `Changement de l'unité monétaire globale (Custom) vers : ${customValue.trim()}`);
    }
  };

  // Create user (Organigram - Section 6.3)
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      setErrorMessage("Veuillez renseigner les champs requis.");
      return;
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      role: "UTILISATEUR",
      tenantId: currentTenant.id,
      fonction: newUserFonction.trim() || "Collaborateur",
      roleId: newUserRoleId,
      mfaEnabled: false,
      status: "Active",
      password: newUserPassword
    };

    onUpdateUsers([...users, newUser]);
    onAddAuditLog("CREATE_COMPANY_USER", `Création de l'utilisateur ${newUser.name} (Fonction: ${newUser.fonction})`);
    
    setNewUserName("");
    setNewUserEmail("");
    setNewUserFonction("");
    setShowAddUserForm(false);
    setSuccessMessage(`Utilisateur "${newUser.name}" créé avec succès.`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Create a custom role (Section 6.3)
  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;

    // Default permission grid: read-only
    const defaultPermissions: { [moduleId: string]: Droit } = {};
    const defaultVisibility: { [moduleId: string]: boolean } = {};
    const modules = ["dashboard", "budget", "analytic", "workflows", "ingestion", "ai"];

    modules.forEach(m => {
      defaultPermissions[m] = { create: false, read: true, update: false, delete: false, validate: false, export: false };
      defaultVisibility[m] = true;
    });

    const newRole: Role = {
      id: `role-${Date.now()}`,
      tenantId: currentTenant.id,
      name: newRoleName.trim(),
      description: newRoleDesc.trim() || "Rôle personnalisé",
      modulePermissions: defaultPermissions,
      moduleVisibility: defaultVisibility
    };

    onUpdateRoles([...roles, newRole]);
    setSelectedRoleId(newRole.id);
    onAddAuditLog("CREATE_CUSTOM_ROLE", `Création du rôle personnalisé "${newRole.name}"`);

    setNewRoleName("");
    setNewRoleDesc("");
    setShowAddRoleForm(false);
    setSuccessMessage(`Rôle "${newRole.name}" créé.`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Duplicate custom role (Section 6.3)
  const handleDuplicateRole = (roleToCopy: Role) => {
    const duplicatedRole: Role = {
      ...roleToCopy,
      id: `role-copy-${Date.now()}`,
      name: `Copie de ${roleToCopy.name}`,
      description: `Copie conforme du rôle ${roleToCopy.name}`
    };

    onUpdateRoles([...roles, duplicatedRole]);
    setSelectedRoleId(duplicatedRole.id);
    onAddAuditLog("DUPLICATE_CUSTOM_ROLE", `Duplication du rôle "${roleToCopy.name}" vers "${duplicatedRole.name}"`);
    
    setSuccessMessage(`Rôle "${roleToCopy.name}" dupliqué avec succès.`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Delete custom role (Section 6.3) with safe restriction
  const handleDeleteRole = (roleToDelete: Role) => {
    // Check if the role is used by any user
    const isAssigned = users.some(u => u.roleId === roleToDelete.id);

    if (isAssigned) {
      setErrorMessage(`🔒 Impossible de supprimer ce rôle car il est actuellement attribué à au moins un utilisateur actif de l'organigramme. Reclassez les utilisateurs avant de le supprimer.`);
      setTimeout(() => setErrorMessage(null), 6000);
      return;
    }

    const updated = roles.filter(r => r.id !== roleToDelete.id);
    onUpdateRoles(updated);
    
    // Select another role if possible
    const remaining = updated.filter(r => r.tenantId === currentTenant.id);
    if (remaining.length > 0) {
      setSelectedRoleId(remaining[0].id);
    } else {
      setSelectedRoleId("");
    }

    onAddAuditLog("DELETE_CUSTOM_ROLE", `Suppression du rôle "${roleToDelete.name}"`);
    setSuccessMessage(`Rôle "${roleToDelete.name}" supprimé.`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Update permission matrices (Section 6.3 Matrix)
  const handleCheckboxChange = (moduleId: string, action: keyof Droit, value: boolean) => {
    if (!activeRole) return;

    const updatedRoles = roles.map(r => {
      if (r.id === activeRole.id) {
        return {
          ...r,
          modulePermissions: {
            ...r.modulePermissions,
            [moduleId]: {
              ...r.modulePermissions[moduleId],
              [action]: value
            }
          }
        };
      }
      return r;
    });

    onUpdateRoles(updatedRoles);
    onAddAuditLog("UPDATE_ROLE_PERMISSIONS", `Mise à jour du privilège [${action}] du module [${moduleId}] pour le rôle "${activeRole.name}"`);
  };

  const handleVisibilityToggle = (moduleId: string, value: boolean) => {
    if (!activeRole) return;

    const updatedRoles = roles.map(r => {
      if (r.id === activeRole.id) {
        return {
          ...r,
          moduleVisibility: {
            ...r.moduleVisibility,
            [moduleId]: value
          }
        };
      }
      return r;
    });

    onUpdateRoles(updatedRoles);
    onAddAuditLog("UPDATE_ROLE_VISIBILITY", `Modification de la visibilité du module [${moduleId}] pour le rôle "${activeRole.name}" : ${value ? "Affiché" : "Masqué"}`);
  };

  return (
    <div className="space-y-8 p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600">
            <Settings size={18} />
            <span className="text-[10px] uppercase font-black tracking-widest">Espace Administration Client</span>
          </div>
          <h2 className="text-xl font-black text-[#0F172A] mt-1 uppercase tracking-tight">Habilitations & Organigramme ({currentTenant.name})</h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Gérez les comptes collaborateurs, attribuez les fonctions et configurez la matrice fine des droits d'accès.
          </p>
        </div>
        <div className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
          Schéma : {currentTenant.dbSchema}
        </div>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2">
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-bold flex items-start space-x-2">
          <ShieldAlert size={16} className="text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* ================= LEFT 2 COLS: USERS & ROLES MATRIX ================= */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Section 1: Organigramme des Collaborateurs */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Users className="text-indigo-600" size={18} />
                <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Organigramme Collaborateurs ({currentTenant.name})</h3>
              </div>
              <button
                onClick={() => setShowAddUserForm(!showAddUserForm)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg flex items-center space-x-1.5 cursor-pointer"
              >
                <PlusCircle size={12} />
                <span>Nouveau Collaborateur</span>
              </button>
            </div>

            {showAddUserForm && (
              <form onSubmit={handleCreateUser} className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4 animate-fadeIn">
                <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider block">Ajouter un Collaborateur</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Nom Complet</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Sophie Martin"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Email Pro</label>
                    <input
                      type="email"
                      required
                      placeholder="s.martin@acme.fr"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Fonction (Poste Libre)</label>
                    <input
                      type="text"
                      placeholder="Ex: Responsable Recouvrement"
                      value={newUserFonction}
                      onChange={(e) => setNewUserFonction(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Rôle Porteur de Droits</label>
                    <select
                      value={newUserRoleId}
                      onChange={(e) => setNewUserRoleId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white"
                    >
                      {tenantRoles.map(r => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    Ajouter
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddUserForm(false)}
                    className="bg-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/30">
              {tenantUsers.map(u => {
                const isCurrentSim = u.id === currentUser.id;
                const userRole = roles.find(r => r.id === u.roleId);

                return (
                  <div key={u.id} className={`p-4 flex items-center justify-between flex-wrap gap-4 ${
                    isCurrentSim ? "bg-indigo-50/30 border-l-4 border-indigo-600" : ""
                  }`}>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-xs text-[#0F172A] uppercase">{u.name}</span>
                        {u.role === "ADMIN_ENTREPRISE" && (
                          <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 rounded text-[8px] font-black uppercase">Administrateur</span>
                        )}
                        {isCurrentSim && (
                          <span className="px-1.5 py-0.5 bg-emerald-600 text-white rounded text-[8px] font-black uppercase">Actif</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">{u.email}</p>
                      <div className="flex items-center space-x-3 mt-2 text-[9px] text-slate-500 font-mono">
                        <span className="font-black text-indigo-600 uppercase">Fonction: {u.fonction || "Poste non défini"}</span>
                        <span>•</span>
                        <span className="font-bold">Rôle Porté: {userRole ? userRole.name : u.role === "ADMIN_ENTREPRISE" ? "Administrateur Racine" : "Aucun"}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleToggleMFA(u)}
                        disabled={mfaLoadingUserId === u.id}
                        className={`text-[9px] px-2.5 py-1.5 rounded-lg font-black uppercase tracking-wider transition-colors flex items-center space-x-1 border cursor-pointer ${
                          u.mfaEnabled 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        <Shield size={10} />
                        <span>{u.mfaEnabled ? "MFA Actif" : "MFA Inactif"}</span>
                      </button>

                      {!isCurrentSim && (
                        <button
                          onClick={() => handleSwitchUserSimulated(u)}
                          className="bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider cursor-pointer shadow-xs"
                        >
                          Incarner
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Habilitations / Matrice des Droits et Visibilité */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-2">
                <Sliders className="text-indigo-600" size={18} />
                <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Création & Matrice des Rôles</h3>
              </div>
              
              <button
                onClick={() => setShowAddRoleForm(!showAddRoleForm)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg flex items-center space-x-1 cursor-pointer"
              >
                <PlusCircle size={12} />
                <span>Nouveau Rôle</span>
              </button>
            </div>

            {showAddRoleForm && (
              <form onSubmit={handleCreateRole} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 animate-fadeIn">
                <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider block">Nouveau Rôle d'Habilitation</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Nom du rôle (Ex: Responsable Recouvrement)"
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Description courte"
                    value={newRoleDesc}
                    onChange={(e) => setNewRoleDesc(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900"
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <button type="submit" className="bg-indigo-600 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer">
                    Créer le rôle
                  </button>
                  <button type="button" onClick={() => setShowAddRoleForm(false)} className="bg-slate-200 text-slate-700 text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer">
                    Annuler
                  </button>
                </div>
              </form>
            )}

            {/* Custom Roles List Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-slate-150">
              {tenantRoles.map(r => (
                <button
                  key={r.id}
                  onClick={() => setSelectedRoleId(r.id)}
                  className={`px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                    selectedRoleId === r.id
                      ? "bg-indigo-600 text-white font-black"
                      : "bg-slate-50 border border-slate-200 text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {r.name}
                </button>
              ))}
            </div>

            {activeRole ? (
              <div className="space-y-6 animate-fadeIn">
                {/* Active Role Control Board */}
                <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-150 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] text-xs uppercase">{activeRole.name}</h4>
                    <p className="text-[10px] text-slate-400 font-bold mt-1 leading-normal">{activeRole.description || "Aucune description fournie."}</p>
                  </div>
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      onClick={() => handleDuplicateRole(activeRole)}
                      className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 p-2 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 shadow-xs cursor-pointer"
                      title="Dupliquer le rôle"
                    >
                      <Copy size={11} />
                      <span className="hidden sm:inline">Dupliquer</span>
                    </button>
                    <button
                      onClick={() => handleDeleteRole(activeRole)}
                      className="bg-white hover:bg-rose-50 border border-slate-200 text-rose-700 hover:border-rose-200 p-2 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 shadow-xs cursor-pointer"
                      title="Supprimer le rôle"
                    >
                      <Trash2 size={11} />
                      <span className="hidden sm:inline">Supprimer</span>
                    </button>
                  </div>
                </div>

                {/* Grid Matrix Dashboard */}
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-3">
                    Matrice d'Habilitations : Modules & Actions autorisés
                  </label>
                  
                  <div className="overflow-x-auto border border-slate-150 rounded-2xl">
                    <table className="w-full text-left border-collapse text-xs font-bold text-slate-700">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                          <th className="px-4 py-3">Module de l'App</th>
                          <th className="px-3 py-3 text-center">Créer (C)</th>
                          <th className="px-3 py-3 text-center">Lire (R)</th>
                          <th className="px-3 py-3 text-center">Modifier (U)</th>
                          <th className="px-3 py-3 text-center">Supprimer (D)</th>
                          <th className="px-3 py-3 text-center">Valider (V)</th>
                          <th className="px-3 py-3 text-center">Exporter (E)</th>
                          <th className="px-4 py-3 text-right">Affichage Sidebar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[
                          { id: "dashboard", label: "Dashboard Analytique" },
                          { id: "budget", label: "Gestion Budgétaire" },
                          { id: "analytic", label: "Comptabilité Analytique" },
                          { id: "workflows", label: "Suivi de Clôture" },
                          { id: "ingestion", label: "Collecte & Saisie" },
                          { id: "ai", label: "Copilote IA & Projections" },
                        ].map(mod => {
                          const perms = activeRole.modulePermissions[mod.id] || { create: false, read: false, update: false, delete: false, validate: false, export: false };
                          const isVisible = activeRole.moduleVisibility[mod.id] !== false;

                          return (
                            <tr key={mod.id} className={`hover:bg-slate-50/50 transition-colors ${!isVisible ? "opacity-40" : ""}`}>
                              <td className="px-4 py-3 text-[#0F172A] font-extrabold uppercase text-[10px] tracking-wide">
                                {mod.label}
                              </td>
                              
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perms.create}
                                  onChange={(e) => handleCheckboxChange(mod.id, "create", e.target.checked)}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perms.read}
                                  onChange={(e) => handleCheckboxChange(mod.id, "read", e.target.checked)}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perms.update}
                                  onChange={(e) => handleCheckboxChange(mod.id, "update", e.target.checked)}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perms.delete}
                                  onChange={(e) => handleCheckboxChange(mod.id, "delete", e.target.checked)}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perms.validate}
                                  onChange={(e) => handleCheckboxChange(mod.id, "validate", e.target.checked)}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perms.export}
                                  onChange={(e) => handleCheckboxChange(mod.id, "export", e.target.checked)}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                              </td>

                              <td className="px-4 py-3 text-right">
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isVisible}
                                    onChange={(e) => handleVisibilityToggle(mod.id, e.target.checked)}
                                    className="sr-only peer"
                                  />
                                  <div className="w-7 h-4 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600" />
                                </label>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            ) : (
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wide">Aucun rôle disponible. Veuillez créer un premier rôle pour configurer les habilitations.</p>
            )}

          </div>

        </div>

        {/* ================= RIGHT 1 COL: CONFIGURATIONS GLOBALES ================= */}
        <div className="space-y-6">
          
          {/* Paramétrage global de la Devise (SaaS Multi-tenant) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-2">
              <Coins className="text-indigo-600" size={18} />
              <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Unité Monétaire Globale</h3>
            </div>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Configurez l'unité monétaire globale appliquée à l'ensemble des modules d'analyse, de saisie et de reporting pour tous les tenants de la plateforme.
            </p>

            {isSuperAdmin ? (
              <div className="space-y-3">
                <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider">Choix de la devise</label>
                <div className="grid grid-cols-4 gap-2">
                  {knownCurrencies.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleCurrencyChange(preset)}
                      className={`py-2 text-xs font-black rounded border transition-colors cursor-pointer ${
                        selectedPreset === preset
                          ? "bg-indigo-600 border-indigo-600 text-white"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                
                <button
                  type="button"
                  onClick={() => handleCurrencyChange("Custom")}
                  className={`w-full py-2 text-xs font-black rounded border transition-colors cursor-pointer block text-center ${
                    selectedPreset === "Custom"
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Autre devise personnalisée
                </button>

                {selectedPreset === "Custom" && (
                  <form onSubmit={handleCustomCurrencySubmit} className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Ex: MAD, DZD, CAD..."
                      value={customValue}
                      onChange={(e) => {
                        setCustomValue(e.target.value);
                        onUpdateCurrency(e.target.value);
                      }}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded font-bold text-[#0F172A] focus:outline-hidden"
                    />
                    <button
                      type="submit"
                      className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer"
                    >
                      OK
                    </button>
                  </form>
                )}
                
                <span className="text-[9px] bg-indigo-50 text-indigo-700 font-bold px-2 py-1 rounded border border-indigo-200 inline-block uppercase tracking-wide">
                  Rôle : Super-Administrateur Autorisateur
                </span>
              </div>
            ) : (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Configuration en vigueur :</p>
                <p className="font-mono text-xs text-[#0F172A] font-black">{currency} (Valeur par défaut)</p>
                <p className="text-[9px] text-rose-600 font-bold leading-relaxed uppercase tracking-wider mt-2">
                  🔒 Modification réservée aux Super-Administrateurs ou Associés de Cabinet.
                </p>
              </div>
            )}
          </div>

          {/* Encryption keys */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-2">
              <Lock className="text-indigo-600" size={18} />
              <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Chiffrement AES-256 Dédié</h3>
            </div>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Pour garantir la stricte étanchéité de vos données financières B2B, CGSuite attribue une clé d'encrypion unique à votre schéma logique PostgreSQL : <span className="font-mono text-indigo-600 font-black">{currentTenant.dbSchema}</span>.
            </p>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[10px] text-slate-500 relative overflow-hidden">
              <p className="font-black text-slate-700 uppercase tracking-wide mb-2">Détails de chiffrement :</p>
              <p className="font-bold">Algorithme : AES-GCM-256</p>
              <div className="mt-3 flex items-center justify-between font-bold">
                <span>Clé de chiffrement :</span>
                <button 
                  onClick={() => setShowKey(!showKey)}
                  className="text-indigo-600 hover:underline flex items-center space-x-1 cursor-pointer font-black uppercase tracking-wider text-[9px]"
                >
                  {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  <span>{showKey ? "Masquer" : "Afficher"}</span>
                </button>
              </div>
              {showKey ? (
                <p className="mt-2 font-black text-amber-800 bg-amber-50 p-2 rounded border border-amber-200 break-all">{mockEncryptionKey}</p>
              ) : (
                <p className="mt-2 font-black tracking-widest text-[#0F172A]">••••••••••••••••••••••••••••••••••••</p>
              )}
            </div>
          </div>

          {/* GDPR Context */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3 text-xs text-slate-500 leading-relaxed font-medium">
            <h4 className="font-black text-[#0F172A] text-xs uppercase tracking-wide flex items-center">
              <CheckCircle2 size={15} className="mr-1.5 text-indigo-600" />
              Conformité RGPD Européenne
            </h4>
            <p>
              Toutes les données sont hébergées au sein d'infrastructures hautement certifiées (ISO 27001, HDS, SecNumCloud) avec option de résidence exclusive des données financières en France ou en Europe.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
