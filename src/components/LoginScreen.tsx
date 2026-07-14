import React, { useState } from "react";
import { User, Tenant } from "../types";
import { Lock, Mail, ShieldAlert, Cpu, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";

interface LoginScreenProps {
  users: User[];
  tenants: Tenant[];
  onLoginSuccess: (user: User, isDemo: boolean) => void;
}

export default function LoginScreen({ users, tenants, onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  
  // Security lock simulation
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) {
      setError("🔒 Compte verrouillé temporairement suite à 3 tentatives échouées. Contactez l'administrateur.");
      return;
    }

    // Find user by email
    const foundUser = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!foundUser) {
      handleFailedAttempt();
      return;
    }

    // Check account status
    if (foundUser.status === "Suspended") {
      setError("🚫 Votre compte individuel a été suspendu par l'administration.");
      return;
    }

    // Check enterprise status (unless SuperAdmin)
    if (foundUser.role !== "SUPER_ADMIN" && foundUser.tenantId) {
      const tenant = tenants.find(t => t.id === foundUser.tenantId);
      if (tenant && tenant.status === "Suspended") {
        setError("🔒 L'accès de votre entreprise cliente a été désactivé (fin de mandat). Contactez le cabinet.");
        return;
      }
    }

    // Validate password (simulate: must match "password" or user's password)
    const expectedPassword = foundUser.password || "password";
    if (password !== expectedPassword) {
      handleFailedAttempt();
      return;
    }

    // Success!
    setError(null);
    onLoginSuccess(foundUser, false);
  };

  const handleFailedAttempt = () => {
    const nextAttempts = failedAttempts + 1;
    setFailedAttempts(nextAttempts);
    if (nextAttempts >= 3) {
      setIsLocked(true);
      setError("🔒 Sécurité activée : Compte verrouillé temporairement après 3 tentatives infructueuses.");
    } else {
      setError(`Identifiants incorrects. Tentative ${nextAttempts}/3 avant verrouillage du terminal.`);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotEmail.trim()) {
      setSuccess(`Un lien sécurisé de réinitialisation de mot de passe a été envoyé à : ${forgotEmail}`);
      setTimeout(() => {
        setIsForgotMode(false);
        setSuccess(null);
      }, 4000);
    }
  };

  const quickFillUser = (user: User) => {
    setEmail(user.email);
    setPassword(user.password || "password");
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 lg:p-8 font-sans">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        
        {/* Left Side: Brand presentation */}
        <div className="flex flex-col justify-between p-8 bg-slate-900 rounded-3xl border border-slate-800 text-white relative overflow-hidden">
          {/* Subtle glowing orb */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <svg className="w-12 h-12" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M50 12C29.01 12 12 29.01 12 50C12 70.99 29.01 88 50 88C60.98 88 70.87 83.33 77.81 75.82L67.11 65.52C62.61 70.21 56.55 72.8 50 72.8C37.41 72.8 27.2 62.59 27.2 50C27.2 37.41 37.41 27.2 50 27.2C56.55 27.2 62.61 29.79 67.11 34.48L77.81 24.18C70.87 16.67 60.98 12 50 12Z" fill="#2563EB" />
                <path d="M50 35C41.72 35 35 41.72 35 50C35 58.28 41.72 65 50 65C58.28 65 65 58.28 65 50V46H50V38H73V50C73 62.7 62.7 73 50 73C37.3 73 27 62.7 27 50C27 37.3 37.3 27 50 27C57.8 27 64.71 30.91 68.82 36.9L59.42 42.1C57.42 38.3 53.92 35 50 35Z" fill="#06B6D4" />
              </svg>
              <div>
                <div className="flex items-baseline space-x-0.5">
                  <span className="font-black text-2xl tracking-tighter">CG</span>
                  <span className="font-black text-2xl tracking-tighter text-indigo-400">Suite</span>
                </div>
                <span className="text-[8px] text-slate-400 font-extrabold block uppercase tracking-[0.25em]">
                  Multi-Tenant Strategic Control
                </span>
              </div>
            </div>

            <div className="pt-8 space-y-6">
              <h1 className="text-xl lg:text-2xl font-black text-white leading-tight uppercase tracking-tight">
                Plateforme de Pilotage Budgétaire & Comptabilité Analytique
              </h1>
              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                Espace sécurisé de consolidation, de collecte et de projection intelligente. Cloisonnement strict des données sous contrôle SuperAdmin cabinet.
              </p>
            </div>
          </div>

          {/* Sandbox Launch section */}
          <div className="pt-8 border-t border-slate-800 space-y-3">
            <div className="flex items-center space-x-2 text-indigo-400">
              <Sparkles size={16} />
              <span className="text-[10px] font-black uppercase tracking-wider">Accès Libre Sandbox</span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
              Découvrez l'ensemble des modules d'analyse et d'IA sans authentification.
            </p>
            <button
              onClick={() => onLoginSuccess(users.find(u => u.id === "user-louise-boulanger") || users[4], true)}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer block text-center"
            >
              Lancer le Mode Démonstration
            </button>
          </div>
        </div>

        {/* Right Side: Connection form + interactive testing matrix */}
        <div className="flex flex-col justify-between p-8 bg-white rounded-3xl border border-slate-200 shadow-xl text-slate-900">
          
          <div>
            {!isForgotMode ? (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-[#0F172A] uppercase tracking-tight">Authentification Unique</h2>
                  <p className="text-xs text-slate-500 mt-1 font-medium">Saisissez vos identifiants de session CGSuite.</p>
                </div>

                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start space-x-2 font-bold leading-normal">
                    <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1.5">Adresse Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 text-slate-400" size={14} />
                      <input
                        type="email"
                        required
                        disabled={isLocked}
                        placeholder="nom@entreprise.fr"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider">Mot de Passe</label>
                      <button
                        type="button"
                        onClick={() => setIsForgotMode(true)}
                        className="text-[9px] text-indigo-600 hover:underline font-black uppercase tracking-wider cursor-pointer"
                      >
                        Mot de passe oublié ?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 text-slate-400" size={14} />
                      <input
                        type="password"
                        required
                        disabled={isLocked}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLocked}
                    className={`w-full text-xs font-black uppercase tracking-widest py-3 px-4 rounded-xl transition-all cursor-pointer block text-center ${
                      isLocked 
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed" 
                        : "bg-slate-900 hover:bg-slate-800 text-white"
                    }`}
                  >
                    Se Connecter
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-[#0F172A] uppercase tracking-tight">Mot de Passe Oublié ?</h2>
                  <p className="text-xs text-slate-500 mt-1 font-medium">Saisissez votre email professionnel pour recevoir un lien d'activation.</p>
                </div>

                {success && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-start space-x-2 font-bold leading-normal">
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />
                    <span>{success}</span>
                  </div>
                )}

                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1.5">Adresse Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 text-slate-400" size={14} />
                      <input
                        type="email"
                        required
                        placeholder="nom@entreprise.fr"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl font-bold text-[#0F172A] focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider py-2 px-4 rounded-lg cursor-pointer"
                    >
                      Envoyer
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsForgotMode(false)}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-wider py-2 px-4 rounded-lg cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Interactive Testing Matrix */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <span className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-2.5">
              Matrice de test multi-tenant (Cliquez pour remplir)
            </span>
            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-50">
              {users.map(u => {
                let badgeColor = "bg-slate-100 text-slate-700";
                let label = u.role.replace("_", " ");
                let desc = "";

                if (u.role === "SUPER_ADMIN") {
                  badgeColor = "bg-indigo-100 text-indigo-700";
                  desc = u.status === "Suspended" ? "Cabinet (Suspendu)" : "Contrôleur Cabinet (Transverse)";
                } else if (u.role === "ADMIN_ENTREPRISE") {
                  badgeColor = "bg-emerald-100 text-emerald-700";
                  const t = tenants.find(ten => ten.id === u.tenantId);
                  desc = `Admin de ${t?.name || "Entreprise"}`;
                  if (t?.status === "Suspended") desc += " (Désactivée)";
                } else {
                  badgeColor = "bg-amber-100 text-amber-700";
                  desc = `${u.fonction} (Customisé)`;
                }

                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => quickFillUser(u)}
                    className="w-full flex items-center justify-between p-2 text-left hover:bg-slate-50 rounded-lg text-[10px] font-bold transition-all border border-transparent hover:border-slate-100 cursor-pointer"
                  >
                    <div>
                      <p className="text-[#0F172A] font-extrabold">{u.name}</p>
                      <p className="text-slate-400 text-[9px] font-mono font-medium mt-0.5">{u.email}</p>
                    </div>
                    <div className="text-right space-y-0.5">
                      <span className={`px-1.5 py-0.5 text-[8px] font-black uppercase rounded ${badgeColor}`}>
                        {label}
                      </span>
                      <p className="text-[8px] text-slate-400 uppercase tracking-tight">{desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
