import React, { useState, useEffect } from "react";
import { Tenant, User, Role, Droit, ServiceType } from "../types";
import { 
  Shield, Key, Users, Eye, EyeOff, Lock, CheckCircle2, 
  HelpCircle, AlertCircle, RefreshCw, Coins, Settings, 
  PlusCircle, Copy, Trash2, ShieldAlert, Sparkles, Sliders, Edit,
  Database, Download, Upload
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
  services: string[];
  onUpdateServices: (services: string[]) => void;
  selectedYear: number;
  onUpdateYear: (year: number) => void;
  selectedMonth: string;
  onUpdateMonth: (month: string) => void;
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
  onUpdateCurrency,
  services,
  onUpdateServices,
  selectedYear,
  onUpdateYear,
  selectedMonth,
  onUpdateMonth
}: AdminPanelProps) {
  // MFA simulation loader
  const [mfaLoadingUserId, setMfaLoadingUserId] = useState<string | null>(null);

  // Sub tab for Section 1 (Collaborateurs vs Organigramme vs Services vs Templates vs Persistance)
  const [adminActiveTab, setAdminActiveTab] = useState<"collaborateurs" | "organigramme" | "services" | "templates" | "persistance">("collaborateurs");

  const downloadTemplate = (type: "saisie_csv" | "saisie_excel" | "ocr_csv" | "ocr_excel") => {
    let filename = "";
    let csvContent = "";

    if (type === "saisie_csv" || type === "saisie_excel") {
      filename = type === "saisie_csv" ? "gabarit_saisie_native.csv" : "gabarit_saisie_native_excel.csv";
      csvContent = "Code Compte;Libelle Compte;Montant Annuel;Service;Janvier;Fevrier;Mars;Avril;Mai;Juin;Juillet;Aout;Septembre;Octobre;Novembre;Decembre;Commentaire\r\n" +
        "601100;Achats matieres premieres;12000000;Production;1000000;1000000;1000000;1000000;1000000;1000000;1000000;1000000;1000000;1000000;1000000;1000000;Approvisionnement farine bio\r\n" +
        "701100;Ventes Farine Bio;48000000;Commercial;4000000;4000000;4000000;4000000;4000000;4000000;4000000;4000000;4000000;4000000;4000000;4000000;Contrat distributeurs nationaux\r\n" +
        "627800;Charges de services bancaires;600000;Finance;50000;50000;50000;50000;50000;50000;50000;50000;50000;50000;50000;50000;Frais tenus de comptes\r\n";
    } else {
      filename = type === "ocr_csv" ? "gabarit_factures_ocr.csv" : "gabarit_factures_ocr_excel.csv";
      csvContent = "Date Facture;Numero Facture;Fournisseur;Code Compte;Service;Montant HT;TVA;Montant TTC;Statut;Description\r\n" +
        "2026-06-12;FA-2026-89;FARINE BIO SA;601100;Production;185000;37000;222000;Valide;Achat sac de ble malt\r\n" +
        "2026-06-14;EDF-9092821;EDF FRANCE;606100;DSI;12000;2400;14400;En attente;Facture electricite serveur\r\n" +
        "2026-06-15;TEL-O2026;ORANGE PRO;626100;RH;4500;900;5400;Valide;Abonnements mobiles equipe commerciale\r\n";
    }

    // Trigger download with UTF-8 BOM
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onAddAuditLog("DOWNLOAD_TEMPLATE", `Téléchargement du gabarit : ${filename}`);
  };

  // Departments configuration with codes, descriptions, and custom jobs/postes
  const [departments, setDepartments] = useState<any[]>([]);

  // Synchronize departments when tenant changes or on mount
  useEffect(() => {
    const storageKey = `cgsuite_departments_${currentTenant.id}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setDepartments(JSON.parse(saved));
        return;
      } catch (e) {
        console.error(e);
      }
    }
    const initialDepts = [
      {
        id: "dept-fin",
        name: "Finance",
        code: "FIN",
        description: "Clôture des comptes, élaboration des budgets, calcul de l'EBITDA et ABC Costing.",
        color: "indigo",
        postes: ["Directeur Financier", "Contrôleur de Gestion"]
      },
      {
        id: "dept-ops",
        name: "Production",
        code: "OPS",
        description: "Supervision de l'activité du fournil, suivi de la productivité et affectation des charges directes.",
        color: "amber",
        postes: ["Directeur des Opérations", "Responsable de Production"]
      },
      {
        id: "dept-com",
        name: "Commercial",
        code: "COM",
        description: "Pilotage du chiffre d'affaires, relation client, DSO et suivi des volumes de ventes.",
        color: "emerald",
        postes: ["Directeur Commercial"]
      },
      {
        id: "dept-scm",
        name: "Achats",
        code: "SCM",
        description: "Négociations fournisseurs, suivi DPO, flux logistiques d'intrants et de matières premières.",
        color: "blue",
        postes: ["Responsable Logistique & Achats"]
      },
      {
        id: "dept-rh",
        name: "RH",
        code: "RH",
        description: "Gestion administrative du personnel, recrutement, élaboration des grilles de salaire et de la paie.",
        color: "purple",
        postes: ["Responsable Ressources Humaines"]
      },
      {
        id: "dept-dsi",
        name: "DSI",
        code: "DSI",
        description: "Supervision de l'infrastructure informatique, support technique et sécurité des données.",
        color: "teal",
        postes: ["Directeur des Systèmes d'Information"]
      },
      {
        id: "dept-mkt",
        name: "Marketing",
        code: "MKT",
        description: "Stratégie de communication, gestion de la marque, réseaux sociaux et campagnes d'acquisition.",
        color: "pink",
        postes: ["Responsable Marketing"]
      }
    ];
    localStorage.setItem(storageKey, JSON.stringify(initialDepts));
    setDepartments(initialDepts);
  }, [currentTenant.id]);

  const saveDepartmentsToLocalStorage = (updatedDepts: any[]) => {
    setDepartments(updatedDepts);
    const storageKey = `cgsuite_departments_${currentTenant.id}`;
    localStorage.setItem(storageKey, JSON.stringify(updatedDepts));
  };

  // Company general settings
  const [companyLang, setCompanyLang] = useState<string>("Français");
  const [companyTimezone, setCompanyTimezone] = useState<string>("Paris (UTC+1)");
  const [fiscalYear, setFiscalYear] = useState<string>("01/01 au 31/12");

  // Encryption key
  const [showKey, setShowKey] = useState(false);
  const mockEncryptionKey = `aes_256_key_${currentTenant.dbSchema}_secure_prod`;

  // Filter users of this tenant
  const tenantUsers = users.filter(u => u.tenantId === currentTenant.id);
  const tenantRoles = roles.filter(r => r.tenantId === currentTenant.id);

  // Currency select helper state
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN" || currentUser.role === "ADMIN_ENTREPRISE"; // Allow tenant admin to edit local currency as requested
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
  const [newUserService, setNewUserService] = useState(services[0] || "Production");
  const [newUserRoleId, setNewUserRoleId] = useState(tenantRoles[0]?.id || "");

  // Informational job titles lists for Organigramme
  const [informationalPostes, setInformationalPostes] = useState<string[]>([
    "Directeur Général",
    "Directeur Financier",
    "Contrôleur de Gestion",
    "Directeur des Opérations",
    "Responsable de Production",
    "Directeur Commercial",
    "Responsable Logistique & Achats"
  ]);
  const [newPosteTitle, setNewPosteTitle] = useState("");

  const [showAddRoleForm, setShowAddRoleForm] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  // States for dynamic Services CRUD
  const [newServiceName, setNewServiceName] = useState("");
  const [editingServiceName, setEditingServiceName] = useState<string | null>(null);
  const [editServiceNameInput, setEditServiceNameInput] = useState("");

  // Services CRUD Helpers
  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim()) return;
    const name = newServiceName.trim();
    if (services.includes(name)) {
      setErrorMessage("❌ Ce service existe déjà.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }

    const updatedServices = [...services, name];
    onUpdateServices(updatedServices);
    
    // Also create a department config block if it doesn't exist
    const newDept = {
      id: `dept-${Date.now()}`,
      name: name,
      code: name.substring(0, 3).toUpperCase(),
      description: `Département ${name} nouvellement créé.`,
      color: "purple",
      postes: ["Responsable " + name]
    };
    saveDepartmentsToLocalStorage([...departments, newDept]);

    onAddAuditLog("CREATE_COMPANY_SERVICE", `Création du service "${name}"`);
    setNewServiceName("");
    setSuccessMessage(`Service "${name}" créé avec succès.`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleRenameService = (oldName: string) => {
    if (!editServiceNameInput.trim()) return;
    const newName = editServiceNameInput.trim();
    if (newName === oldName) {
      setEditingServiceName(null);
      return;
    }
    if (services.includes(newName)) {
      setErrorMessage("❌ Un service porte déjà ce nom.");
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }

    // Update services list
    const updatedServices = services.map(s => s === oldName ? newName : s);
    onUpdateServices(updatedServices);

    // Update any users assigned to this service
    const updatedUsers = users.map(u => u.service === oldName ? { ...u, service: newName } : u);
    onUpdateUsers(updatedUsers);

    // Update departments config
    const updatedDepts = departments.map(d => d.name === oldName ? { ...d, name: newName } : d);
    saveDepartmentsToLocalStorage(updatedDepts);

    onAddAuditLog("RENAME_COMPANY_SERVICE", `Renommage du service "${oldName}" en "${newName}"`);
    setEditingServiceName(null);
    setEditServiceNameInput("");
    setSuccessMessage(`Service "${oldName}" renommé en "${newName}".`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleDeleteService = (serviceName: string) => {
    // Check if users are assigned to this service
    const assignedUsers = tenantUsers.filter(u => u.service === serviceName);
    if (assignedUsers.length > 0) {
      setErrorMessage(`🔒 Impossible de supprimer "${serviceName}" : ${assignedUsers.length} collaborateur(s) y sont encore affectés. Veuillez les réaffecter d'abord.`);
      setTimeout(() => setErrorMessage(null), 6000);
      return;
    }

    if (confirm(`Êtes-vous sûr de vouloir supprimer le service "${serviceName}" ?`)) {
      const updatedServices = services.filter(s => s !== serviceName);
      onUpdateServices(updatedServices);

      // Also clean up department config
      const updatedDepts = departments.filter(d => d.name !== serviceName);
      saveDepartmentsToLocalStorage(updatedDepts);

      onAddAuditLog("DELETE_COMPANY_SERVICE", `Suppression du service "${serviceName}"`);
      setSuccessMessage(`Service "${serviceName}" supprimé.`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Edit mode for existing collaborator (User CRUD: Update)
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserPassword, setEditUserPassword] = useState("");
  const [editUserFonction, setEditUserFonction] = useState("");
  const [editUserService, setEditUserService] = useState("");
  const [editUserRoleId, setEditUserRoleId] = useState("");

  // Edit mode for Role (Role CRUD: Update)
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [editRoleName, setEditRoleName] = useState("");
  const [editRoleDesc, setEditRoleDesc] = useState("");

  // Password check for user switching
  const [switchingUser, setSwitchingUser] = useState<User | null>(null);
  const [switchPasswordInput, setSwitchPasswordInput] = useState("");
  const [switchError, setSwitchError] = useState("");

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

  // Collaborator editing helper functions (User CRUD)
  const startEditUser = (u: User) => {
    setEditingUserId(u.id);
    setEditUserName(u.name);
    setEditUserEmail(u.email);
    setEditUserPassword(u.password || "password");
    setEditUserFonction(u.fonction || "");
    setEditUserService(u.service || services[0] || "Production");
    setEditUserRoleId(u.roleId || "");
  };

  const handleSaveUserEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUserName.trim() || !editUserEmail.trim()) {
      setErrorMessage("Veuillez renseigner le nom complet et l'email.");
      return;
    }

    const updated = users.map(u => {
      if (u.id === editingUserId) {
        return {
          ...u,
          name: editUserName.trim(),
          email: editUserEmail.trim(),
          password: editUserPassword,
          fonction: editUserFonction.trim() || "Collaborateur",
          service: editUserService,
          roleId: editUserRoleId
        };
      }
      return u;
    });

    onUpdateUsers(updated);
    onAddAuditLog("UPDATE_COMPANY_USER", `Modification du collaborateur "${editUserName}"`);
    setEditingUserId(null);
    setSuccessMessage(`Collaborateur "${editUserName}" mis à jour.`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleDeleteUser = (u: User) => {
    if (confirm(`Êtes-vous certain de vouloir supprimer définitivement le collaborateur "${u.name}" ?`)) {
      const updated = users.filter(usr => usr.id !== u.id);
      onUpdateUsers(updated);
      onAddAuditLog("DELETE_COMPANY_USER", `Suppression du collaborateur "${u.name}"`);
      setSuccessMessage(`Collaborateur "${u.name}" supprimé.`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  // Role editing helper functions (Role CRUD)
  const startEditRole = (role: Role) => {
    setEditingRole(role);
    setEditRoleName(role.name);
    setEditRoleDesc(role.description || "");
  };

  const handleSaveRoleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRoleName.trim()) return;

    const updated = roles.map(r => {
      if (r.id === editingRole?.id) {
        return {
          ...r,
          name: editRoleName.trim(),
          description: editRoleDesc.trim()
        };
      }
      return r;
    });

    onUpdateRoles(updated);
    onAddAuditLog("UPDATE_CUSTOM_ROLE_INFO", `Renommage du rôle "${editingRole?.name}" en "${editRoleName.trim()}"`);
    setEditingRole(null);
    setSuccessMessage(`Rôle "${editRoleName}" mis à jour.`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleConfirmSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!switchingUser) return;
    
    if (switchPasswordInput === switchingUser.password) {
      handleSwitchUserSimulated(switchingUser);
      setSwitchingUser(null);
      setSwitchPasswordInput("");
      setSwitchError("");
    } else {
      setSwitchError("❌ Mot de passe incorrect pour " + switchingUser.name);
    }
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
      service: newUserService,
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
        <div className="lg:col-span-2 space-y-6">
          
          {/* Section 1: Organigramme des Collaborateurs */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            
            {/* Dual Mode Subtabs */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <button
                  type="button"
                  onClick={() => setAdminActiveTab("collaborateurs")}
                  className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
                    adminActiveTab === "collaborateurs"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-400 hover:text-slate-900"
                  }`}
                >
                  Liste des Collaborateurs
                </button>
                <button
                  type="button"
                  onClick={() => setAdminActiveTab("organigramme")}
                  className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
                    adminActiveTab === "organigramme"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-400 hover:text-slate-900"
                  }`}
                >
                  Visualisation Organigramme
                </button>
                <button
                  type="button"
                  onClick={() => setAdminActiveTab("services")}
                  className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
                    adminActiveTab === "services"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-400 hover:text-slate-900"
                  }`}
                >
                  Gestion des Services
                </button>
                <button
                  type="button"
                  onClick={() => setAdminActiveTab("templates")}
                  className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
                    adminActiveTab === "templates"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-400 hover:text-slate-900"
                  }`}
                >
                  Gabarits d'Importation
                </button>
                <button
                  type="button"
                  onClick={() => setAdminActiveTab("persistance")}
                  className={`pb-2 text-xs font-black uppercase tracking-[0.15em] border-b-2 transition-all cursor-pointer ${
                    adminActiveTab === "persistance"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-400 hover:text-slate-900"
                  }`}
                >
                  Persistance & Sauvegardes
                </button>
              </div>

              {adminActiveTab === "collaborateurs" && (
                <button
                  type="button"
                  onClick={() => setShowAddUserForm(!showAddUserForm)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-2 rounded-lg flex items-center space-x-1.5 cursor-pointer shadow-xs shrink-0 self-start lg:self-center"
                >
                  <PlusCircle size={12} />
                  <span>Nouveau Collaborateur</span>
                </button>
              )}
            </div>

            {/* MODE 1: STANDARD COLLABORATEURS LIST & CRUD FORM */}
            {adminActiveTab === "collaborateurs" && (
              <div className="space-y-4">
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
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950"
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
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Intitulé de Poste (Informatif)</label>
                        <select
                          value={newUserFonction}
                          onChange={(e) => setNewUserFonction(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950"
                        >
                          <option value="">-- Choisir un poste --</option>
                          {informationalPostes.map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Service d'affectation</label>
                        <select
                          value={newUserService}
                          onChange={(e) => setNewUserService(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950"
                        >
                          {services.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Rôle Porteur de Droits</label>
                        <select
                          value={newUserRoleId}
                          onChange={(e) => setNewUserRoleId(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950"
                        >
                          {tenantRoles.map(r => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Mot de passe initial</label>
                        <input
                          type="password"
                          required
                          placeholder="Attribuer un mot de passe"
                          value={newUserPassword}
                          onChange={(e) => setNewUserPassword(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950"
                        />
                      </div>
                      <div className="flex items-end text-[10px] text-slate-400 font-medium">
                        Le collaborateur pourra modifier son mot de passe lors de sa session.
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

                    if (editingUserId === u.id) {
                      return (
                        <form onSubmit={handleSaveUserEdit} key={u.id} className="p-4 bg-indigo-50/50 border-l-4 border-indigo-600 space-y-3 animate-fadeIn">
                          <div className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">Modifier le Collaborateur</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Nom Complet</label>
                              <input
                                type="text"
                                required
                                value={editUserName}
                                onChange={(e) => setEditUserName(e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Email Pro</label>
                              <input
                                type="email"
                                required
                                value={editUserEmail}
                                onChange={(e) => setEditUserEmail(e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Intitulé de Poste (Informatif)</label>
                              <select
                                value={editUserFonction}
                                onChange={(e) => setEditUserFonction(e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                              >
                                <option value="">-- Choisir un poste --</option>
                                {informationalPostes.map(p => (
                                  <option key={p} value={p}>{p}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Service / Département</label>
                              <select
                                value={editUserService}
                                onChange={(e) => setEditUserService(e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                              >
                                {services.map(s => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Mot de passe</label>
                              <input
                                type="text"
                                required
                                value={editUserPassword}
                                onChange={(e) => setEditUserPassword(e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Rôle Porteur</label>
                              {u.role === "ADMIN_ENTREPRISE" ? (
                                <span className="block px-2 py-1 text-xs font-bold text-slate-500 bg-slate-100 rounded">Administrateur (Fixe)</span>
                              ) : (
                                <select
                                  value={editUserRoleId}
                                  onChange={(e) => setEditUserRoleId(e.target.value)}
                                  className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                                >
                                  {tenantRoles.map(role => (
                                    <option key={role.id} value={role.id}>{role.name}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="submit"
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded cursor-pointer"
                            >
                              Enregistrer
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUserId(null)}
                              className="bg-slate-200 text-slate-700 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                        </form>
                      );
                    }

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
                            type="button"
                            onClick={() => startEditUser(u)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Modifier le collaborateur"
                          >
                            <Edit size={12} />
                          </button>

                          {u.role !== "ADMIN_ENTREPRISE" && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="Supprimer le collaborateur"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}

                          <button
                            type="button"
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
                              type="button"
                              onClick={() => setSwitchingUser(u)}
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
            )}

            {/* MODE 2: VISUAL ORGANIGRAMME TREE & POSTES EDITOR */}
            {adminActiveTab === "organigramme" && (
              <div className="space-y-8 animate-fadeIn">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                  <h4 className="text-xs font-black uppercase text-[#0F172A]">Organigramme dynamique de {currentTenant.name}</h4>
                  <p className="text-[11px] text-slate-500 leading-normal font-medium">
                    Cartographie hiérarchique interactive. Les collaborateurs sont affectés dynamiquement. Vous pouvez ajouter/supprimer des postes, définir les codes et missions de chaque département, et assigner des collaborateurs en un clic.
                  </p>
                </div>

                {/* The hierarchical visual tree structure */}
                <div className="space-y-8 flex flex-col items-center">
                  
                  {/* ROOT NODE: DIRECTION GENERALE */}
                  <div className="flex flex-col items-center relative pb-6 w-full max-w-md">
                    <div className="bg-indigo-900 text-white border-2 border-indigo-950 p-4 rounded-2xl shadow-md text-center w-full relative z-10 space-y-3">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-wider bg-indigo-700/60 text-indigo-100 px-2.5 py-0.5 rounded-full">Présidence & Direction Générale</span>
                        <h5 className="font-extrabold text-sm uppercase mt-1">Directeur Général</h5>
                      </div>
                      <div className="border-t border-indigo-800/60 pt-2 space-y-2">
                        {tenantUsers.filter(u => u.fonction === "Directeur Général").length > 0 ? (
                          tenantUsers.filter(u => u.fonction === "Directeur Général").map(u => (
                            <div key={u.id} className="text-xs font-bold text-indigo-100 bg-indigo-950/40 p-1.5 rounded-lg flex items-center justify-between gap-2">
                              <span>{u.name} ({u.email})</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = users.map(usr => usr.id === u.id ? { ...usr, fonction: "Collaborateur" } : usr);
                                  onUpdateUsers(updated);
                                  onAddAuditLog("UNASSIGN_DG", `Retrait de ${u.name} du poste de Directeur Général`);
                                }}
                                className="text-[9px] text-indigo-300 hover:text-white font-bold"
                              >
                                Retirer
                              </button>
                            </div>
                          ))
                        ) : (
                          <span className="text-[10px] text-indigo-200 italic font-medium block">Poste vacant</span>
                        )}

                        <div className="pt-1">
                          <select
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) return;
                              const updated = users.map(u => u.id === val ? { ...u, fonction: "Directeur Général" } : u);
                              onUpdateUsers(updated);
                              onAddAuditLog("ASSIGN_DG", `Nomination du nouveau Directeur Général`);
                              e.target.value = "";
                            }}
                            className="w-full text-[10px] font-bold border border-indigo-800 rounded px-2 py-1 bg-indigo-950 text-indigo-100 focus:outline-hidden"
                          >
                            <option value="">+ Nommer un Directeur Général...</option>
                            {tenantUsers
                              .filter(u => u.fonction !== "Directeur Général")
                              .map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                              ))}
                          </select>
                        </div>
                      </div>
                    </div>
                    {/* Vertical connecting line */}
                    <div className="absolute bottom-0 w-0.5 h-8 bg-slate-300" />
                  </div>

                  {/* LEVEL 2: DEPARTMENTS GRID (Drawn dynamically from services) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full relative">
                    
                    {services.map((serviceName) => {
                      let dept = departments.find(d => d.name === serviceName);
                      if (!dept) {
                        dept = {
                          id: `dept-gen-${Date.now()}`,
                          name: serviceName,
                          code: serviceName.substring(0, 3).toUpperCase(),
                          description: `Département de ${serviceName}`,
                          color: "indigo",
                          postes: ["Responsable " + serviceName]
                        };
                      }

                      const deptUsers = tenantUsers.filter(u => u.service === serviceName);

                      const colorMap: {[key: string]: { bg: string, text: string, border: string, badgeBg: string }} = {
                        indigo: { bg: "bg-indigo-50/40", text: "text-indigo-700", border: "border-indigo-200", badgeBg: "bg-indigo-100" },
                        amber: { bg: "bg-amber-50/40", text: "text-amber-700", border: "border-amber-200", badgeBg: "bg-amber-100" },
                        emerald: { bg: "bg-emerald-50/40", text: "text-emerald-700", border: "border-emerald-200", badgeBg: "bg-emerald-100" },
                        blue: { bg: "bg-blue-50/40", text: "text-blue-700", border: "border-blue-200", badgeBg: "bg-blue-100" },
                        purple: { bg: "bg-purple-50/40", text: "text-purple-700", border: "border-purple-200", badgeBg: "bg-purple-100" },
                        teal: { bg: "bg-teal-50/40", text: "text-teal-700", border: "border-teal-200", badgeBg: "bg-teal-100" },
                        pink: { bg: "bg-pink-50/40", text: "text-pink-700", border: "border-pink-200", badgeBg: "bg-pink-100" }
                      };
                      const colorClasses = colorMap[dept.color] || colorMap.indigo;

                      return (
                        <div key={dept.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 relative flex flex-col justify-between">
                          <div>
                            {/* Card Header */}
                            <div className="flex items-center justify-between">
                              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${colorClasses.text} ${colorClasses.badgeBg}`}>
                                {dept.name}
                              </span>
                              <span className="text-[9px] font-mono text-slate-400 font-bold">
                                CODE: {dept.code}
                              </span>
                            </div>

                            {/* Editable properties area */}
                            <p className="text-[10px] text-slate-500 font-medium mt-2 leading-relaxed">
                              {dept.description}
                            </p>

                            {/* Job list (Postes) inside this service */}
                            <div className="mt-4 space-y-3">
                              {dept.postes.map((posteName: string) => {
                                const assignedUsers = deptUsers.filter(u => u.fonction === posteName);

                                return (
                                  <div key={posteName} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 block">
                                        Poste: {posteName}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (confirm(`Retirer le poste "${posteName}" de ce département ?`)) {
                                            const updatedPostes = dept.postes.filter((p: string) => p !== posteName);
                                            const updatedDepts = departments.map((d: any) => d.name === serviceName ? { ...d, postes: updatedPostes } : d);
                                            saveDepartmentsToLocalStorage(updatedDepts);
                                            onAddAuditLog("REMOVE_ORGANIGRAMME_POSTE", `Retrait du poste "${posteName}" du service "${serviceName}"`);
                                          }
                                        }}
                                        className="text-[9px] text-slate-400 hover:text-rose-600 font-bold"
                                        title="Supprimer ce poste"
                                      >
                                        &times;
                                      </button>
                                    </div>

                                    {/* Assigned collaborators list */}
                                    <div className="space-y-1">
                                      {assignedUsers.length > 0 ? (
                                        assignedUsers.map(usr => (
                                          <div key={usr.id} className="flex items-center justify-between bg-white px-2 py-1 rounded-md border border-slate-100">
                                            <span className="text-xs font-bold text-slate-800">{usr.name}</span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const updated = users.map(u => u.id === usr.id ? { ...u, fonction: "Collaborateur" } : u);
                                                onUpdateUsers(updated);
                                                onAddAuditLog("UNASSIGN_POSTE_USER", `Retrait de ${usr.name} du poste "${posteName}"`);
                                              }}
                                              className="text-[9px] text-slate-400 hover:text-slate-600 font-medium"
                                            >
                                              Retirer
                                            </button>
                                          </div>
                                        ))
                                      ) : (
                                        <div className="text-[9px] text-slate-400 italic">Aucun collaborateur assigné</div>
                                      )}
                                    </div>

                                    {/* Quick assignment dropdown */}
                                    <div className="pt-1">
                                      <select
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          if (!val) return;
                                          const updated = users.map(u => u.id === val ? { ...u, fonction: posteName } : u);
                                          onUpdateUsers(updated);
                                          onAddAuditLog("ASSIGN_POSTE_USER", `Affectation du poste "${posteName}" à l'utilisateur`);
                                          e.target.value = "";
                                        }}
                                        className="w-full text-[9px] font-bold border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-700 focus:outline-hidden"
                                      >
                                        <option value="">+ Assigner un collaborateur...</option>
                                        {deptUsers
                                          .filter(u => u.fonction !== posteName)
                                          .map(u => (
                                            <option key={u.id} value={u.id}>{u.name} (Actuel: {u.fonction || 'aucun'})</option>
                                          ))}
                                      </select>
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Add custom poste to this department inline */}
                              <div className="pt-2">
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const formEl = e.currentTarget;
                                    const input = formEl.elements.namedItem("newPosteInput") as HTMLInputElement;
                                    const val = input?.value?.trim();
                                    if (!val) return;
                                    if (dept.postes.includes(val)) {
                                      alert("Ce poste existe déjà dans ce département.");
                                      return;
                                    }
                                    const updatedPostes = [...dept.postes, val];
                                    const updatedDepts = departments.map((d: any) => d.name === serviceName ? { ...d, postes: updatedPostes } : d);
                                    saveDepartmentsToLocalStorage(updatedDepts);
                                    onAddAuditLog("ADD_ORGANIGRAMME_POSTE", `Nouveau poste "${val}" dans le service "${serviceName}"`);
                                    input.value = "";
                                  }}
                                  className="flex gap-1.5"
                                >
                                  <input
                                    name="newPosteInput"
                                    type="text"
                                    placeholder="Ajouter poste..."
                                    className="flex-1 text-[9px] px-2 py-1 border border-slate-200 rounded font-bold bg-white text-slate-900"
                                  />
                                  <button
                                    type="submit"
                                    className="bg-slate-800 hover:bg-slate-700 text-white text-[8px] font-black uppercase tracking-wider px-2 py-1 rounded"
                                  >
                                    +
                                  </button>
                                </form>
                              </div>
                            </div>
                          </div>

                          {/* Collapsible Edit parameters form */}
                          <div className="border-t border-slate-100 pt-3 mt-2">
                            <details className="group">
                              <summary className="text-[9px] font-black uppercase tracking-wider text-slate-400 hover:text-slate-600 cursor-pointer list-none flex items-center justify-between">
                                <span>Paramétrer ce service...</span>
                                <span className="group-open:rotate-180 transition-transform">▼</span>
                              </summary>
                              <div className="mt-2.5 space-y-2.5 pt-2 border-t border-slate-50">
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[8px] font-black text-slate-400 uppercase mb-0.5">Code</label>
                                    <input
                                      type="text"
                                      value={dept.code}
                                      onChange={(e) => {
                                        const updatedDepts = departments.map((d: any) => d.name === serviceName ? { ...d, code: e.target.value.toUpperCase() } : d);
                                        saveDepartmentsToLocalStorage(updatedDepts);
                                      }}
                                      className="w-full text-[9px] px-2 py-1 border border-slate-200 rounded font-bold bg-white text-slate-900"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[8px] font-black text-slate-400 uppercase mb-0.5">Couleur</label>
                                    <select
                                      value={dept.color}
                                      onChange={(e) => {
                                        const updatedDepts = departments.map((d: any) => d.name === serviceName ? { ...d, color: e.target.value } : d);
                                        saveDepartmentsToLocalStorage(updatedDepts);
                                      }}
                                      className="w-full text-[9px] px-1.5 py-1 border border-slate-200 rounded font-bold bg-white text-slate-900"
                                    >
                                      <option value="indigo">Bleu Foncé</option>
                                      <option value="amber">Ambre / Orange</option>
                                      <option value="emerald">Émeraude</option>
                                      <option value="blue">Bleu Lumineux</option>
                                      <option value="purple">Violet</option>
                                      <option value="teal">Turquoise</option>
                                      <option value="pink">Rose</option>
                                    </select>
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-[8px] font-black text-slate-400 uppercase mb-0.5">Mission / Description</label>
                                  <textarea
                                    value={dept.description}
                                    onChange={(e) => {
                                      const updatedDepts = departments.map((d: any) => d.name === serviceName ? { ...d, description: e.target.value } : d);
                                      saveDepartmentsToLocalStorage(updatedDepts);
                                    }}
                                    rows={2}
                                    className="w-full text-[9px] px-2 py-1 border border-slate-200 rounded font-bold bg-white text-slate-900 leading-normal"
                                  />
                                </div>
                              </div>
                            </details>
                          </div>
                        </div>
                      );
                    })}

                  </div>
                </div>

                {/* Configuration of custom company informational job titles */}
                <div className="border-t border-slate-100 pt-6 space-y-4">
                  <div>
                    <h4 className="text-xs font-black uppercase text-[#0F172A]">Bibliothèque des Intitulés de Poste de l'Entreprise</h4>
                    <p className="text-[10px] text-slate-500 mt-1 font-medium">Définissez et personnalisez les intitulés de postes informatifs propres à votre structure.</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {informationalPostes.map(post => (
                      <div key={post} className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg flex items-center space-x-2 text-xs font-bold text-slate-700">
                        <span>{post}</span>
                        <button
                          type="button"
                          onClick={() => setInformationalPostes(informationalPostes.filter(x => x !== post))}
                          className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 max-w-md">
                    <input
                      type="text"
                      placeholder="Ex: Chef de Projet R&D, Contrôleur Interne..."
                      value={newPosteTitle}
                      onChange={(e) => setNewPosteTitle(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newPosteTitle.trim()) return;
                        if (informationalPostes.includes(newPosteTitle.trim())) return;
                        setInformationalPostes([...informationalPostes, newPosteTitle.trim()]);
                        onAddAuditLog("ADD_INFORMATIONAL_JOB_TITLE", `Nouvel intitulé de poste : ${newPosteTitle.trim()}`);
                        setNewPosteTitle("");
                      }}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-2 rounded-lg cursor-pointer"
                    >
                      Ajouter
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* MODE 3: SERVICES CRUD MANAGER */}
            {adminActiveTab === "services" && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                  <h4 className="text-xs font-black uppercase text-[#0F172A]">Gestion des Services de l'Entreprise</h4>
                  <p className="text-[11px] text-slate-500 leading-normal font-medium">
                    Créez, renommez ou supprimez les services de {currentTenant.name}. Toute modification du nom du service met à jour automatiquement les fiches des collaborateurs associés.
                  </p>
                </div>

                {/* Add Service Form */}
                <form onSubmit={handleAddService} className="flex gap-2 max-w-lg bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <input
                    type="text"
                    required
                    placeholder="Nom du nouveau service (Ex: Service Logistique)"
                    value={newServiceName}
                    onChange={(e) => setNewServiceName(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900 focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-4 py-2 rounded-lg cursor-pointer"
                  >
                    Ajouter le Service
                  </button>
                </form>

                {/* Services List Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {services.map((serviceName) => {
                    const countUsers = tenantUsers.filter(u => u.service === serviceName).length;
                    const isEditing = editingServiceName === serviceName;

                    return (
                      <div key={serviceName} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between">
                        {isEditing ? (
                          <div className="space-y-2">
                            <label className="block text-[9px] font-black uppercase text-slate-400">Renommer "{serviceName}"</label>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={editServiceNameInput}
                                onChange={(e) => setEditServiceNameInput(e.target.value)}
                                className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => handleRenameService(serviceName)}
                                className="bg-emerald-600 text-white text-[9px] font-black uppercase px-2.5 py-1.5 rounded"
                              >
                                Valider
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingServiceName(null)}
                                className="bg-slate-200 text-slate-700 text-[9px] font-black uppercase px-2.5 py-1.5 rounded"
                              >
                                Annuler
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between">
                            <div>
                              <h5 className="font-extrabold text-sm text-[#0F172A]">{serviceName}</h5>
                              <p className="text-[10px] text-slate-400 font-bold mt-0.5 uppercase tracking-wide">
                                {countUsers} {countUsers > 1 ? 'collaborateurs affectés' : 'collaborateur affecté'}
                              </p>
                            </div>
                            <span className="text-[8px] font-mono font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">
                              ID: {serviceName.substring(0,3).toUpperCase()}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center space-x-2 border-t border-slate-50 pt-2.5 justify-end">
                          {!isEditing && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingServiceName(serviceName);
                                  setEditServiceNameInput(serviceName);
                                }}
                                className="text-[9px] font-black uppercase text-indigo-600 hover:text-indigo-500 transition-colors"
                              >
                                Renommer
                              </button>
                              <span className="text-slate-200 text-xs">|</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteService(serviceName)}
                                className="text-[9px] font-black uppercase text-rose-600 hover:text-rose-500 transition-colors"
                              >
                                Supprimer
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODE 4: GABARITS / TEMPLATES DOWNLOADS */}
            {adminActiveTab === "templates" && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                  <h4 className="text-xs font-black uppercase text-[#0F172A]">Gabarits officiels de données pour l'importation</h4>
                  <p className="text-[11px] text-slate-500 leading-normal font-medium">
                    Téléchargez les modèles de fichiers officiels pour configurer vos données dans GCSuite. Ces structures garantissent l'exactitude de l'analyse et évitent les rejets de traitement lors de la saisie native ou de la numérisation OCR.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Card 1: Saisie Native */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">Saisie Native</span>
                        <span className="text-[10px] text-slate-400 font-bold uppercase font-mono">Format supporté : CSV / XLSX</span>
                      </div>
                      <h4 className="font-extrabold text-[#0F172A] text-sm uppercase">Trame Budgétaire & Écritures Directes</h4>
                      <p className="text-xs text-slate-500 leading-normal font-medium">
                        Modèle de tableur pour injecter les lignes de prévisions budgétaires par service analytique (RH, Production, Commercial...) avec la ventilation mensuelle détaillée sur 12 mois.
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex flex-wrap gap-2 items-center justify-between">
                      <button
                        type="button"
                        onClick={() => downloadTemplate("saisie_csv")}
                        className="text-[10px] font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-150 transition-all"
                      >
                        <span>Télécharger CSV (Standard)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadTemplate("saisie_excel")}
                        className="text-[10px] font-black text-emerald-600 hover:text-emerald-700 uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-150 transition-all"
                      >
                        <span>Format Excel (.csv)</span>
                      </button>
                    </div>
                  </div>

                  {/* Card 2: OCR Factures */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Numérisation OCR</span>
                        <span className="text-[10px] text-slate-400 font-bold uppercase font-mono">Format supporté : CSV / Excel</span>
                      </div>
                      <h4 className="font-extrabold text-[#0F172A] text-sm uppercase">Modèle d'Extraction Journal de Factures</h4>
                      <p className="text-xs text-slate-500 leading-normal font-medium">
                        Modèle de gabarit pour importer un listing de factures de charges fournisseurs avec détection automatique des codes de comptes, montants HT/TTC, TVA et statuts de validation.
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex flex-wrap gap-2 items-center justify-between">
                      <button
                        type="button"
                        onClick={() => downloadTemplate("ocr_csv")}
                        className="text-[10px] font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-150 transition-all"
                      >
                        <span>Télécharger CSV (Standard)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadTemplate("ocr_excel")}
                        className="text-[10px] font-black text-emerald-600 hover:text-emerald-700 uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-150 transition-all"
                      >
                        <span>Format Excel (.csv)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Previews Table */}
                <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Aperçu de la structure requise (Colonnes obligatoires)</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-3 rounded-lg border border-slate-150 text-[10px] font-bold text-slate-600 font-mono overflow-x-auto space-y-1">
                      <p className="text-indigo-600 uppercase font-black text-[9px] mb-1">En-têtes Saisie Native :</p>
                      <code>Code Compte | Libellé Compte | Montant Annuel | Service | Janvier | Février... | Commentaire</code>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-slate-150 text-[10px] font-bold text-slate-600 font-mono overflow-x-auto space-y-1">
                      <p className="text-amber-600 uppercase font-black text-[9px] mb-1">En-têtes Factures OCR :</p>
                      <code>Date Facture | Numéro Facture | Fournisseur | Code Compte | Service | Montant HT | TVA | Montant TTC | Statut</code>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 5: PERSISTANCE & SAUVEGARDES (VERCEL FIX) */}
            {adminActiveTab === "persistance" && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-slate-950 text-white p-5 rounded-2xl border border-slate-800 space-y-2">
                  <div className="flex items-center space-x-2 text-indigo-400">
                    <Database size={16} />
                    <span className="text-[10px] uppercase font-black tracking-widest">Aide & Diagnostic de Persistance</span>
                  </div>
                  <h4 className="text-sm font-black uppercase">Pourquoi mes données disparaissent-elles après un déploiement Vercel ?</h4>
                  <p className="text-[11px] text-slate-300 leading-relaxed font-medium">
                    Par défaut, CGSuite utilise la mémoire sécurisée locale de votre navigateur (<code className="bg-slate-900 text-indigo-300 px-1 rounded">localStorage</code>) pour enregistrer et mémoriser vos entreprises, budgets, et configurations.
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed font-medium">
                    Lorsque vous faites un <strong>commit ou un nouveau déploiement sur Vercel</strong>, Vercel crée une <strong>nouvelle URL de déploiement unique</strong> (par exemple, un nouveau sous-domaine temporaire). Par sécurité, les navigateurs isolent strictement le stockage local par domaine/origine : ainsi, pour votre navigateur, cette nouvelle URL est un tout nouveau site web avec une base de données locale vide !
                  </p>
                  <div className="p-3 bg-indigo-950/50 border border-indigo-800/50 rounded-xl text-[10px] text-indigo-200 leading-relaxed font-semibold">
                    💡 <strong>Solution clé en main :</strong> Avant de déployer ou faire un commit sur Vercel, exportez une sauvegarde JSON ci-dessous. Une fois sur votre nouveau déploiement, importez simplement ce fichier pour retrouver instantanément toutes vos entreprises clientes et données saisies !
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Export Box */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Download className="text-indigo-600" size={16} />
                        <h4 className="font-extrabold text-[#0F172A] text-xs uppercase tracking-wider font-sans">Sauvegarder / Exporter les Données</h4>
                      </div>
                      <p className="text-xs text-slate-500 leading-normal font-medium">
                        Générez et téléchargez instantanément un fichier de sauvegarde global (<code className="bg-slate-100 text-[#0F172A] px-1 rounded">.json</code>) contenant toutes vos entreprises clientes, budgets, comptes, et historiques d'audit.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const keys = [
                            "cgsuite_tenants",
                            "cgsuite_users",
                            "cgsuite_budgets",
                            "cgsuite_budget_lines",
                            "cgsuite_ecarts",
                            "cgsuite_cost_centers",
                            "cgsuite_allocation_keys",
                            "cgsuite_tasks",
                            "cgsuite_saisie_records",
                            "cgsuite_audit_logs",
                            "cgsuite_roles",
                            "cgsuite_services",
                            "cgsuite_currency"
                          ];
                          const backupData: { [key: string]: any } = {};
                          keys.forEach(k => {
                            const val = localStorage.getItem(k);
                            if (val) {
                              try {
                                backupData[k] = JSON.parse(val);
                              } catch (e) {
                                backupData[k] = val;
                              }
                            }
                          });

                          const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
                          const url = URL.createObjectURL(blob);
                          const link = document.createElement("a");
                          link.href = url;
                          link.download = `cgsuite_backup_global_${new Date().toISOString().substring(0, 10)}.json`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          URL.revokeObjectURL(url);
                          
                          onAddAuditLog("EXPORT_BACKUP_JSON", `Exportation manuelle réussie de la base de données locale (JSON)`);
                          setSuccessMessage("✅ Sauvegarde globale exportée avec succès !");
                          setTimeout(() => setSuccessMessage(null), 4000);
                        } catch (err: any) {
                          setErrorMessage(`Erreur lors de l'exportation : ${err.message}`);
                          setTimeout(() => setErrorMessage(null), 4000);
                        }
                      }}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 shadow-xs cursor-pointer"
                    >
                      <Download size={13} />
                      <span>Générer & Télécharger le fichier JSON</span>
                    </button>
                  </div>

                  {/* Import Box */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Upload className="text-emerald-600" size={16} />
                        <h4 className="font-extrabold text-[#0F172A] text-xs uppercase tracking-wider font-sans">Restaurer / Importer une Sauvegarde</h4>
                      </div>
                      <p className="text-xs text-slate-500 leading-normal font-medium">
                        Sélectionnez un fichier de sauvegarde précédemment exporté au format JSON pour restaurer instantanément l'intégralité de la base de données locale dans ce navigateur.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="block">
                        <div className="w-full border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/10 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all">
                          <Upload className="text-slate-400 mb-1 animate-bounce" size={16} />
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Sélectionner un fichier .json</span>
                          <span className="text-[8px] text-slate-400 font-medium mt-1">cgsuite_backup_global_*.json</span>
                          <input
                            type="file"
                            accept=".json"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;

                              const reader = new FileReader();
                              reader.onload = (event) => {
                                try {
                                  const json = JSON.parse(event.target?.result as string);
                                  if (typeof json !== "object" || json === null) {
                                    throw new Error("Format de fichier JSON invalide.");
                                  }

                                  let keyCount = 0;
                                  Object.keys(json).forEach(k => {
                                    if (k.startsWith("cgsuite_")) {
                                      localStorage.setItem(k, typeof json[k] === "string" ? json[k] : JSON.stringify(json[k]));
                                      keyCount++;
                                    }
                                  });

                                  if (keyCount === 0) {
                                    throw new Error("Le fichier ne contient pas de données CGSuite valides.");
                                  }

                                  onAddAuditLog("IMPORT_BACKUP_JSON", `Importation manuelle réussie de la base de données locale (JSON)`);
                                  setSuccessMessage("🎉 Données restaurées avec succès ! Rechargement en cours...");
                                  setTimeout(() => {
                                    window.location.reload();
                                  }, 1500);
                                } catch (err: any) {
                                  setErrorMessage(`❌ Échec de l'importation : ${err.message}`);
                                  setTimeout(() => setErrorMessage(null), 5000);
                                }
                              };
                              reader.readAsText(file);
                            }}
                            className="hidden"
                          />
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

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
                      onClick={() => startEditRole(activeRole)}
                      className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 p-2 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 shadow-xs cursor-pointer"
                      title="Modifier les infos"
                    >
                      <Edit size={11} />
                      <span className="hidden sm:inline">Modifier</span>
                    </button>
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

                {editingRole?.id === activeRole.id && (
                  <form onSubmit={handleSaveRoleEdit} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 animate-fadeIn">
                    <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider block">Modifier le Rôle</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Nom du Rôle</label>
                        <input
                          type="text"
                          required
                          value={editRoleName}
                          onChange={(e) => setEditRoleName(e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Description</label>
                        <input
                          type="text"
                          value={editRoleDesc}
                          onChange={(e) => setEditRoleDesc(e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-slate-200 rounded font-bold bg-white text-slate-950"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-1.5">
                      <button type="submit" className="bg-indigo-600 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded cursor-pointer">
                        Enregistrer
                      </button>
                      <button type="button" onClick={() => setEditingRole(null)} className="bg-slate-200 text-slate-700 text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded cursor-pointer">
                        Annuler
                      </button>
                    </div>
                  </form>
                )}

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

      {switchingUser && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmSwitch} className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 w-full max-w-sm space-y-4 animate-scaleUp">
            <div className="flex items-center space-x-2 text-indigo-600">
              <Lock size={18} />
              <span className="text-[10px] font-black uppercase tracking-widest">Vérification de Sécurité</span>
            </div>
            
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm uppercase">Saisir le mot de passe</h3>
              <p className="text-[11px] text-slate-400 font-bold mt-1">
                Vous tentez de vous connecter en tant que <strong className="text-slate-700">{switchingUser.name}</strong>. Veuillez saisir son mot de passe pour confirmer l'identité.
              </p>
            </div>

            {switchError && (
              <p className="text-[10px] text-rose-600 font-black uppercase bg-rose-50 border border-rose-250 p-2 rounded-lg">
                {switchError}
              </p>
            )}

            <div>
              <input
                type="password"
                required
                autoFocus
                placeholder="Mot de passe du collaborateur"
                value={switchPasswordInput}
                onChange={(e) => setSwitchPasswordInput(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-white text-slate-950 focus:ring-1 focus:ring-indigo-600 focus:outline-hidden"
              />
              <span className="text-[9px] text-slate-400 font-bold block mt-1.5 leading-normal">
                (Note de test : le mot de passe est par défaut <strong className="font-black text-indigo-600">password</strong> ou celui que vous définissez)
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer"
              >
                Confirmer & Incarner
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwitchingUser(null);
                  setSwitchPasswordInput("");
                  setSwitchError("");
                }}
                className="bg-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
