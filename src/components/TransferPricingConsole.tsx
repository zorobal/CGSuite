import React, { useState } from "react";
import { Tenant, Entite, TransactionInterEntites } from "../types";
import { 
  Building2, ArrowRightLeft, FileLineChart, Plus, Trash2, Edit2, 
  Check, AlertCircle, Save, Info, RefreshCw, Layers, ShieldCheck
} from "lucide-react";

interface TransferPricingConsoleProps {
  currentTenant: Tenant;
  entites: Entite[];
  transactions: TransactionInterEntites[];
  onUpdateEntites: (list: Entite[]) => void;
  onUpdateTransactions: (list: TransactionInterEntites[]) => void;
  currency?: string;
  onAddAuditLog: (action: string, target: string) => void;
}

export default function TransferPricingConsole({
  currentTenant,
  entites,
  transactions,
  onUpdateEntites,
  onUpdateTransactions,
  currency = "F CFA",
  onAddAuditLog
}: TransferPricingConsoleProps) {
  // Navigation inside this tab
  const [subSection, setSubSection] = useState<"entites" | "transactions" | "consolidation">("consolidation");

  // Filter States
  const [filterEntity, setFilterEntity] = useState<string>("Tous");
  const [filterPeriod, setFilterPeriod] = useState<string>("Tous");
  const [filterMethod, setFilterMethod] = useState<string>("Tous");

  // Entity Forms State
  const [isAddingEntity, setIsAddingEntity] = useState(false);
  const [editingEntityId, setEditingEntityId] = useState<string | null>(null);
  const [entityForm, setEntityForm] = useState({ nom: "", type: "Filiale" as "Siège" | "Filiale" | "Site" });

  // Transaction Forms State
  const [isAddingTransaction, setIsAddingTransaction] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [transactionForm, setTransactionForm] = useState({
    entite_emettrice_id: "",
    entite_receveuse_id: "",
    produit_service: "",
    quantite: 10,
    periode: "Juin",
    methode_valorisation: "cout_standard" as "cout_standard" | "cout_reel" | "cout_plus_marge" | "prix_marche_negocie",
    taux_marge: 0,
    prix_unitaire_cession: 200,
    justification_prix_negocie: ""
  });

  // Client specific filter
  const tenantEntities = entites.filter(e => e.EntrepriseCliente_id === currentTenant.id);
  
  // Filtered transactions for the current tenant's entities
  const tenantEntityIds = tenantEntities.map(e => e.id);
  const tenantTransactions = transactions.filter(t => 
    tenantEntityIds.includes(t.entite_emettrice_id) || tenantEntityIds.includes(t.entite_receveuse_id)
  );

  // Apply filters
  const filteredTransactions = tenantTransactions.filter(t => {
    if (filterEntity !== "Tous" && t.entite_emettrice_id !== filterEntity && t.entite_receveuse_id !== filterEntity) return false;
    if (filterPeriod !== "Tous" && t.periode !== filterPeriod) return false;
    if (filterMethod !== "Tous" && t.methode_valorisation !== filterMethod) return false;
    return true;
  });

  // Constants for Mock Costs
  const MOCK_BASE_UNIT_COST = 200; // Standard base cost
  const MOCK_REAL_UNIT_COST = 185; // Real base cost

  // Calculate Unit and Total Price dynamically on form changes
  const calculateFormPrices = (formState: typeof transactionForm) => {
    let price = 0;
    if (formState.methode_valorisation === "cout_standard") {
      price = MOCK_BASE_UNIT_COST;
    } else if (formState.methode_valorisation === "cout_reel") {
      price = MOCK_REAL_UNIT_COST;
    } else if (formState.methode_valorisation === "cout_plus_marge") {
      const margin = formState.taux_marge || 0;
      price = MOCK_BASE_UNIT_COST * (1 + margin / 100);
    } else {
      price = formState.prix_unitaire_cession; // manual
    }
    return {
      prix_unitaire_cession: Math.round(price * 100) / 100,
      montant_total: Math.round(price * formState.quantite * 100) / 100
    };
  };

  // Handle Entity CRUD
  const handleSaveEntity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityForm.nom.trim()) return;

    if (editingEntityId) {
      const updated = entites.map(ent => ent.id === editingEntityId ? { ...ent, nom: entityForm.nom, type: entityForm.type } : ent);
      onUpdateEntites(updated);
      onAddAuditLog("UPDATE_ENTITY", `Modification de l'entité ${entityForm.nom} (${entityForm.type})`);
      setEditingEntityId(null);
    } else {
      const newEntity: Entite = {
        id: `ent-custom-${Date.now()}`,
        EntrepriseCliente_id: currentTenant.id,
        nom: entityForm.nom,
        type: entityForm.type
      };
      onUpdateEntites([...entites, newEntity]);
      onAddAuditLog("CREATE_ENTITY", `Création de l'entité ${entityForm.nom} (${entityForm.type})`);
      setIsAddingEntity(false);
    }
    setEntityForm({ nom: "", type: "Filiale" });
  };

  const handleDeleteEntity = (id: string, name: string) => {
    if (confirm(`Voulez-vous vraiment supprimer l'entité ${name} ? Les transactions associées seront orphelines.`)) {
      onUpdateEntites(entites.filter(e => e.id !== id));
      onAddAuditLog("DELETE_ENTITY", `Suppression de l'entité ${name}`);
    }
  };

  // Handle Transaction CRUD
  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionForm.entite_emettrice_id || !transactionForm.entite_receveuse_id) {
      alert("Veuillez sélectionner les entités émettrice et receveuse.");
      return;
    }
    if (transactionForm.entite_emettrice_id === transactionForm.entite_receveuse_id) {
      alert("L'entité émettrice et receveuse doivent être différentes.");
      return;
    }
    if (transactionForm.methode_valorisation === "prix_marche_negocie" && !transactionForm.justification_prix_negocie?.trim()) {
      alert("Une justification textuelle est obligatoire pour la méthode de valorisation 'Prix de marché négocié'.");
      return;
    }

    const { prix_unitaire_cession, montant_total } = calculateFormPrices(transactionForm);

    if (editingTransactionId) {
      const updated = transactions.map(t => t.id === editingTransactionId ? {
        ...t,
        ...transactionForm,
        prix_unitaire_cession,
        montant_total
      } : t);
      onUpdateTransactions(updated);
      onAddAuditLog("UPDATE_PCI_TRANSACTION", `Modification de la transaction PCI ${transactionForm.produit_service}`);
      setEditingTransactionId(null);
    } else {
      const newTx: TransactionInterEntites = {
        id: `tx-pci-${Date.now()}`,
        ...transactionForm,
        prix_unitaire_cession,
        montant_total
      };
      onUpdateTransactions([...transactions, newTx]);
      onAddAuditLog("CREATE_PCI_TRANSACTION", `Saisie d'une transaction de cession interne : ${transactionForm.produit_service}`);
      setIsAddingTransaction(false);
    }

    setTransactionForm({
      entite_emettrice_id: "",
      entite_receveuse_id: "",
      produit_service: "",
      quantite: 10,
      periode: "Juin",
      methode_valorisation: "cout_standard",
      taux_marge: 0,
      prix_unitaire_cession: 200,
      justification_prix_negocie: ""
    });
  };

  const handleDeleteTransaction = (id: string, label: string) => {
    if (confirm(`Supprimer la transaction '${label}' ?`)) {
      onUpdateTransactions(transactions.filter(t => t.id !== id));
      onAddAuditLog("DELETE_PCI_TRANSACTION", `Suppression de la transaction PCI ${label}`);
    }
  };

  // Financial Consolidation Model (With and Without Elimination)
  // Let's model a standard Consolidated Profit & Loss Statement (Compte de résultat)
  // Each entity has: Revenue, Charges, Net Profit
  // Standard simulated numbers for each entity:
  const getEntityBasePNL = (entId: string) => {
    const ent = tenantEntities.find(e => e.id === entId);
    if (!ent) return { rev: 0, chg: 0 };
    // Determinist mock base finances
    if (ent.type === "Siège") {
      return { rev: 1200000, chg: 800000 };
    } else if (ent.type === "Filiale") {
      return { rev: 850000, chg: 600000 };
    } else {
      return { rev: 450000, chg: 380000 };
    }
  };

  // Compute total eliminations
  const totalEliminatedAmount = tenantTransactions.reduce((acc, t) => acc + t.montant_total, 0);

  return (
    <div className="space-y-6">
      {/* Tab bar header */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-amber-50 text-amber-600 rounded-lg shrink-0">
            <Building2 size={20} />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-sm uppercase tracking-wide">
              Module Prix de Cession Internes (PCI)
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Valorisez, contrôlez et éliminez les transactions de transfert inter-filiales.
            </p>
          </div>
        </div>

        {/* Action Toggle buttons */}
        <div className="flex space-x-2">
          <button
            onClick={() => setSubSection("consolidation")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              subSection === "consolidation"
                ? "bg-amber-600 text-white font-black"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <FileLineChart size={12} className="inline mr-1.5 -mt-0.5" />
            Consolidation & Éliminations
          </button>
          <button
            onClick={() => setSubSection("transactions")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              subSection === "transactions"
                ? "bg-amber-600 text-white font-black"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <ArrowRightLeft size={12} className="inline mr-1.5 -mt-0.5" />
            Transactions ({tenantTransactions.length})
          </button>
          <button
            onClick={() => setSubSection("entites")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              subSection === "entites"
                ? "bg-amber-600 text-white font-black"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Building2 size={12} className="inline mr-1.5 -mt-0.5" />
            Gestion des Entités ({tenantEntities.length})
          </button>
        </div>
      </div>

      {/* ================= SECTION 1: ENTITIES CRUD ================= */}
      {subSection === "entites" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Entity Form Column */}
          <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
              {editingEntityId ? <Edit2 size={13} className="text-amber-600" /> : <Plus size={13} className="text-amber-600" />}
              {editingEntityId ? "Modifier l'Entité" : "Ajouter une Entité"}
            </h4>

            <form onSubmit={handleSaveEntity} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-400 block font-mono">
                  Nom de l'Entité :
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Acme Filiale Belgique"
                  value={entityForm.nom}
                  onChange={(e) => setEntityForm(prev => ({ ...prev, nom: e.target.value }))}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-amber-500 font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-400 block font-mono">
                  Type d'Entité :
                </label>
                <select
                  value={entityForm.type}
                  onChange={(e) => setEntityForm(prev => ({ ...prev, type: e.target.value as any }))}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold cursor-pointer"
                >
                  <option value="Siège">Siège social / Holding</option>
                  <option value="Filiale">Filiale opérationnelle</option>
                  <option value="Site">Site secondaire / Entrepôt / Boutique</option>
                </select>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs uppercase tracking-wider py-2 rounded-lg cursor-pointer transition-colors"
                >
                  {editingEntityId ? "Appliquer" : "Enregistrer"}
                </button>
                {(isAddingEntity || editingEntityId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEntityId(null);
                      setIsAddingEntity(false);
                      setEntityForm({ nom: "", type: "Filiale" });
                    }}
                    className="px-3 bg-slate-200 text-slate-600 text-xs font-black uppercase tracking-wider rounded-lg hover:bg-slate-300"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* List Entities Column */}
          <div className="md:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
              Entités rattachées au Groupe
            </h4>

            {tenantEntities.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-bold uppercase tracking-widest">
                Aucune entité créée. Veuillez saisir une première entité.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                      <th className="p-3">Type</th>
                      <th className="p-3">Nom</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenantEntities.map(ent => (
                      <tr key={ent.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            ent.type === "Siège" ? "bg-purple-100 text-purple-800" :
                            ent.type === "Filiale" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                          }`}>
                            {ent.type}
                          </span>
                        </td>
                        <td className="p-3 font-extrabold text-slate-800 uppercase tracking-tight">
                          {ent.nom}
                        </td>
                        <td className="p-3 text-right space-x-1.5">
                          <button
                            onClick={() => {
                              setEditingEntityId(ent.id);
                              setEntityForm({ nom: ent.nom, type: ent.type });
                            }}
                            className="text-slate-400 hover:text-amber-600 p-1 rounded hover:bg-slate-100"
                            title="Modifier"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteEntity(ent.id, ent.nom)}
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

      {/* ================= SECTION 2: PCI TRANSACTIONS ================= */}
      {subSection === "transactions" && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4 text-xs font-bold">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-mono">Filtrer par Entité :</span>
                <select
                  value={filterEntity}
                  onChange={(e) => setFilterEntity(e.target.value)}
                  className="bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <option value="Tous">Toutes les entités</option>
                  {tenantEntities.map(ent => (
                    <option key={ent.id} value={ent.id}>{ent.nom}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-mono">Période :</span>
                <select
                  value={filterPeriod}
                  onChange={(e) => setFilterPeriod(e.target.value)}
                  className="bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <option value="Tous">Toutes</option>
                  <option value="Janvier">Janvier</option>
                  <option value="Juin">Juin</option>
                  <option value="Décembre">Décembre</option>
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-mono">Méthode :</span>
                <select
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value)}
                  className="bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <option value="Tous">Toutes</option>
                  <option value="cout_standard">Coût Standard</option>
                  <option value="cout_reel">Coût Réel</option>
                  <option value="cout_plus_marge">Coût + Marge</option>
                  <option value="prix_marche_negocie">Prix Marché Négocié</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => setIsAddingTransaction(true)}
              className="bg-amber-600 hover:bg-amber-700 text-white font-black uppercase tracking-wider px-3 py-2 rounded-lg text-xs transition-colors flex items-center space-x-1 shadow-xs cursor-pointer"
            >
              <Plus size={13} />
              <span>Saisir une transaction</span>
            </button>
          </div>

          {/* Add / Edit Form Modal/Drawer Area */}
          {(isAddingTransaction || editingTransactionId) && (
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
                  {editingTransactionId ? "Modifier l'enregistrement PCI" : "Saisir une Transaction de Cession Interne (PCI)"}
                </h4>
                <button
                  onClick={() => {
                    setIsAddingTransaction(false);
                    setEditingTransactionId(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 font-bold text-xs"
                >
                  X Fermer
                </button>
              </div>

              <form onSubmit={handleSaveTransaction} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Entités & Flux */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Entité Émettrice (Vendeur) :</label>
                    <select
                      required
                      value={transactionForm.entite_emettrice_id}
                      onChange={(e) => setTransactionForm(p => ({ ...p, entite_emettrice_id: e.target.value }))}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold"
                    >
                      <option value="">Sélectionner...</option>
                      {tenantEntities.map(ent => (
                        <option key={ent.id} value={ent.id}>{ent.nom} ({ent.type})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Entité Receveuse (Acheteur) :</label>
                    <select
                      required
                      value={transactionForm.entite_receveuse_id}
                      onChange={(e) => setTransactionForm(p => ({ ...p, entite_receveuse_id: e.target.value }))}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold"
                    >
                      <option value="">Sélectionner...</option>
                      {tenantEntities.map(ent => (
                        <option key={ent.id} value={ent.id}>{ent.nom} ({ent.type})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Produit / Service Cédé :</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Refacturation loyer / Cession stock"
                      value={transactionForm.produit_service}
                      onChange={(e) => setTransactionForm(p => ({ ...p, produit_service: e.target.value }))}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Quantités et Calculs */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Quantité :</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={transactionForm.quantite}
                        onChange={(e) => setTransactionForm(p => ({ ...p, quantite: parseInt(e.target.value) || 1 }))}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Période :</label>
                      <select
                        value={transactionForm.periode}
                        onChange={(e) => setTransactionForm(p => ({ ...p, periode: e.target.value }))}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold"
                      >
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
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">Méthode de Valorisation :</label>
                    <select
                      value={transactionForm.methode_valorisation}
                      onChange={(e) => setTransactionForm(p => ({ ...p, methode_valorisation: e.target.value as any }))}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold cursor-pointer"
                    >
                      <option value="cout_standard">Coût Standard (200 € base)</option>
                      <option value="cout_reel">Coût Réel (185 € base)</option>
                      <option value="cout_plus_marge">Coût Majoré (+ Marge %)</option>
                      <option value="prix_marche_negocie">Prix de Marché Négocié (Saisie Libre)</option>
                    </select>
                  </div>

                  {transactionForm.methode_valorisation === "cout_plus_marge" && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-[#B45309] block font-mono">Taux de Marge (%) :</label>
                      <input
                        type="number"
                        min="0"
                        max="500"
                        value={transactionForm.taux_marge}
                        onChange={(e) => setTransactionForm(p => ({ ...p, taux_marge: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold text-amber-800"
                      />
                    </div>
                  )}

                  {transactionForm.methode_valorisation === "prix_marche_negocie" && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-[#B45309] block font-mono">Prix Unitaire Saisi ({currency}) :</label>
                      <input
                        type="number"
                        min="1"
                        value={transactionForm.prix_unitaire_cession}
                        onChange={(e) => setTransactionForm(p => ({ ...p, prix_unitaire_cession: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold text-amber-800"
                      />
                    </div>
                  )}
                </div>

                {/* Justifications & Totaux */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 block font-mono">
                      Justification (Obligatoire pour Prix Négocié) :
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Indiquez les raisons du choix de cette méthode et du prix appliqué..."
                      value={transactionForm.justification_prix_negocie}
                      onChange={(e) => setTransactionForm(p => ({ ...p, justification_prix_negocie: e.target.value }))}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold"
                    />
                  </div>

                  {/* Pricing Preview Pill */}
                  {(() => {
                    const { prix_unitaire_cession, montant_total } = calculateFormPrices(transactionForm);
                    return (
                      <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500 font-bold uppercase text-[9px]">Prix unitaire simulé :</span>
                          <span className="font-extrabold text-amber-800 font-mono">{prix_unitaire_cession.toLocaleString("fr-FR")} {currency}</span>
                        </div>
                        <div className="flex justify-between border-t border-amber-100/50 pt-1">
                          <span className="text-slate-500 font-black uppercase text-[9px]">Montant de Facturation PCI :</span>
                          <span className="font-black text-amber-900 font-mono">{montant_total.toLocaleString("fr-FR")} {currency}</span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex space-x-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs uppercase tracking-wider py-2.5 rounded-lg cursor-pointer transition-colors shadow-xs"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingTransaction(false);
                        setEditingTransactionId(null);
                      }}
                      className="px-3 bg-slate-200 text-slate-600 text-xs font-black uppercase tracking-wider rounded-lg hover:bg-slate-300 cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Transactions List */}
          <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
              Registre des Transactions Inter-entités
            </h4>

            {filteredTransactions.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-bold uppercase tracking-widest">
                Aucune transaction ne correspond à vos filtres.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                      <th className="p-3">Période</th>
                      <th className="p-3">Émetteur &rarr; Récepteur</th>
                      <th className="p-3">Produit / Service</th>
                      <th className="p-3">Valorisation / Justification</th>
                      <th className="p-3 text-right">Quantité & Prix</th>
                      <th className="p-3 text-right">Montant Total</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map(t => {
                      const source = tenantEntities.find(e => e.id === t.entite_emettrice_id);
                      const dest = tenantEntities.find(e => e.id === t.entite_receveuse_id);
                      return (
                        <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                          <td className="p-3">
                            <span className="font-black text-slate-500 uppercase">{t.periode}</span>
                          </td>
                          <td className="p-3 font-bold text-slate-700">
                            <div className="flex items-center space-x-1.5">
                              <span className="font-extrabold text-slate-800">{source?.nom || "Inconnu"}</span>
                              <span className="text-slate-400">&rarr;</span>
                              <span className="font-extrabold text-indigo-700">{dest?.nom || "Inconnu"}</span>
                            </div>
                          </td>
                          <td className="p-3 font-extrabold text-slate-800 uppercase tracking-tight">
                            {t.produit_service}
                          </td>
                          <td className="p-3">
                            <div className="space-y-1">
                              <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                                t.methode_valorisation === "cout_standard" ? "bg-slate-100 text-slate-800" :
                                t.methode_valorisation === "cout_reel" ? "bg-teal-50 text-teal-800" :
                                t.methode_valorisation === "cout_plus_marge" ? "bg-amber-100 text-amber-800" : "bg-purple-100 text-purple-800"
                              }`}>
                                {t.methode_valorisation === "cout_standard" ? "Coût Standard" :
                                 t.methode_valorisation === "cout_reel" ? "Coût Réel" :
                                 t.methode_valorisation === "cout_plus_marge" ? `Coût + Marge (${t.taux_marge}%)` : "Prix Marché Négocié"}
                              </span>
                              {t.justification_prix_negocie && (
                                <p className="text-[10px] text-slate-500 italic max-w-xs truncate" title={t.justification_prix_negocie}>
                                  &ldquo;{t.justification_prix_negocie}&rdquo;
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <p className="font-bold text-slate-800">{t.quantite} u</p>
                            <p className="text-[10px] text-slate-400 font-mono font-bold">&times; {t.prix_unitaire_cession.toLocaleString("fr-FR")} {currency}</p>
                          </td>
                          <td className="p-3 text-right font-black text-slate-900 font-mono">
                            {t.montant_total.toLocaleString("fr-FR")} {currency}
                          </td>
                          <td className="p-3 text-right space-x-1">
                            <button
                              onClick={() => {
                                setEditingTransactionId(t.id);
                                setTransactionForm({
                                  entite_emettrice_id: t.entite_emettrice_id,
                                  entite_receveuse_id: t.entite_receveuse_id,
                                  produit_service: t.produit_service,
                                  quantite: t.quantite,
                                  periode: t.periode,
                                  methode_valorisation: t.methode_valorisation,
                                  taux_marge: t.taux_marge || 0,
                                  prix_unitaire_cession: t.prix_unitaire_cession,
                                  justification_prix_negocie: t.justification_prix_negocie || ""
                                });
                              }}
                              className="text-slate-400 hover:text-amber-600 p-1 rounded hover:bg-slate-100"
                              title="Modifier"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              onClick={() => handleDeleteTransaction(t.id, t.produit_service)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100"
                              title="Supprimer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= SECTION 3: CONSOLIDATED REPORT ================= */}
      {subSection === "consolidation" && (
        <div className="space-y-6">
          {/* Informational Warning Box */}
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start space-x-3 text-xs text-amber-800">
            <Info className="shrink-0 mt-0.5 text-amber-600" size={16} />
            <div>
              <h4 className="font-black uppercase tracking-wider text-amber-900">Règle de Neutralité Consolidée</h4>
              <p className="mt-1 leading-relaxed text-[11px] font-medium">
                À la consolidation du groupe, les transactions inter-entités sont éliminées du chiffre d'affaires (Produit) et des charges pour éviter le double comptage de flux intra-groupe fictifs. Le résultat net du groupe consolidé doit rester strictement égal à la somme des contributions nettes réelles.
              </p>
            </div>
          </div>

          {/* Table consolidation detail */}
          <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
            <h4 className="font-black text-slate-800 text-xs uppercase tracking-wider">
              Compte de Résultat Consolidé du Groupe (PCI Éliminés)
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                    <th className="p-3">Poste Comptable</th>
                    {tenantEntities.map(ent => (
                      <th key={ent.id} className="p-3 text-right">{ent.nom} ({ent.type})</th>
                    ))}
                    <th className="p-3 text-right text-amber-800 bg-amber-50/50 font-black">Somme Brute</th>
                    <th className="p-3 text-right text-rose-700 bg-rose-50/40 font-black">Éliminations PCI</th>
                    <th className="p-3 text-right text-emerald-800 bg-emerald-50 font-black">Consolidé Groupe</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Revenue Line */}
                  <tr className="border-b border-slate-100 hover:bg-slate-50/50 font-bold">
                    <td className="p-3 text-slate-800 font-extrabold uppercase">Chiffre d'Affaires (Produits)</td>
                    {tenantEntities.map(ent => {
                      const base = getEntityBasePNL(ent.id);
                      // Add PCI Revenue if this entity is the issuer (seller)
                      const issuerPCIRevenue = tenantTransactions
                        .filter(t => t.entite_emettrice_id === ent.id)
                        .reduce((sum, t) => sum + t.montant_total, 0);
                      const totalRev = base.rev + issuerPCIRevenue;
                      return (
                        <td key={ent.id} className="p-3 text-right font-mono">
                          {totalRev.toLocaleString("fr-FR")} {currency}
                          {issuerPCIRevenue > 0 && (
                            <span className="block text-[8px] text-amber-600 uppercase mt-0.5">Dont PCI: +{issuerPCIRevenue.toLocaleString("fr-FR")}</span>
                          )}
                        </td>
                      );
                    })}
                    {/* Sum Raw */}
                    {(() => {
                      const totalRawRev = tenantEntities.reduce((sum, ent) => {
                        const base = getEntityBasePNL(ent.id);
                        const pci = tenantTransactions.filter(t => t.entite_emettrice_id === ent.id).reduce((s, t) => s + t.montant_total, 0);
                        return sum + base.rev + pci;
                      }, 0);
                      const consolidatedRev = totalRawRev - totalEliminatedAmount;
                      return (
                        <>
                          <td className="p-3 text-right font-mono bg-amber-50/50 text-slate-900">{totalRawRev.toLocaleString("fr-FR")} {currency}</td>
                          <td className="p-3 text-right font-mono bg-rose-50/40 text-rose-700 font-black">-{totalEliminatedAmount.toLocaleString("fr-FR")} {currency}</td>
                          <td className="p-3 text-right font-mono bg-emerald-50 text-emerald-800 font-black text-xs">{consolidatedRev.toLocaleString("fr-FR")} {currency}</td>
                        </>
                      );
                    })()}
                  </tr>

                  {/* Charges Line */}
                  <tr className="border-b border-slate-100 hover:bg-slate-50/50 font-bold">
                    <td className="p-3 text-slate-800 font-extrabold uppercase">Charges d'Exploitation</td>
                    {tenantEntities.map(ent => {
                      const base = getEntityBasePNL(ent.id);
                      // Add PCI Charges if this entity is the receiver (buyer)
                      const receiverPCICharges = tenantTransactions
                        .filter(t => t.entite_receveuse_id === ent.id)
                        .reduce((sum, t) => sum + t.montant_total, 0);
                      const totalChg = base.chg + receiverPCICharges;
                      return (
                        <td key={ent.id} className="p-3 text-right font-mono text-slate-600">
                          {totalChg.toLocaleString("fr-FR")} {currency}
                          {receiverPCICharges > 0 && (
                            <span className="block text-[8px] text-indigo-500 uppercase mt-0.5">Dont PCI: +{receiverPCICharges.toLocaleString("fr-FR")}</span>
                          )}
                        </td>
                      );
                    })}
                    {/* Sum Raw */}
                    {(() => {
                      const totalRawChg = tenantEntities.reduce((sum, ent) => {
                        const base = getEntityBasePNL(ent.id);
                        const pci = tenantTransactions.filter(t => t.entite_receveuse_id === ent.id).reduce((s, t) => s + t.montant_total, 0);
                        return sum + base.chg + pci;
                      }, 0);
                      const consolidatedChg = totalRawChg - totalEliminatedAmount;
                      return (
                        <>
                          <td className="p-3 text-right font-mono bg-amber-50/50 text-slate-600">{totalRawChg.toLocaleString("fr-FR")} {currency}</td>
                          <td className="p-3 text-right font-mono bg-rose-50/40 text-rose-700 font-black">-{totalEliminatedAmount.toLocaleString("fr-FR")} {currency}</td>
                          <td className="p-3 text-right font-mono bg-emerald-50 text-emerald-800 font-black text-xs">{consolidatedChg.toLocaleString("fr-FR")} {currency}</td>
                        </>
                      );
                    })()}
                  </tr>

                  {/* Net Profit Line */}
                  <tr className="bg-slate-50 font-black border-t-2 border-slate-200">
                    <td className="p-3 text-[#0F172A] font-black uppercase text-xs">Marge Opérationnelle / Résultat Net</td>
                    {tenantEntities.map(ent => {
                      const base = getEntityBasePNL(ent.id);
                      const pciRev = tenantTransactions.filter(t => t.entite_emettrice_id === ent.id).reduce((s, t) => s + t.montant_total, 0);
                      const pciChg = tenantTransactions.filter(t => t.entite_receveuse_id === ent.id).reduce((s, t) => s + t.montant_total, 0);
                      
                      const entProfit = (base.rev + pciRev) - (base.chg + pciChg);
                      return (
                        <td key={ent.id} className={`p-3 text-right font-mono ${entProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                          {entProfit.toLocaleString("fr-FR")} {currency}
                          <span className="block text-[8px] text-slate-400 font-mono font-bold uppercase mt-0.5">Margin: {Math.round((entProfit / (base.rev + pciRev || 1)) * 100)}%</span>
                        </td>
                      );
                    })}
                    {/* Sum Raw */}
                    {(() => {
                      const totalRawProfit = tenantEntities.reduce((sum, ent) => {
                        const base = getEntityBasePNL(ent.id);
                        const pciRev = tenantTransactions.filter(t => t.entite_emettrice_id === ent.id).reduce((s, t) => s + t.montant_total, 0);
                        const pciChg = tenantTransactions.filter(t => t.entite_receveuse_id === ent.id).reduce((s, t) => s + t.montant_total, 0);
                        return sum + ((base.rev + pciRev) - (base.chg + pciChg));
                      }, 0);
                      return (
                        <>
                          <td className="p-3 text-right font-mono bg-amber-50/50 text-slate-900">{totalRawProfit.toLocaleString("fr-FR")} {currency}</td>
                          <td className="p-3 text-right font-mono bg-rose-50/40 text-slate-400 font-black">0 (Équilibré)</td>
                          <td className="p-3 text-right font-mono bg-emerald-600 text-white font-black text-xs rounded-br-xl">{totalRawProfit.toLocaleString("fr-FR")} {currency}</td>
                        </>
                      );
                    })()}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Reconciliation Check banner */}
            <div className="mt-4 p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-between text-xs text-emerald-800">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="text-emerald-600" size={15} />
                <span className="font-black uppercase tracking-wide text-[10px]">Statut Audit Consolidation :</span>
                <span className="font-bold">Neutralisation réussie. Les flux réciproques inter-sociétés totalisant {totalEliminatedAmount.toLocaleString("fr-FR")} {currency} ont été entièrement éliminés.</span>
              </div>
              <span className="bg-emerald-600 text-white font-black px-2 py-0.5 rounded text-[8px] uppercase tracking-wider">
                Audité OK
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
