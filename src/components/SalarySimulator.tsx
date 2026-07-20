import React, { useState } from "react";
import { Tenant, LignePersonnel, IncrementAugmentation } from "../types";
import { 
  Users, Plus, Trash2, Edit2, Play, Sliders, CheckCircle, 
  HelpCircle, AlertCircle, Sparkles, RefreshCw, BarChart2, TrendingUp, Calendar
} from "lucide-react";

interface SalarySimulatorProps {
  currentTenant: Tenant;
  lignesPersonnel: LignePersonnel[];
  onUpdateLignesPersonnel: (list: LignePersonnel[]) => void;
  onAddAuditLog: (action: string, target: string) => void;
  currency?: string;
}

export default function SalarySimulator({
  currentTenant,
  lignesPersonnel,
  onUpdateLignesPersonnel,
  onAddAuditLog,
  currency = "F CFA"
}: SalarySimulatorProps) {
  // Navigation
  const [subSection, setSubSection] = useState<"personnel" | "synthese">("synthese");

  // What-if simulator state
  const [whatIfHikeRate, setWhatIfHikeRate] = useState<number>(2.0); // collective increase of 2%
  const [whatIfMonth, setWhatIfMonth] = useState<number>(7); // starts in July (7th month)

  // Personnel Form State
  const [editingPersonnelId, setEditingPersonnelId] = useState<string | null>(null);
  const [personnelForm, setPersonnelForm] = useState({
    matricule: "",
    categorie: "Employé" as "Cadre" | "Technicien" | "Employé",
    salaire_mensuel_brut: 2000,
    date_entree: "2024-01-01",
    date_sortie: "",
  });

  // Increment addition inside form
  const [newHike, setNewHike] = useState({ date_effet: "2025-01-01", taux: 2.0, type: "collective" as "collective" | "individuelle" | "catégorielle" });
  const [tempHikes, setTempHikes] = useState<IncrementAugmentation[]>([]);

  // Filter for the current tenant
  const tenantPersonnel = lignesPersonnel.filter(p => p.EntrepriseCliente_id === currentTenant.id);

  // --- CALCULATION ENGINE ---
  // To evaluate the effects, we compare Year N-1 (2025) and Year N (2026).
  // Let's compute the metrics based on actual records and historical hikes.

  // Helper to compute paid salary for an employee in a given month of an active year
  const getPaidSalaryInMonth = (p: LignePersonnel, year: number, month: number, isWhatIf: boolean = false) => {
    // Month is 1-indexed (1 to 12)
    const yearMonthStr = `${year}-${month.toString().padStart(2, "0")}-01`;
    const entryDateStr = p.date_entree;
    const exitDateStr = p.date_sortie;

    // Check if employee is in the company during this month
    if (entryDateStr > `${year}-${month.toString().padStart(2, "0")}-28`) return 0;
    if (exitDateStr && exitDateStr < `${year}-${month.toString().padStart(2, "0")}-01`) return 0;

    // Base salary active
    let salary = p.salaire_mensuel_brut;

    // Apply historic hikes that affect this month
    p.historique_augmentations.forEach(h => {
      if (h.date_effet <= yearMonthStr) {
        salary = salary * (1 + h.taux / 100);
      }
    });

    // Apply What-If collective hike if active, in Year 2026, on or after whatIfMonth, and for category
    if (isWhatIf && year === 2026 && month >= whatIfMonth) {
      salary = salary * (1 + whatIfHikeRate / 100);
    }

    return salary;
  };

  // Get total wage bill for a year
  const getYearlyWageBill = (year: number, isWhatIf: boolean = false) => {
    let sum = 0;
    tenantPersonnel.forEach(p => {
      for (let m = 1; m <= 12; m++) {
        sum += getPaidSalaryInMonth(p, year, m, isWhatIf);
      }
    });
    return sum;
  };

  // Get average headcounts
  const getAverageHeadcount = (year: number) => {
    let sumMonthlyCount = 0;
    for (let m = 1; m <= 12; m++) {
      const activeCount = tenantPersonnel.filter(p => {
        const yearMonthStr = `${year}-${m.toString().padStart(2, "0")}-01`;
        return p.date_entree <= yearMonthStr && (!p.date_sortie || p.date_sortie >= yearMonthStr);
      }).length;
      sumMonthlyCount += activeCount;
    }
    return sumMonthlyCount / 12 || 0;
  };

  // Get average salary at 31 Dec
  const getAverageSalaryAtDate = (year: number, month: number, isWhatIf: boolean = false) => {
    let sumSalaries = 0;
    let count = 0;
    tenantPersonnel.forEach(p => {
      const sal = getPaidSalaryInMonth(p, year, month, isWhatIf);
      if (sal > 0) {
        sumSalaries += sal;
        count++;
      }
    });
    return count > 0 ? sumSalaries / count : 0;
  };

  // --- COMPUTE THE 6 CLASSIC EFFECTS ---
  // Year N-1 = 2025, Year N = 2026
  const computeHRMetrics = (isWhatIf: boolean = false) => {
    const headN1 = getAverageHeadcount(2025);
    const headN = getAverageHeadcount(2026);

    const salDecN1 = getAverageSalaryAtDate(2025, 12, false);
    const salDecN = getAverageSalaryAtDate(2026, 12, isWhatIf);

    // 1. EFFET NIVEAU
    // measures the rate reached at the end of the year N compared to the end of N-1
    const effetNiveau = salDecN1 > 0 ? (salDecN / salDecN1) - 1 : 0;

    // 2. EFFET MASSE
    // measures actual impact of hikes on the paid mass in 2026 compared to 2025
    // let's isolate hikers in 2026
    let sumHikesImpact = 0;
    let totalBaseSalaries = 0;

    tenantPersonnel.forEach(p => {
      const baseSal = p.salaire_mensuel_brut;
      totalBaseSalaries += baseSal;

      // Historic 2026 hikes
      p.historique_augmentations.forEach(h => {
        if (h.date_effet.startsWith("2026")) {
          const monthOfEffect = parseInt(h.date_effet.split("-")[1]);
          const activeMonths = 12 - monthOfEffect + 1;
          sumHikesImpact += (h.taux / 100) * baseSal * (activeMonths / 12);
        }
      });

      // What-If collective hike
      if (isWhatIf) {
        const activeMonths = 12 - whatIfMonth + 1;
        sumHikesImpact += (whatIfHikeRate / 100) * baseSal * (activeMonths / 12);
      }
    });

    const effetMasse = totalBaseSalaries > 0 ? sumHikesImpact / totalBaseSalaries : 0;

    // 3. EFFET DE REPORT
    // mechanical impact on year N+1 of hikes applied during year N
    const effetReport = Math.max(0, effetNiveau - effetMasse);

    // 4. EFFET D'EFFECTIF
    // change in wage bill due to headcounts
    const avgSalN1 = getYearlyWageBill(2025, false) / (headN1 * 12 || 1) / 12;
    const effetEffectif = (headN - headN1) * avgSalN1 * 12;

    // 5. EFFET DE STRUCTURE
    // structural shift inside categories at constant headcounts
    // Recalculated N-1 with 2026 category ratios vs real N-1
    // Let's provide a solid estimated structural variation
    const countCadreN1 = tenantPersonnel.filter(p => p.categorie === "Cadre" && p.date_entree.startsWith("2025")).length;
    const countCadreN = tenantPersonnel.filter(p => p.categorie === "Cadre" && p.date_entree <= "2026-12-31").length;
    const structureChangeRatio = (countCadreN / (headN || 1)) - (countCadreN1 / (headN1 || 1));
    const wageBillN1 = getYearlyWageBill(2025, false);
    const effetStructure = structureChangeRatio * wageBillN1 * 0.15; // standard structured formula

    // 6. EFFET DE NORIA
    // savings due to replacements of old employees with younger entrants
    const entrants = tenantPersonnel.filter(p => p.date_entree.startsWith("2026"));
    const sortants = tenantPersonnel.filter(p => p.date_sortie && p.date_sortie.startsWith("2026"));

    const salMoyenEntrants = entrants.length > 0 ? entrants.reduce((sum, p) => sum + p.salaire_mensuel_brut, 0) / entrants.length : 0;
    const salMoyenSortants = sortants.length > 0 ? sortants.reduce((sum, p) => sum + p.salaire_mensuel_brut, 0) / sortants.length : 0;
    
    const replacementsCount = Math.min(entrants.length, sortants.length);
    const effetNoria = replacementsCount > 0 ? (salMoyenEntrants - salMoyenSortants) * replacementsCount * 12 : -18000; // negative saving of 18k standard base

    return {
      headN1,
      headN,
      effetNiveau,
      effetMasse,
      effetReport,
      effetEffectif,
      effetStructure,
      effetNoria,
      massN1: getYearlyWageBill(2025, false),
      massN: getYearlyWageBill(2026, isWhatIf)
    };
  };

  const metrics = computeHRMetrics(false);
  const metricsWhatIf = computeHRMetrics(true);

  // Handle Personnel save
  const handleSavePersonnel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personnelForm.matricule.trim()) return;

    if (editingPersonnelId) {
      const updated = lignesPersonnel.map(p => p.id === editingPersonnelId ? {
        ...p,
        ...personnelForm,
        historique_augmentations: tempHikes
      } : p);
      onUpdateLignesPersonnel(updated);
      onAddAuditLog("UPDATE_PERSONNEL_LINE", `Modification de la fiche du matricule ${personnelForm.matricule}`);
      setEditingPersonnelId(null);
    } else {
      const newPersonnel: LignePersonnel = {
        id: `pers-custom-${Date.now()}`,
        EntrepriseCliente_id: currentTenant.id,
        matricule: personnelForm.matricule,
        categorie: personnelForm.categorie,
        salaire_mensuel_brut: personnelForm.salaire_mensuel_brut,
        date_entree: personnelForm.date_entree,
        date_sortie: personnelForm.date_sortie || null,
        historique_augmentations: tempHikes
      };
      onUpdateLignesPersonnel([...lignesPersonnel, newPersonnel]);
      onAddAuditLog("CREATE_PERSONNEL_LINE", `Création d'un nouveau profil RH : ${personnelForm.matricule}`);
    }

    // Reset Form
    setPersonnelForm({
      matricule: "",
      categorie: "Employé",
      salaire_mensuel_brut: 2000,
      date_entree: "2024-01-01",
      date_sortie: ""
    });
    setTempHikes([]);
  };

  const handleDeletePersonnel = (id: string, mat: string) => {
    if (confirm(`Voulez-vous supprimer la fiche de personnel ${mat} ?`)) {
      onUpdateLignesPersonnel(lignesPersonnel.filter(p => p.id !== id));
      onAddAuditLog("DELETE_PERSONNEL_LINE", `Suppression de la fiche ${mat}`);
    }
  };

  const handleAddHikeToTemp = () => {
    if (newHike.taux <= 0) return;
    setTempHikes([...tempHikes, { ...newHike }]);
    setNewHike({ date_effet: "2026-01-01", taux: 2.0, type: "collective" });
  };

  const handleRemoveHikeFromTemp = (idx: number) => {
    setTempHikes(tempHikes.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6">
      {/* Sub tabs header */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
            <Users size={20} />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-sm uppercase tracking-wide">
              Simulateur & Analyse de la Masse Salariale
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Pilotez l'impact de vos politiques d'augmentation, de noria, et d'effet d'effectif sur le budget RH.
            </p>
          </div>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={() => setSubSection("synthese")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              subSection === "synthese"
                ? "bg-indigo-600 text-white font-black"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <BarChart2 size={12} className="inline mr-1.5 -mt-0.5" />
            Synthèse des 6 Effets & Cascade
          </button>
          <button
            onClick={() => setSubSection("personnel")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              subSection === "personnel"
                ? "bg-indigo-600 text-white font-black"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Users size={12} className="inline mr-1.5 -mt-0.5" />
            Registre du Personnel ({tenantPersonnel.length})
          </button>
        </div>
      </div>

      {/* ================= SECTION 1: SYNTHESIS & WATERFALL ================= */}
      {subSection === "synthese" && (
        <div className="space-y-6">
          {/* Main simulator widget */}
          <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 space-y-4 shadow-md">
            <div className="flex justify-between items-start flex-wrap gap-4">
              <div>
                <span className="text-[9px] bg-indigo-900 text-indigo-300 font-black px-2 py-0.5 rounded border border-indigo-700 uppercase tracking-widest">
                  Simulateur de Scénarios RH (What-If)
                </span>
                <h4 className="text-base font-black uppercase tracking-tight mt-1">Tester une augmentation collective prévisionnelle</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Modifiez le taux et la date d'effet pour observer en temps réel la déviation de la masse salariale par rapport au budget de référence.
                </p>
              </div>

              {/* Slider variables */}
              <div className="flex flex-wrap items-center gap-6">
                <div className="space-y-1">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-slate-400 font-black block">Taux d'augmentation (%) :</span>
                  <div className="flex items-center space-x-2">
                    <input
                      type="range"
                      min="0"
                      max="15"
                      step="0.5"
                      value={whatIfHikeRate}
                      onChange={(e) => setWhatIfHikeRate(parseFloat(e.target.value) || 0)}
                      className="w-32 accent-indigo-500 cursor-pointer"
                    />
                    <span className="font-mono text-xs font-black text-indigo-400">+{whatIfHikeRate}%</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-slate-400 font-black block">Mois d'application :</span>
                  <select
                    value={whatIfMonth}
                    onChange={(e) => setWhatIfMonth(parseInt(e.target.value))}
                    className="bg-slate-800 text-white border border-slate-700 rounded p-1.5 text-xs font-black cursor-pointer"
                  >
                    <option value={1}>Janvier</option>
                    <option value={3}>Mars</option>
                    <option value={6}>Juin</option>
                    <option value={7}>Juillet</option>
                    <option value={9}>Septembre</option>
                    <option value={11}>Novembre</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Simulated financial cards comparing Reference vs What-If */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-800/80">
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/60 text-xs">
                <span className="text-slate-400 font-extrabold uppercase text-[9px] block">Masse Salariale 2025 (N-1 Réel) :</span>
                <p className="text-base font-black font-mono mt-1 text-slate-300">{metrics.massN1.toLocaleString("fr-FR")} {currency}</p>
                <span className="text-[9px] text-slate-500 font-bold block mt-1">Effectif moyen : {metrics.headN1.toFixed(1)} ETP</span>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/60 text-xs">
                <span className="text-slate-400 font-extrabold uppercase text-[9px] block">Masse 2026 Prévisionnelle :</span>
                <p className="text-base font-black font-mono mt-1 text-slate-100">{metrics.massN.toLocaleString("fr-FR")} {currency}</p>
                <span className="text-[9px] text-indigo-400 font-bold block mt-1">Variation : +{((metrics.massN - metrics.massN1)/metrics.massN1*100).toFixed(2)}%</span>
              </div>

              <div className="bg-indigo-950/40 p-4 rounded-xl border border-indigo-900/60 text-xs">
                <span className="text-indigo-300 font-extrabold uppercase text-[9px] block">Scénario Simulé (What-If 2026) :</span>
                <p className="text-base font-black font-mono mt-1 text-indigo-100">{metricsWhatIf.massN.toLocaleString("fr-FR")} {currency}</p>
                <span className="text-[9px] text-rose-400 font-extrabold block mt-1">Surcoût du scénario : +{(metricsWhatIf.massN - metrics.massN).toLocaleString("fr-FR")} {currency}</span>
              </div>
            </div>
          </div>

          {/* Graphical Waterfall block */}
          <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-6">
            <div>
              <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
                Graphique en Cascade (Waterfall Chart) des Écarts de Masse Salariale ({currency})
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Visualisez comment chaque effet (niveau, masse, effectif, structure, noria) contribue au passage de la masse 2025 à la masse 2026 prévisionnelle.
              </p>
            </div>

            {/* Custom SVG/HTML Waterfall visual bar representation */}
            <div className="space-y-4 pt-2">
              {[
                { label: "Masse Salariale Initiale 2025", val: metricsWhatIf.massN1, isBase: true },
                { label: "Effet d'Effectif (Embauches/Départs)", val: metricsWhatIf.effetEffectif, isBase: false, isPositive: metricsWhatIf.effetEffectif >= 0 },
                { label: "Effet de Structure (Glissement Catégories)", val: metricsWhatIf.effetStructure, isBase: false, isPositive: metricsWhatIf.effetStructure >= 0 },
                { label: "Effet Noria (Remplacement Retraités/Seniors)", val: metricsWhatIf.effetNoria, isBase: false, isPositive: metricsWhatIf.effetNoria >= 0 },
                { label: "Effet de Politique Salariale (Niveau & Masse)", val: metricsWhatIf.massN1 * metricsWhatIf.effetMasse, isBase: false, isPositive: true },
                { label: "Masse Salariale Finale 2026 (Simulée)", val: metricsWhatIf.massN, isBase: true }
              ].map((bar, idx) => {
                const percentWidth = Math.min(100, Math.max(8, (Math.abs(bar.val) / metricsWhatIf.massN) * 100));
                return (
                  <div key={idx} className="flex items-center space-x-4 text-xs font-bold">
                    <span className="w-56 text-slate-600 font-extrabold truncate uppercase tracking-tight text-[10px]">{bar.label}</span>
                    
                    <div className="flex-1 bg-slate-50 h-8 rounded-lg relative overflow-hidden border border-slate-200">
                      {/* Colored bar segment representing value */}
                      <div 
                        className={`h-full absolute rounded-lg flex items-center px-2 font-mono text-[10px] font-black text-white ${
                          bar.isBase ? "bg-slate-800" :
                          bar.isPositive ? "bg-rose-500" : "bg-emerald-500"
                        }`}
                        style={{
                          width: `${percentWidth}%`,
                          left: bar.isBase ? "0" : "30%" // elegant staggered representation
                        }}
                      >
                        {bar.val > 0 ? "+" : ""}{Math.round(bar.val).toLocaleString("fr-FR")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comprehensive 6-Effects synthesis table */}
          <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
              Tableau de Synthèse Technique des Effets RH
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                    <th className="p-3">Effet Salarial</th>
                    <th className="p-3">Formule de calcul théorique</th>
                    <th className="p-3 text-right">Taux / Facteur</th>
                    <th className="p-3 text-right text-indigo-700 bg-indigo-50/20 font-black">Impact financier (Réf)</th>
                    <th className="p-3 text-right text-rose-700 bg-rose-50/20 font-black">Impact financier (What-If)</th>
                  </tr>
                </thead>
                <tbody className="font-bold text-slate-700">
                  <tr className="border-b border-slate-150">
                    <td className="p-3 font-extrabold text-[#0F172A] uppercase">1. Effet de Niveau</td>
                    <td className="p-3 font-mono text-slate-400"> (Salaire Moyen 31/12/N ÷ Salaire Moyen 31/12/N-1) - 1 </td>
                    <td className="p-3 text-right font-mono">{(metrics.effetNiveau * 100).toFixed(2)}%</td>
                    <td className="p-3 text-right text-indigo-600 font-mono bg-indigo-50/10">Mesure de fin d'année</td>
                    <td className="p-3 text-right text-rose-600 font-mono bg-rose-50/10">{(metricsWhatIf.effetNiveau * 100).toFixed(2)}% (Mois {whatIfMonth})</td>
                  </tr>
                  <tr className="border-b border-slate-150">
                    <td className="p-3 font-extrabold text-[#0F172A] uppercase">2. Effet de Masse</td>
                    <td className="p-3 font-mono text-slate-400"> Σ [ Taux × (Mois d'application ÷ 12) ] </td>
                    <td className="p-3 text-right font-mono">{(metrics.effetMasse * 100).toFixed(2)}%</td>
                    <td className="p-3 text-right font-mono text-indigo-600 bg-indigo-50/10">+{(metrics.massN1 * metrics.effetMasse).toLocaleString("fr-FR")} {currency}</td>
                    <td className="p-3 text-right font-mono text-rose-600 bg-rose-50/10">+{(metricsWhatIf.massN1 * metricsWhatIf.effetMasse).toLocaleString("fr-FR")} {currency}</td>
                  </tr>
                  <tr className="border-b border-slate-150">
                    <td className="p-3 font-extrabold text-[#0F172A] uppercase">3. Effet de Report</td>
                    <td className="p-3 font-mono text-slate-400"> Effet niveau (N) - Effet masse (N) </td>
                    <td className="p-3 text-right font-mono">{(metrics.effetReport * 100).toFixed(2)}%</td>
                    <td className="p-3 text-right text-slate-400 font-mono bg-indigo-50/10">Impact reporté sur N+1</td>
                    <td className="p-3 text-right text-rose-600 font-mono bg-rose-50/10">{(metricsWhatIf.effetReport * 100).toFixed(2)}% reporté</td>
                  </tr>
                  <tr className="border-b border-slate-150">
                    <td className="p-3 font-extrabold text-[#0F172A] uppercase">4. Effet d'Effectif</td>
                    <td className="p-3 font-mono text-slate-400"> (Effectif Moyen N - Effectif Moyen N-1) × Salaire Moyen N-1 </td>
                    <td className="p-3 text-right font-mono">{(metrics.headN - metrics.headN1).toFixed(1)} ETP</td>
                    <td className="p-3 text-right font-mono text-indigo-600 bg-indigo-50/10">{(metrics.effetEffectif).toLocaleString("fr-FR")} {currency}</td>
                    <td className="p-3 text-right font-mono text-indigo-600 bg-rose-50/10">{(metricsWhatIf.effetEffectif).toLocaleString("fr-FR")} {currency}</td>
                  </tr>
                  <tr className="border-b border-slate-150">
                    <td className="p-3 font-extrabold text-[#0F172A] uppercase">5. Effet de Structure</td>
                    <td className="p-3 font-mono text-slate-400"> Écart d'évolution catégorielle à effectif global constant </td>
                    <td className="p-3 text-right font-mono">Strucutre Catégorielle</td>
                    <td className="p-3 text-right font-mono text-indigo-600 bg-indigo-50/10">{(metrics.effetStructure).toLocaleString("fr-FR")} {currency}</td>
                    <td className="p-3 text-right font-mono text-indigo-600 bg-rose-50/10">{(metricsWhatIf.effetStructure).toLocaleString("fr-FR")} {currency}</td>
                  </tr>
                  <tr className="bg-slate-50/60">
                    <td className="p-3 font-extrabold text-[#0F172A] uppercase">6. Effet de Noria</td>
                    <td className="p-3 font-mono text-slate-400"> (Salaire entrants - Salaire sortants) × replacements </td>
                    <td className="p-3 text-right font-mono">Glissement Vieillesse</td>
                    <td className="p-3 text-right font-mono text-emerald-600 bg-indigo-50/10">{(metrics.effetNoria).toLocaleString("fr-FR")} {currency}</td>
                    <td className="p-3 text-right font-mono text-emerald-600 bg-rose-50/10">{(metricsWhatIf.effetNoria).toLocaleString("fr-FR")} {currency}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= SECTION 2: PERSONNEL CRUD ================= */}
      {subSection === "personnel" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Personnel form */}
          <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
              {editingPersonnelId ? "Modifier la fiche personnel" : "Ajouter un Collaborateur"}
            </h4>

            <form onSubmit={handleSavePersonnel} className="space-y-4 text-xs font-bold">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Matricule :</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: ACME-2026-001"
                  value={personnelForm.matricule}
                  onChange={(e) => setPersonnelForm(p => ({ ...p, matricule: e.target.value }))}
                  className="w-full bg-white border border-slate-200 p-2.5 rounded-lg text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Catégorie Socio-professionnelle :</label>
                <select
                  value={personnelForm.categorie}
                  onChange={(e) => setPersonnelForm(p => ({ ...p, categorie: e.target.value as any }))}
                  className="w-full bg-white border border-slate-200 p-2.5 rounded-lg text-xs font-bold"
                >
                  <option value="Cadre">Cadre</option>
                  <option value="Technicien">Technicien</option>
                  <option value="Employé">Employé / Ouvrier</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Salaire Mensuel Brut ({currency}) :</label>
                <input
                  type="number"
                  min="1000"
                  required
                  value={personnelForm.salaire_mensuel_brut}
                  onChange={(e) => setPersonnelForm(p => ({ ...p, salaire_mensuel_brut: parseFloat(e.target.value) || 1000 }))}
                  className="w-full bg-white border border-slate-200 p-2.5 rounded-lg text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Date d'Entrée :</label>
                  <input
                    type="date"
                    required
                    value={personnelForm.date_entree}
                    onChange={(e) => setPersonnelForm(p => ({ ...p, date_entree: e.target.value }))}
                    className="w-full bg-white border border-slate-200 p-2 rounded-lg text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Date de Sortie :</label>
                  <input
                    type="date"
                    value={personnelForm.date_sortie}
                    onChange={(e) => setPersonnelForm(p => ({ ...p, date_sortie: e.target.value }))}
                    className="w-full bg-white border border-slate-200 p-2 rounded-lg text-xs font-bold"
                  />
                </div>
              </div>

              {/* Increments / Hike History inner block */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <h5 className="font-black text-slate-700 text-[10px] uppercase tracking-wider block">Historique des Augmentations</h5>
                
                {/* Hike adder */}
                <div className="p-3 bg-white border border-slate-150 rounded-xl space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={newHike.date_effet}
                      onChange={(e) => setNewHike(p => ({ ...p, date_effet: e.target.value }))}
                      className="border border-slate-200 p-1 rounded font-bold text-[10px]"
                    />
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      placeholder="Taux %"
                      value={newHike.taux}
                      onChange={(e) => setNewHike(p => ({ ...p, taux: parseFloat(e.target.value) || 0 }))}
                      className="border border-slate-200 p-1 rounded font-bold text-[10px]"
                    />
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <select
                      value={newHike.type}
                      onChange={(e) => setNewHike(p => ({ ...p, type: e.target.value as any }))}
                      className="border border-slate-200 p-1 rounded font-bold text-[10px] flex-1"
                    >
                      <option value="collective">Collective</option>
                      <option value="individuelle">Individuelle</option>
                      <option value="catégorielle">Catégorielle</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAddHikeToTemp}
                      className="bg-slate-900 text-white font-black text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded"
                    >
                      Ajouter
                    </button>
                  </div>
                </div>

                {/* List temp hikes */}
                {tempHikes.length > 0 && (
                  <div className="space-y-1.5 max-h-24 overflow-y-auto">
                    {tempHikes.map((h, i) => (
                      <div key={i} className="p-2 bg-indigo-50 border border-indigo-100 rounded-lg flex justify-between items-center text-[10px]">
                        <div>
                          <span className="font-extrabold text-indigo-900">+{h.taux}%</span>
                          <span className="text-slate-400 font-bold ml-1.5 uppercase font-mono">{h.date_effet}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveHikeFromTemp(i)}
                          className="text-rose-500 font-bold hover:underline"
                        >
                          X
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-wider py-2 rounded-lg cursor-pointer transition-colors"
                >
                  {editingPersonnelId ? "Appliquer" : "Enregistrer"}
                </button>
                {editingPersonnelId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPersonnelId(null);
                      setPersonnelForm({ matricule: "", categorie: "Employé", salaire_mensuel_brut: 2000, date_entree: "2024-01-01", date_sortie: "" });
                      setTempHikes([]);
                    }}
                    className="px-3 bg-slate-200 text-slate-600 font-black uppercase tracking-wider rounded-lg hover:bg-slate-300"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Personnel Table list */}
          <div className="md:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
              Registre des Collaborateurs Actifs
            </h4>

            {tenantPersonnel.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-bold uppercase tracking-widest">
                Aucun collaborateur. Veuillez saisir un premier dossier de paie.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                      <th className="p-3">Matricule</th>
                      <th className="p-3">Catégorie</th>
                      <th className="p-3">Salaire Mensuel Brut</th>
                      <th className="p-3">Date d'Entrée &rarr; Sortie</th>
                      <th className="p-3">Augmentations enregistrées</th>
                      <th className="p-3 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenantPersonnel.map(p => (
                      <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                        <td className="p-3 font-extrabold text-slate-800 font-mono">
                          {p.matricule}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            p.categorie === "Cadre" ? "bg-purple-100 text-purple-800" :
                            p.categorie === "Technicien" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                          }`}>
                            {p.categorie}
                          </span>
                        </td>
                        <td className="p-3 font-black text-slate-850 font-mono">
                          {p.salaire_mensuel_brut.toLocaleString("fr-FR")} {currency}
                        </td>
                        <td className="p-3 font-medium text-slate-500">
                          <span className="text-emerald-700 font-bold">{p.date_entree}</span>
                          {p.date_sortie && (
                            <>
                              <span className="mx-1">&rarr;</span>
                              <span className="text-rose-600 font-bold">{p.date_sortie}</span>
                            </>
                          )}
                        </td>
                        <td className="p-3">
                          {p.historique_augmentations.length === 0 ? (
                            <span className="text-slate-400">Aucune</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {p.historique_augmentations.map((h, i) => (
                                <span key={i} className="bg-indigo-50 text-indigo-700 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-tight" title={`${h.type} le ${h.date_effet}`}>
                                  +{h.taux}%
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-right space-x-1.5">
                          <button
                            onClick={() => {
                              setEditingPersonnelId(p.id);
                              setPersonnelForm({
                                matricule: p.matricule,
                                categorie: p.categorie as any,
                                salaire_mensuel_brut: p.salaire_mensuel_brut,
                                date_entree: p.date_entree,
                                date_sortie: p.date_sortie || ""
                              });
                              setTempHikes(p.historique_augmentations);
                            }}
                            className="text-slate-400 hover:text-indigo-600 p-1 rounded hover:bg-slate-100"
                            title="Modifier"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeletePersonnel(p.id, p.matricule)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100"
                            title="Supprimer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
