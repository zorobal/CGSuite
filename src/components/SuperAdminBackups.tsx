import React, { useState } from "react";
import { Database, HardDrive, Play, RefreshCw, Trash2, Download, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { Tenant } from "../types";

interface BackupRecord {
  id: string;
  tenantId: string;
  tenantName: string;
  date: string;
  size: string;
  file: string;
  tables: number;
  status: string;
}

interface SuperAdminBackupsProps {
  tenants: Tenant[];
  backups: BackupRecord[];
  setBackups: React.Dispatch<React.SetStateAction<BackupRecord[]>>;
  onAddAuditLog: (action: string, target: string, tenantId?: string) => void;
  setFeedback: (msg: string | null) => void;
}

export default function SuperAdminBackups({
  tenants,
  backups,
  setBackups,
  onAddAuditLog,
  setFeedback
}: SuperAdminBackupsProps) {
  const [selectedTenantBackup, setSelectedTenantBackup] = useState<string>("all");
  const [targetTenantId, setTargetTenantId] = useState<string>(tenants[0]?.id || "");
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoringBackupId, setRestoringBackupId] = useState<string | null>(null);
  const [restorationLogs, setRestorationLogs] = useState<string[]>([]);

  const handleCreateBackup = () => {
    const tenant = tenants.find(t => t.id === targetTenantId);
    if (!tenant) return;

    const newBackup: BackupRecord = {
      id: `backup-${Date.now()}`,
      tenantId: tenant.id,
      tenantName: tenant.name,
      date: new Date().toISOString().replace("T", " ").substring(0, 16),
      size: `${(Math.random() * 3 + 1).toFixed(1)} MB`,
      file: `backup_${tenant.dbSchema}_${new Date().toISOString().substring(0, 10)}.sql`,
      tables: (tenant.contractModules?.length || 0) * 2 + 4,
      status: "Validé & Chiffré AES-256"
    };

    setBackups(prev => [newBackup, ...prev]);
    onAddAuditLog("DATABASE_BACKUP_CREATED", `Génération d'un point de sauvegarde SQL pour ${tenant.name}. Fichier : ${newBackup.file}`, tenant.id);
    setFeedback(`Sauvegarde générée avec succès pour l'entreprise ${tenant.name}.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleRestoreBackup = (backupId: string) => {
    const backup = backups.find(b => b.id === backupId);
    if (!backup) return;

    setRestoringBackupId(backupId);
    setIsRestoring(true);
    setRestorationLogs([]);

    const steps = [
      `[1/5] Connexion sécurisée au schéma "${backup.tenantId}"... Succès.`,
      `[2/5] Gel temporaire du tenant "${backup.tenantName}" & Déconnexion forcée des administrateurs actifs`,
      `[3/5] Analyse du fichier dump "${backup.file}" (${backup.size}) - Lecture des métadonnées de structure`,
      `[4/5] Restauration des ${backup.tables} tables relationnelles SQL et ré-indexation des clés primaires`,
      `[5/5] Libération du verrou sur le tenant, notification au cabinet de support et reprise des services`
    ];

    let currentStepIdx = 0;
    const interval = setInterval(() => {
      if (currentStepIdx < steps.length) {
        setRestorationLogs(prev => [...prev, steps[currentStepIdx]]);
        currentStepIdx++;
      } else {
        clearInterval(interval);
        setIsRestoring(false);
        setRestoringBackupId(null);
        onAddAuditLog("DATABASE_RESTORATION_COMPLETED", `Restauration complète effectuée avec succès pour ${backup.tenantName} depuis le dump ${backup.file}`, backup.tenantId);
        setFeedback(`Restauration de la base effectuée avec succès pour ${backup.tenantName}.`);
        setTimeout(() => setFeedback(null), 3500);
      }
    }, 1000);
  };

  const handleDeleteBackup = (backupId: string) => {
    const backup = backups.find(b => b.id === backupId);
    if (!backup) return;

    if (confirm(`Supprimer définitivement la sauvegarde "${backup.file}" ? Cette action libérera ${backup.size} sur le serveur.`)) {
      setBackups(prev => prev.filter(b => b.id !== backupId));
      onAddAuditLog("DATABASE_BACKUP_DELETED", `Suppression définitive du point de sauvegarde : ${backup.file}`, backup.tenantId);
    }
  };

  const filteredBackups = selectedTenantBackup === "all"
    ? backups
    : backups.filter(b => b.tenantId === selectedTenantBackup);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Info */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2 text-indigo-400">
            <HardDrive size={16} />
            <span className="text-[10px] uppercase font-black tracking-widest">Contrôle des Instances Logiques</span>
          </div>
          <h3 className="text-sm font-black mt-1 uppercase tracking-tight">Sauvegardes & Restitutions de Base de Données</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Générez des instantanés SQL, restaurez une instance isolée à un état antérieur, ou purgez l'espace de stockage.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Card: Instant Backup Generation */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div>
            <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block">Nouvel Instantané SQL</span>
            <p className="text-[10px] text-slate-400 mt-0.5 font-medium leading-relaxed">
              Sélectionnez une entreprise pour figer son schéma relationnel et exporter un dump complet.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Entreprise Cliente</label>
              <select
                value={targetTenantId}
                onChange={(e) => setTargetTenantId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-bold bg-slate-50 text-[#0F172A] focus:outline-hidden"
              >
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleCreateBackup}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 shadow-md cursor-pointer"
            >
              <Database size={13} />
              <span>Générer la sauvegarde SQL</span>
            </button>
          </div>

          <div className="p-3.5 bg-amber-50 border border-amber-100 rounded-2xl flex items-start space-x-2 font-medium">
            <Info className="text-amber-600 shrink-0 mt-0.5" size={14} />
            <p className="text-[9px] text-amber-700 leading-normal">
              <strong>Politique automatique :</strong> Un backup SQL quotidien de chaque tenant est effectué à 02:00 UTC, chiffré en AES-256 avec une période de rétention stricte de 30 jours (RGPD).
            </p>
          </div>
        </div>

        {/* Right Card: Backups history */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider">Points de Restauration Disponibles</span>
            
            <select
              value={selectedTenantBackup}
              onChange={(e) => setSelectedTenantBackup(e.target.value)}
              className="px-2.5 py-1.5 text-[10px] border border-slate-200 rounded-lg font-bold bg-slate-50 text-[#0F172A]"
            >
              <option value="all">Toutes les entreprises</option>
              {tenants.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Restoration Terminal Overlay */}
          {isRestoring && (
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-[10.5px] space-y-2 text-slate-300">
              <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
                <RefreshCw size={12} className="text-indigo-400 animate-spin" />
                <span className="font-bold text-white uppercase tracking-wider text-[9px]">Restauration de base de données en cours</span>
              </div>
              <div className="space-y-1 h-32 overflow-y-auto pt-1 leading-normal">
                {restorationLogs.map((log, idx) => (
                  <div key={idx} className="flex items-start space-x-1">
                    <span className="text-emerald-500">✔</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Backups Table */}
          <div className="overflow-x-auto border border-slate-100 rounded-2xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Tenant</th>
                  <th className="px-4 py-3">Fichier SQL Dump</th>
                  <th className="px-4 py-3">Tables</th>
                  <th className="px-4 py-3">Poids</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBackups.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-bold">
                      Aucun point de sauvegarde détecté pour cette entreprise.
                    </td>
                  </tr>
                ) : (
                  filteredBackups.map((bk) => (
                    <tr key={bk.id} className="hover:bg-slate-50/50 border-b border-slate-100">
                      <td className="px-4 py-3 text-slate-400 font-medium">{bk.date}</td>
                      <td className="px-4 py-3 font-black text-slate-700">{bk.tenantName}</td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-500 font-bold">{bk.file}</td>
                      <td className="px-4 py-3 font-bold text-slate-500">{bk.tables} tables</td>
                      <td className="px-4 py-3 font-bold text-slate-600">{bk.size}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-bold rounded-md">
                          {bk.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          <button
                            onClick={() => handleRestoreBackup(bk.id)}
                            disabled={isRestoring}
                            title="Lancer la restauration complète"
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase rounded-lg transition-all flex items-center space-x-1 cursor-pointer"
                          >
                            <RefreshCw size={10} className={isRestoring && restoringBackupId === bk.id ? "animate-spin" : ""} />
                            <span>Restaurer</span>
                          </button>
                          
                          <button
                            onClick={() => {
                              alert(`📥 Téléchargement simulé du dump SQL : ${bk.file}`);
                              onAddAuditLog("BACKUP_DOWNLOAD", `Téléchargement du fichier de sauvegarde : ${bk.file}`, bk.tenantId);
                            }}
                            title="Télécharger l'archive SQL"
                            className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-lg border border-slate-200 transition-all cursor-pointer"
                          >
                            <Download size={12} />
                          </button>

                          <button
                            onClick={() => handleDeleteBackup(bk.id)}
                            title="Purger de l'espace disque"
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-all cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
