import React, { useState } from "react";
import { Sparkles, ArrowLeft, ArrowRight, CheckCircle2, Calendar, Info } from "lucide-react";

interface SuperAdminWizardProps {
  onCancel: () => void;
  onSave: (payload: any) => void;
}

export default function SuperAdminWizard({ onCancel, onSave }: SuperAdminWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Identification
  const [name, setName] = useState("");
  const [sector, setSector] = useState("Industrie");
  const [legalForm, setLegalForm] = useState("SAS");
  const [legalId, setLegalId] = useState("");
  const [country, setCountry] = useState("France");
  const [companySize, setCompanySize] = useState("PME");
  const [logoUrl, setLogoUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#4f46e5");

  // Step 2: Coordonnées
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  // Step 3: Compte Administrateur Client
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminPasswordMode, setAdminPasswordMode] = useState<"auto" | "manual">("auto");
  const [adminPassword, setAdminPassword] = useState("password");

  // Step 4: Paramétrage contractuel
  const [contractOffer, setContractOffer] = useState("Avancé");
  const [contractModules, setContractModules] = useState<string[]>([
    "saisie", "ecarts", "repartition", "cloture", "ia"
  ]);
  const [contractStart, setContractStart] = useState(() => new Date().toISOString().substring(0, 10));
  const [contractEnd, setContractEnd] = useState("");
  const [maxUsers, setMaxUsers] = useState<number>(10);

  // Step 5: Paramétrage fonctionnel & Diagnostic
  const [currency, setCurrency] = useState("EUR");
  const [language, setLanguage] = useState("FR");
  const [timezone, setTimezone] = useState("Europe/Paris (UTC+1)");
  const [fiscalYearStart, setFiscalYearStart] = useState(() => {
    const currentYear = new Date().getFullYear();
    return `${currentYear}-01-01`;
  });
  const [hasERP, setHasERP] = useState(false);
  const [erpType, setErpType] = useState("SAP S/4HANA");
  const [diagnosticMaturity, setDiagnosticMaturity] = useState<"Faible" | "Moyen" | "Élevé">("Moyen");

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 5));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload = {
      name,
      sector,
      legalForm,
      legalId,
      country,
      companySize,
      logoUrl,
      primaryColor,
      address,
      phone,
      contactEmail,
      adminName,
      adminEmail,
      adminPhone,
      adminPassword,
      contractOffer,
      contractModules,
      contractStart,
      contractEnd,
      maxUsers,
      currency,
      language,
      timezone,
      fiscalYearStart,
      hasERP,
      erpType,
      diagnosticMaturity
    };

    onSave(payload);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200">
        <span className="text-xs font-black text-slate-500 uppercase">Assistant de Provisionnement Client</span>
        <button
          onClick={onCancel}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase rounded-lg transition-all cursor-pointer"
        >
          Annuler & Retourner au répertoire
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-xl space-y-8 animate-fadeIn max-w-4xl mx-auto">
        {/* Form Header */}
        <div className="border-b border-slate-100 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl shrink-0">
                <Sparkles size={20} className="animate-pulse" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#0F172A] uppercase tracking-tight flex items-center gap-2">
                  Console d'Onboarding Client
                  <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[9px] rounded-full font-black uppercase tracking-wide">
                    Multi-Step Wizard
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 font-medium">
                  Provisionnement multi-tenant, isolement de schéma SQL, diagnostics de maturité et paramétrage contractuel.
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5 bg-slate-100 p-1.5 rounded-xl shrink-0">
              {[1, 2, 3, 4, 5].map((s) => (
                <div
                  key={s}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black transition-all ${
                    currentStep === s
                      ? "bg-indigo-600 text-white"
                      : currentStep > s
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-white text-slate-400 border border-slate-200"
                  }`}
                >
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stepper screens content */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider">A. Identification de l'Entreprise</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Saisissez les informations légales d'identification pour l'isolement du tenant.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Raison sociale / Nom commercial <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Carrefour France"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Secteur d'activité <span className="text-rose-500">*</span>
                </label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:outline-hidden"
                >
                  <option value="Industrie">Industrie</option>
                  <option value="Commerce">Commerce & Distribution</option>
                  <option value="Services">Services aux entreprises</option>
                  <option value="Agro-alimentaire">Agro-alimentaire</option>
                  <option value="Santé">Santé & Pharma</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Forme juridique</label>
                <input
                  type="text"
                  placeholder="Ex: SAS, SA, SARL"
                  value={legalForm}
                  onChange={(e) => setLegalForm(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Numéro d'identification légal (SIRET, NIF)</label>
                <input
                  type="text"
                  placeholder="Ex: 512 345 678 00012"
                  value={legalId}
                  onChange={(e) => setLegalId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Pays d'implantation principal <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="Ex: France"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Taille de l'entreprise</label>
                <select
                  value={companySize}
                  onChange={(e) => setCompanySize(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:outline-hidden"
                >
                  <option value="TPE">TPE / Startup (Moins de 10 salariés)</option>
                  <option value="PME">PME (10 à 250 salariés)</option>
                  <option value="ETI">ETI (250 à 5000 salariés)</option>
                  <option value="Grand Groupe">Grand Groupe (Plus de 5000 salariés)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider">B. Coordonnées & Personnalisation</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Saisissez les coordonnées de contact pour les communications contractuelles du Cabinet.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Adresse postale du siège social</label>
                <input
                  type="text"
                  placeholder="Ex: 12 Rue de la Paix, 75002 Paris"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Téléphone professionnel du siège</label>
                <input
                  type="text"
                  placeholder="Ex: +33 1 45 67 89 00"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Adresse e-mail de contact <span className="text-rose-500">*</span></label>
                <input
                  type="email"
                  required
                  placeholder="Ex: contact@carrefour.fr"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-slate-100 pt-5">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">URL Logo de l'Entreprise (Optionnel)</label>
                  <input
                    type="text"
                    placeholder="https://exemple.com/logo.png"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Couleur primaire de l'interface client</label>
                  <div className="flex items-center space-x-3 mt-1">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-10 h-10 border border-slate-200 rounded-lg cursor-pointer"
                    />
                    <span className="text-xs font-mono font-bold text-slate-700">{primaryColor}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider">C. Création du Compte Administrateur Principal</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Ce compte aura les privilèges "ADMIN_ENTREPRISE" isolés au tenant.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Nom et Prénom de l'Administrateur <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Jean Martin"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  E-mail professionnel (Identifiant) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="Ex: j.martin@carrefour.fr"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Téléphone portable professionnel</label>
                <input
                  type="text"
                  placeholder="Ex: +33 6 12 34 56 78"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Mode d'authentification initiale</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { setAdminPasswordMode("auto"); setAdminPassword("password"); }}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all ${
                      adminPasswordMode === "auto" 
                        ? "bg-indigo-50 border-indigo-500 text-indigo-700" 
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    Envoi d'un lien (Auto)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminPasswordMode("manual")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all ${
                      adminPasswordMode === "manual" 
                        ? "bg-indigo-50 border-indigo-500 text-indigo-700" 
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    Définir manuel
                  </button>
                </div>

                {adminPasswordMode === "manual" && (
                  <input
                    type="text"
                    required
                    placeholder="Définissez le mot de passe initial..."
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl font-mono font-bold bg-white text-[#0F172A] mt-2 focus:border-indigo-500 focus:outline-hidden"
                  />
                )}

                {adminPasswordMode === "auto" && (
                  <p className="text-[10px] text-slate-400 mt-2 font-medium bg-slate-100 p-2 rounded-lg border border-slate-200">
                    ✨ Un courriel automatisé contenant un lien d'activation sera envoyé. Identifiant : <strong className="text-[#0F172A]">{adminEmail || "l'adresse email"}</strong>. Mot de passe de simulation : <strong className="text-[#0F172A]">password</strong>.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider">D. Paramétrage Contractuel (CGSuite)</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Saisie des clauses d'abonnement et de délégation de contrôle du Cabinet.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-3">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">
                  Offre / Formule de service souscrite <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { key: "Essentiel", title: "Formule Essentiel", desc: "Idéal pour TPE (compta simple)", limit: "Max 3 utilisateurs" },
                    { key: "Avancé", title: "Formule Avancé", desc: "Idéal pour PME (analyses avancées)", limit: "Max 10 utilisateurs" },
                    { key: "Sur-mesure", title: "Formule Premium", desc: "Pour ETI/Groupes (IA illimités)", limit: "Illimité" },
                  ].map((pkg) => (
                    <div
                      key={pkg.key}
                      onClick={() => {
                        setContractOffer(pkg.key);
                        if (pkg.key === "Essentiel") {
                          setMaxUsers(3);
                          setContractModules(["saisie", "ecarts"]);
                        } else if (pkg.key === "Avancé") {
                          setMaxUsers(10);
                          setContractModules(["saisie", "ecarts", "repartition", "cloture"]);
                        } else {
                          setMaxUsers(50);
                          setContractModules(["saisie", "ecarts", "repartition", "cloture", "ia"]);
                        }
                      }}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        contractOffer === pkg.key 
                          ? "bg-indigo-50/50 border-indigo-500 shadow-xs" 
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#0F172A]">{pkg.title}</span>
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          contractOffer === pkg.key ? "border-indigo-600 bg-indigo-600" : "border-slate-300"
                        }`}>
                          {contractOffer === pkg.key && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 font-medium">{pkg.desc}</p>
                      <span className="inline-block mt-3 px-2 py-0.5 bg-slate-100 text-[#0F172A] text-[9px] font-bold rounded-md">
                        {pkg.limit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Modules Fonctionnels Activés</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-white p-4 rounded-xl border border-slate-200">
                  {[
                    { key: "saisie", label: "Saisie Native", desc: "Saisie de caisse & achats" },
                    { key: "ecarts", label: "Analyse Écarts", desc: "Calculs volume/prix" },
                    { key: "repartition", label: "Clés de Répartition", desc: "Coûts analytiques" },
                    { key: "cloture", label: "Workflows Clôture", desc: "Tâches & validations" },
                    { key: "ia", label: "IA & Prévisions", desc: "Commentaires Gemini" },
                  ].map((mod) => {
                    const included = contractModules.includes(mod.key);
                    return (
                      <label key={mod.key} className="flex flex-col p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer text-left">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={included}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setContractModules([...contractModules, mod.key]);
                              } else {
                                setContractModules(contractModules.filter(k => k !== mod.key));
                              }
                            }}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="text-[10px] font-black text-[#0F172A]">{mod.label}</span>
                        </div>
                        <span className="text-[8px] text-slate-400 mt-1 block font-medium leading-tight">{mod.desc}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Début de Mandat / Abonnement <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3 text-slate-400" size={14} />
                  <input
                    type="date"
                    required
                    value={contractStart}
                    onChange={(e) => setContractStart(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Fin de Mandat (Optionnelle)</label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3 text-slate-400" size={14} />
                  <input
                    type="date"
                    value={contractEnd}
                    onChange={(e) => setContractEnd(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Nombre maximal d'utilisateurs autorisés</label>
                <input
                  type="number"
                  min={1}
                  value={maxUsers}
                  onChange={(e) => setMaxUsers(parseInt(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="md:col-span-3 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-2.5">
                <Info className="text-amber-600 shrink-0 mt-0.5" size={15} />
                <div>
                  <span className="text-[10px] uppercase font-black text-amber-800 tracking-wider block">Statut Initial du Compte Client</span>
                  <p className="text-[10px] text-amber-700 font-medium mt-0.5">
                    Conformément au manuel de procédure, le statut du compte administrateur sera <strong>"En attente d'activation" (Inactive)</strong> jusqu'à ce que le client se connecte pour la première fois.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h4 className="text-xs uppercase font-black text-indigo-700 tracking-wider">E. Paramétrage Fonctionnel Initial & Diagnostic ERP</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Définition des préférences de pilotage financier de l'exercice et audit de connectivité.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Devise de gestion <span className="text-rose-500">*</span>
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="EUR">EUR (€) - Eurozone</option>
                  <option value="XAF">XAF (F CFA) - CEMAC</option>
                  <option value="XOF">XOF (F CFA) - UEMOA</option>
                  <option value="USD">USD ($) - US</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Langue par défaut de l'interface <span className="text-rose-500">*</span>
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:outline-hidden"
                >
                  <option value="FR">Français (FR)</option>
                  <option value="EN">Anglais (EN)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Fuseau horaire de clôture <span className="text-rose-500">*</span>
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:outline-hidden"
                >
                  <option value="Europe/Paris (UTC+1)">Europe/Paris (UTC+1)</option>
                  <option value="Afrique/Douala (UTC+1)">Afrique/Douala (UTC+1)</option>
                  <option value="Afrique/Dakar (UTC+0)">Afrique/Dakar (UTC+0)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                  Début d'exercice comptable <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={fiscalYearStart}
                  onChange={(e) => setFiscalYearStart(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl font-bold bg-white text-[#0F172A] focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-2 border-t border-slate-200/80 pt-5 mt-2">
                <h5 className="text-[10px] font-black uppercase text-indigo-700 tracking-wider mb-3">F. Diagnostic informatique de connectivité</h5>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <label className="flex items-center space-x-2.5 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasERP}
                        onChange={(e) => setHasERP(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                      />
                      <div>
                        <span className="text-[11px] font-black text-[#0F172A] block">L'entreprise utilise un ERP / Logiciel comptable</span>
                        <span className="text-[9px] text-slate-400 font-medium block">Cochez si une passerelle API est à configurer</span>
                      </div>
                    </label>

                    {hasERP && (
                      <div className="mt-3 animate-fadeIn">
                        <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Système ERP Principal</label>
                        <select
                          value={erpType}
                          onChange={(e) => setErpType(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-bold bg-slate-50"
                        >
                          <option value="SAP S/4HANA">SAP S/4HANA</option>
                          <option value="Odoo ERP">Odoo ERP</option>
                          <option value="Microsoft Dynamics">MS Dynamics</option>
                          <option value="Sage 100">Sage 100 Cloud</option>
                          <option value="Cegid Loop">Cegid Loop</option>
                          <option value="Autre ERP">Autre Solution API</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">Maturité Digitale (CG)</label>
                    <select
                      value={diagnosticMaturity}
                      onChange={(e) => setDiagnosticMaturity(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-bold bg-slate-50 focus:outline-hidden"
                    >
                      <option value="Faible">Maturité Faible (Saisie native / Fichiers plats)</option>
                      <option value="Moyen">Maturité Moyenne (Saisie native + Fichiers d'onboarding)</option>
                      <option value="Élevé">Maturité Élevée (ERP connecté / Synchronisation automatique)</option>
                    </select>
                    <p className="text-[9px] text-slate-400 leading-normal font-medium">
                      Ce diagnostic ajuste automatiquement l'ergonomie de l'onboarding pour le client.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stepper Navigation Buttons */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 1}
            className={`text-xs font-black uppercase tracking-wider px-4 py-2.5 rounded-xl border transition-all flex items-center space-x-2 cursor-pointer ${
              currentStep === 1 
                ? "bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed" 
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <ArrowLeft size={14} />
            <span>Précédent</span>
          </button>

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={nextStep}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider px-4.5 py-2.5 rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer"
            >
              <span>Étape Suivante</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-lg transition-all flex items-center space-x-2 cursor-pointer"
            >
              <CheckCircle2 size={14} />
              <span>Terminer & Provisionner le Tenant</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
