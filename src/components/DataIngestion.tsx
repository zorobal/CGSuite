import React, { useState } from "react";
import { Tenant, SaisieNativeRecord, ServiceType } from "../types";
import { 
  Database, Upload, Eye, Check, AlertTriangle, 
  FileSpreadsheet, Image as ImageIcon, CreditCard, RefreshCw, Plus, Trash
} from "lucide-react";

interface DataIngestionProps {
  currentTenant: Tenant;
  saisieRecords: SaisieNativeRecord[];
  onUpdateSaisieRecords: (records: SaisieNativeRecord[]) => void;
  onAddAuditLog: (action: string, target: string) => void;
  currency?: string;
  permissions?: any;
}

export default function DataIngestion({
  currentTenant,
  saisieRecords,
  onUpdateSaisieRecords,
  onAddAuditLog,
  currency = "F CFA",
  permissions
}: DataIngestionProps) {
  const [ingestionMode, setIngestionMode] = useState<"erp" | "saisie">(currentTenant.hasERP ? "erp" : "saisie");
  
  // Direct Saisie Form State
  const [recordType, setRecordType] = useState<"Vente" | "Achat" | "Charge" | "Paie" | "Trésorerie">("Achat");
  const [recordLabel, setRecordLabel] = useState("");
  const [recordAmount, setRecordAmount] = useState("");
  const [recordService, setRecordService] = useState<ServiceType>("Production");

  // Excel CSV Sim State
  const [csvFileName, setCsvFileName] = useState("");
  const [csvRecordsCount, setCsvRecordsCount] = useState<number | null>(null);
  const [csvAnomalies, setCsvAnomalies] = useState<string[]>([]);
  const [importingCsv, setImportingCsv] = useState(false);

  // OCR Simulator state
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrSuccess, setOcrSuccess] = useState(false);
  const [scannedImageName, setScannedImageName] = useState("");

  const tenantRecords = saisieRecords.filter(r => r.tenantId === currentTenant.id);

  // ERP Sync simulate
  const [syncing, setSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);

  const handleSyncERP = () => {
    setSyncing(true);
    setSyncSuccess(false);
    setTimeout(() => {
      setSyncing(false);
      setSyncSuccess(true);
      onAddAuditLog("ERP_SYNC_MANUAL", `Synchronisation complète avec ${currentTenant.erpType}`);
    }, 2000);
  };

  // Add native direct record
  const handleAddSaisie = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordLabel || !recordAmount) return;

    const amt = parseFloat(recordAmount);
    if (isNaN(amt)) return;

    const newRec: SaisieNativeRecord = {
      id: `saisie-custom-${Date.now()}`,
      tenantId: currentTenant.id,
      type: recordType,
      label: recordLabel,
      amount: amt,
      date: new Date().toISOString().split("T")[0],
      service: recordService,
      author: "Client Saisie Native",
      status: "Contrôlé"
    };

    onUpdateSaisieRecords([...saisieRecords, newRec]);
    onAddAuditLog("ADD_SAISIE_NATIVE_DIRECT", `${recordType} : ${recordLabel} (${amt} ${currency})`);

    setRecordLabel("");
    setRecordAmount("");
  };

  // Delete direct record
  const handleDeleteRecord = (id: string) => {
    const updated = saisieRecords.filter(r => r.id !== id);
    onUpdateSaisieRecords(updated);
    onAddAuditLog("DELETE_SAISIE_NATIVE", `Suppression de l'écriture : ${id}`);
  };

  // Simulate Excel Drag & Drop Import
  const handleFileDropSimulate = () => {
    setImportingCsv(true);
    setCsvAnomalies([]);
    setTimeout(() => {
      setCsvFileName("balance_comptable_juin_2026.csv");
      setCsvRecordsCount(48);
      // Simulate detection of structural accounting anomalies
      setCsvAnomalies([
        "Ligne 12: Compte 627800 non mappé dans le plan analytique. Corrigé automatiquement vers 'Charges Diverses'.",
        `Ligne 34: Montant exceptionnel détecté (18 500 ${currency} sur Fournitures Bureau). Vigilance recommandée.`
      ]);
      setImportingCsv(false);
      onAddAuditLog("EXCEL_IMPORT_SIMULATION", "Balance de Juin importée avec 48 écritures.");
    }, 1500);
  };

  // Simulate OCR scanner
  const handleOcrSimulate = (invoiceType: "farine" | "energie") => {
    setOcrScanning(true);
    setOcrSuccess(false);
    setScannedImageName(invoiceType === "farine" ? "facture_moulin_seigle.png" : "facture_edf_juin.pdf");

    setTimeout(() => {
      const newRec: SaisieNativeRecord = {
        id: `saisie-ocr-${Date.now()}`,
        tenantId: currentTenant.id,
        type: "Achat",
        label: invoiceType === "farine" ? "Achat Farine - Moulin d'Or" : "Énergie Fournil - EDF Pro",
        amount: invoiceType === "farine" ? 1450 : 1200,
        date: new Date().toISOString().split("T")[0],
        service: "Production",
        author: "Scan OCR Smart",
        status: "Contrôlé",
        ocrExtractedData: {
          merchant: invoiceType === "farine" ? "Moulin d'Or SARL" : "EDF Entreprises",
          taxAmount: invoiceType === "farine" ? "82.50" : "110.00",
          confidenceScore: 0.97
        }
      };

      onUpdateSaisieRecords([...saisieRecords, newRec]);
      onAddAuditLog("OCR_SCAN_AUTO", `Facture extraite : ${newRec.label}`);
      setOcrScanning(false);
      setOcrSuccess(true);
    }, 1500);
  };

  return (
    <div className="space-y-8">
      {/* Tab controls */}
      <div className="flex bg-slate-100 p-1 rounded-xl w-fit border border-slate-200">
        <button
          onClick={() => setIngestionMode("erp")}
          className={`px-4 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
            ingestionMode === "erp"
              ? "bg-white text-indigo-600 shadow-sm"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Scénario A : Client avec ERP
        </button>
        <button
          onClick={() => setIngestionMode("saisie")}
          className={`px-4 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
            ingestionMode === "saisie"
              ? "bg-white text-indigo-600 shadow-sm"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Scénario B : Client sans ERP (Saisie Native)
        </button>
      </div>

      {/* ================= SCENARIO A: CONNECTORS ERP ================= */}
      {ingestionMode === "erp" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex justify-between items-start flex-wrap gap-4">
                <div>
                  <h3 className="font-black text-[#0F172A] text-base uppercase tracking-tight">Connecteurs Applicatifs Natifs</h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium">Flux d'importations automatisés de la balance générale, de la paie et des budgets.</p>
                </div>
                <button
                  onClick={handleSyncERP}
                  disabled={syncing}
                  className="flex items-center space-x-2 bg-indigo-600 text-white font-black uppercase tracking-wider py-2.5 px-4 rounded text-[10px] hover:bg-indigo-700 transition-colors cursor-pointer shadow-sm"
                >
                  <RefreshCw size={13} className={syncing ? "animate-spin" : ""} />
                  <span>{syncing ? "Sychronisation..." : "Synchroniser maintenant"}</span>
                </button>
              </div>

              {syncSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800 flex items-center space-x-2 font-medium">
                  <Check size={16} className="text-emerald-600" />
                  <span>Synchronisation réussie avec {currentTenant.erpType || "l'ERP"} ! Toutes les données d'écritures du mois ont été consolidées.</span>
                </div>
              )}

              {/* Status card */}
              <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
                    <Database size={24} />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-[#0F172A] uppercase tracking-tight">{currentTenant.erpType || "Système Standard connecté"}</h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wide mt-1">Statut : Actif &bull; Fréquence : Toutes les 24h</p>
                  </div>
                </div>
                <span className="bg-emerald-50 text-emerald-700 text-[9px] px-2.5 py-1 rounded border border-emerald-200 font-black uppercase tracking-wider">Connecté</span>
              </div>
            </div>

            {/* ERP Synchronization Logs */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Journal des Synchronisations ERP</h3>
              <div className="space-y-3 font-mono text-[10px] text-slate-400 font-bold">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span>[2026-07-13 23:00:00] Sync Odoo Balance - 145 écritures importées</span>
                  <span className="text-emerald-600 font-black">SUCCÈS</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span>[2026-07-12 23:00:00] Sync Odoo Balance - 132 écritures importées</span>
                  <span className="text-emerald-600 font-black">SUCCÈS</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span>[2026-07-11 23:04:15] Re-mapping clé de répartition analytique</span>
                  <span className="text-indigo-600 font-black">INFO</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 h-fit">
            <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Moteur de Réconciliation</h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">Vérification de la concordance de la comptabilité analytique avec le grand livre de l'ERP.</p>
            <div className="p-4 bg-indigo-50 text-indigo-900 text-xs rounded-xl border border-indigo-100 space-y-2 leading-relaxed">
              <p className="font-black uppercase tracking-wider text-[10px]">Mappage d'écriture intelligent :</p>
              <p className="font-medium">CGSuite compare automatiquement les numéros de comptes et les codes analytiques de l'ERP pour éliminer les doubles saisies.</p>
            </div>
          </div>
        </div>
      )}

      {/* ================= SCENARIO B: SAISIE NATIVE (NO ERP) ================= */}
      {ingestionMode === "saisie" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Direct manual entry table */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-black text-[#0F172A] text-base uppercase tracking-tight">Écritures Directes de Saisie Native</h3>
              <p className="text-xs text-slate-500 font-medium">Adapté aux clients sans infrastructure comptable ERP. Ces écritures alimentent à 100% les dashboards analytiques.</p>

              {tenantRecords.length === 0 ? (
                <p className="text-slate-400 text-center py-8 text-xs font-bold uppercase tracking-wider">Aucune écriture enregistrée par Saisie Native.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left">
                    <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Nature</th>
                        <th className="px-6 py-3.5">Libellé</th>
                        <th className="px-6 py-3.5 text-right">Montant</th>
                        <th className="px-6 py-3.5">Origine / Date</th>
                        <th className="px-6 py-3.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
                      {tenantRecords.map(rec => (
                        <tr key={rec.id} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                              rec.type === "Vente" ? "bg-emerald-50 text-emerald-700" :
                              rec.type === "Achat" ? "bg-amber-50 text-amber-700" : "bg-indigo-50 text-indigo-700"
                            }`}>
                              {rec.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-bold text-[#0F172A] uppercase tracking-tight text-xs">{rec.label}</td>
                          <td className="px-6 py-4 text-right font-black text-[#0F172A]">{rec.amount.toLocaleString("fr-FR")} {currency}</td>
                          <td className="px-6 py-4 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                            {rec.author} <span className="font-mono text-slate-300">({rec.date})</span>
                          </td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => handleDeleteRecord(rec.id)}
                              className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                            >
                              <Trash size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Simulated Excel CSV and bank feeds connectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* CSV Importer */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="text-indigo-600" size={20} />
                  <h4 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Gabarits Excel & CSV</h4>
                </div>
                <p className="text-xs text-slate-500 font-medium">Importez des balances d'écritures brutes avec contrôle d'intégrité à l'intégration.</p>
                
                {csvFileName ? (
                  <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-xs space-y-2">
                    <p className="font-black text-indigo-800 flex items-center uppercase tracking-wide text-[10px]">
                      <Check size={14} className="mr-1" />
                      Fichier intégré : {csvFileName}
                    </p>
                    <p className="text-[11px] text-indigo-900 font-bold">{csvRecordsCount} lignes de comptes comptabilisées.</p>
                    {csvAnomalies.length > 0 && (
                      <div className="border-t border-indigo-100 pt-2 text-[10px] text-amber-800 space-y-1">
                        <p className="font-black uppercase">Anomalies et contrôles de cohérence :</p>
                        {csvAnomalies.map((anom, idx) => (
                          <p key={idx} className="font-medium">• {anom}</p>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button
                      onClick={handleFileDropSimulate}
                      disabled={importingCsv}
                      className="w-full border-2 border-dashed border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/10 p-6 rounded-xl text-center cursor-pointer transition-all space-y-2"
                    >
                      <Upload className="mx-auto text-slate-400" size={24} />
                      <p className="text-xs font-black text-[#0F172A] uppercase tracking-wider">
                        {importingCsv ? "Intégration et validation en cours..." : "Intégrer directement une balance Excel"}
                      </p>
                    </button>
                    <p className="text-[9px] text-slate-400 font-bold leading-normal uppercase">
                      💡 Aide de saisie : L'outil effectue un contrôle de cohérence FEC et comptabilise automatiquement les lignes équilibrées en base de production.
                    </p>
                  </div>
                )}
              </div>

              {/* OCR Scanner */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2">
                  <ImageIcon className="text-indigo-600" size={20} />
                  <h4 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Numérisation Facture OCR</h4>
                </div>
                <p className="text-xs text-slate-500 font-medium">Capturez des justificatifs d'achat et laissez l'IA extraire la date, la TVA et les tiers.</p>
                
                {ocrScanning ? (
                  <div className="p-6 text-center space-y-2">
                    <RefreshCw className="mx-auto text-indigo-600 animate-spin" size={24} />
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Lecture optique de la facture...</p>
                  </div>
                ) : ocrSuccess ? (
                  <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-xs space-y-2 text-indigo-950">
                    <p className="font-black flex items-center uppercase tracking-wide text-[10px]">
                      <Check size={14} className="mr-1" />
                      OCR Succès : {scannedImageName}
                    </p>
                    <p className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">Montant extrait : 1 450,00 {currency} &bull; Confiance : 97%</p>
                    <button 
                      onClick={() => setOcrSuccess(false)}
                      className="text-[10px] text-indigo-600 font-black hover:underline block pt-1 uppercase tracking-widest cursor-pointer"
                    >
                      Scanner une autre facture
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleOcrSimulate("farine")}
                      className="p-3 bg-slate-50 hover:bg-slate-100 text-xs rounded-xl text-left font-black text-[#0F172A] border border-slate-200 cursor-pointer uppercase tracking-tight"
                    >
                      Facture Farine Bio
                    </button>
                    <button
                      onClick={() => handleOcrSimulate("energie")}
                      className="p-3 bg-slate-50 hover:bg-slate-100 text-xs rounded-xl text-left font-black text-[#0F172A] border border-slate-200 cursor-pointer uppercase tracking-tight"
                    >
                      Facture EDF Pro
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Saisie Native input sidebar form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit space-y-5">
            <div>
              <h3 className="font-black text-[#0F172A] text-xs uppercase tracking-wider">Saisie Directe Native</h3>
              <p className="text-xs text-slate-500 mt-1 font-medium">Générer rapidement des écritures sans tableur d'importation.</p>
            </div>

            <form onSubmit={handleAddSaisie} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Nature de l'écriture</label>
                <select
                  value={recordType}
                  onChange={(e) => setRecordType(e.target.value as any)}
                  className="mt-1.5 block w-full pl-3 pr-10 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 bg-white font-bold"
                >
                  <option value="Achat">Achat / Dépense</option>
                  <option value="Vente">Vente / Produit</option>
                  <option value="Charge">Charge opérationnelle</option>
                  <option value="Paie">Paie / Rémunération</option>
                  <option value="Trésorerie">Flux de Trésorerie</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Intitulé de la dépense/recette</label>
                <input
                  type="text"
                  placeholder="Ex : Réparation Four Principal"
                  required
                  value={recordLabel}
                  onChange={(e) => setRecordLabel(e.target.value)}
                  className="mt-1.5 block w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Montant ({currency})</label>
                <input
                  type="number"
                  placeholder="Ex : 2500"
                  required
                  value={recordAmount}
                  onChange={(e) => setRecordAmount(e.target.value)}
                  className="mt-1.5 block w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Service concerné</label>
                <select
                  value={recordService}
                  onChange={(e) => setRecordService(e.target.value as ServiceType)}
                  className="mt-1.5 block w-full pl-3 pr-10 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 bg-white font-bold"
                >
                  <option value="RH">RH</option>
                  <option value="Production">Production</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center space-x-2 bg-indigo-600 text-white py-3 px-4 rounded font-black uppercase tracking-wider hover:bg-indigo-700 transition-colors text-[10px] cursor-pointer shadow-sm mt-2"
              >
                <Plus size={15} />
                <span>Ajouter l'écriture</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
