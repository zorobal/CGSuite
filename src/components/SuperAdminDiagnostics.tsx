import React, { useState, useEffect } from "react";
import { Server, HelpCircle, Activity, Radio, Send, CheckSquare, Info, ShieldCheck, Cpu } from "lucide-react";
import { Tenant, User, AuditLog } from "../types";

interface TicketRecord {
  id: string;
  tenantName: string;
  title: string;
  message: string;
  date: string;
  status: string;
  reply: string;
}

interface SuperAdminDiagnosticsProps {
  tenants: Tenant[];
  users: User[];
  auditLogs: AuditLog[];
  onAddAuditLog: (action: string, target: string, tenantId?: string) => void;
  setFeedback: (msg: string | null) => void;
  initialTab?: "supervision" | "support";
}

export default function SuperAdminDiagnostics({
  tenants,
  users,
  auditLogs,
  onAddAuditLog,
  setFeedback,
  initialTab
}: SuperAdminDiagnosticsProps) {
  const [activeSubTab, setActiveSubTab] = useState<"supervision" | "support">("supervision");

  useEffect(() => {
    if (initialTab) {
      setActiveSubTab(initialTab);
    }
  }, [initialTab]);

  // Latency test simulator
  const [dbLatency, setDbLatency] = useState(12);
  const [isTestingLatency, setIsTestingLatency] = useState(false);

  // Tickets local state
  const [tickets, setTickets] = useState<TicketRecord[]>([
    { id: "t1", tenantName: "Louise SAS", title: "Erreur de clé de répartition analytique", message: "Bonjour, la clé de répartition pour les services généraux refuse de s'appliquer à 100%. Pouvez-vous vérifier notre schéma analytique ?", date: "2026-07-13", status: "Ouvert", reply: "" },
    { id: "t2", tenantName: "Carrefour SAS", title: "Lenteur lors de l'import SAP S/4HANA", message: "Bonjour, notre import comptable met plus de 45 secondes à être traité sur notre instance ce matin.", date: "2026-07-12", status: "Résolu", reply: "Bonjour. Nous avons optimisé la mise en cache de l'API de connectivité. Les imports prennent désormais moins de 2 secondes." }
  ]);
  const [ticketReplyText, setTicketReplyText] = useState<Record<string, string>>({});

  // SQL logs stream simulator
  const [sqlLogs, setSqlLogs] = useState<string[]>([
    "[09:30:15] [INFO] Request GET /api/budgets/tenant-louise",
    "[09:30:16] [SQL] SELECT * FROM budgets WHERE tenant_id = 'tenant-louise'",
    "[09:30:16] [SQL] SELECT * FROM budget_lines WHERE budget_id = 'b-louise-2026'",
    "[09:31:02] [INFO] JWT Session authenticated for Louise SAS (LOUISE_ADMIN)",
    "[09:32:45] [SQL] INSERT INTO audit_logs (tenant_id, action) VALUES ('tenant-carrefour', 'IMPORT_SAP')"
  ]);
  const [isStreaming, setIsStreaming] = useState(true);

  // Auto-generate streaming SQL logs
  useEffect(() => {
    if (!isStreaming) return;
    const interval = setInterval(() => {
      const operations = [
        "SELECT * FROM cost_centers WHERE tenant_id = 'tenant-louise'",
        "SELECT * FROM allocation_keys WHERE tenant_id = 'tenant-louise' AND is_active = true",
        "INSERT INTO audit_logs (user_name, action) VALUES ('Cabinet Admin', 'SUPER_ADMIN_TRANSVERSE_ACCESS')",
        "SELECT * FROM budget_lines WHERE budget_id = 'b-carrefour-2026'",
        "UPDATE tenants SET status = 'Active' WHERE id = 'tenant-louise'",
        "SELECT COUNT(*) FROM users WHERE tenant_id = 'tenant-carrefour'"
      ];
      const randomOp = operations[Math.floor(Math.random() * operations.length)];
      const now = new Date().toLocaleTimeString();
      setSqlLogs(prev => [...prev.slice(-30), `[${now}] [SQL] ${randomOp}`]);
    }, 4000);

    return () => clearInterval(interval);
  }, [isStreaming]);

  const triggerPingTest = () => {
    setIsTestingLatency(true);
    setTimeout(() => {
      setDbLatency(Math.floor(Math.random() * 5) + 10); // 10-14ms
      setIsTestingLatency(false);
      onAddAuditLog("PING_TEST_TRIGGERED", "Test de latence de la base de données master.");
    }, 800);
  };

  const handleSendReply = (ticketId: string) => {
    const text = ticketReplyText[ticketId];
    if (!text || !text.trim()) return;

    setTickets(prev => prev.map(tk => {
      if (tk.id === ticketId) {
        return { ...tk, status: "Résolu", reply: text.trim() };
      }
      return tk;
    }));

    setTicketReplyText(prev => ({ ...prev, [ticketId]: "" }));
    onAddAuditLog("SUPPORT_TICKET_REPLIED", `Réponse envoyée pour le ticket d'assistance #${ticketId}`);
    setFeedback(`Réponse enregistrée et ticket #${ticketId} marqué Résolu.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Tab Switcher */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveSubTab("supervision")}
          className={`px-4 py-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
            activeSubTab === "supervision"
              ? "border-indigo-600 text-indigo-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Server size={14} />
          <span>Supervision Technique</span>
        </button>

        <button
          onClick={() => setActiveSubTab("support")}
          className={`px-4 py-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
            activeSubTab === "support"
              ? "border-indigo-600 text-indigo-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <HelpCircle size={14} />
          <span>Diagnostics & Tickets</span>
        </button>
      </div>

      {activeSubTab === "supervision" ? (
        <div className="space-y-6">
          {/* Metrics grids */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Pool de connexion SQL</span>
              <p className="text-3xl font-black text-emerald-600 mt-2">14 <span className="text-xs text-slate-400 font-bold">/ 100</span></p>
              <span className="text-[9px] font-bold text-slate-400 block mt-1">Sain - Clés de pool optimisées</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Latence Réseau (DB)</span>
              <div className="flex items-baseline space-x-2 mt-2">
                <p className="text-3xl font-black text-[#0F172A]">{dbLatency} ms</p>
                <button
                  onClick={triggerPingTest}
                  disabled={isTestingLatency}
                  className="text-[10px] bg-slate-100 hover:bg-slate-250 border border-slate-200 px-1.5 py-0.5 rounded-md font-black uppercase text-slate-500 transition-all cursor-pointer"
                >
                  {isTestingLatency ? "..." : "Ping"}
                </button>
              </div>
              <span className="text-[9px] font-bold text-slate-400 block mt-1">Excellent - Cluster France Ouest</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Taux d'intégrité RLS</span>
              <p className="text-3xl font-black text-[#0F172A] mt-2">100%</p>
              <span className="text-[9px] font-bold text-emerald-600 block mt-1">Zéro fuite d'isolation multi-tenant</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Espace de stockage total</span>
              <p className="text-3xl font-black text-[#0F172A] mt-2">342 <span className="text-xs text-slate-400 font-bold">Mo</span></p>
              <span className="text-[9px] font-bold text-slate-400 block mt-1">Quota global : 10.0 Go</span>
            </div>
          </div>

          {/* Scrolling SQL terminal */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block">Flux d'événements et requêtes SQL</span>
                <p className="text-[10px] text-slate-400 font-medium">Capture des traces d'accès aux tables PostgreSQL.</p>
              </div>
              <button
                onClick={() => setIsStreaming(!isStreaming)}
                className={`px-3 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                  isStreaming 
                    ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100" 
                    : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                }`}
              >
                {isStreaming ? "Mettre en pause" : "Activer le flux direct"}
              </button>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 font-mono text-[10.5px] text-slate-300 space-y-1.5 h-64 overflow-y-auto leading-normal">
              {sqlLogs.map((log, idx) => {
                const isSql = log.includes("[SQL]");
                return (
                  <div key={idx} className="flex items-start space-x-2">
                    <span className="text-slate-500 font-bold">{(idx + 1).toString().padStart(2, "0")}</span>
                    <span className={isSql ? "text-indigo-400 font-black" : "text-slate-400 font-semibold"}>
                      {log}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left panel: Digital maturity index */}
          <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div>
              <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block">Indice de Maturité ERP & Digital</span>
              <p className="text-[10px] text-slate-400 mt-0.5">Matière de connectivité des tenants d'après les audits.</p>
            </div>

            <div className="space-y-3.5">
              {tenants.map(t => {
                const totalTenantUsers = users.filter(u => u.tenantId === t.id).length;
                return (
                  <div key={t.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-150 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-slate-800 text-xs">{t.name}</span>
                      <span className={`px-2 py-0.5 text-[8.5px] font-black uppercase rounded-md ${
                        t.diagnosticMaturity === "Élevé" 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                          : t.diagnosticMaturity === "Moyen"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                            : "bg-amber-50 text-amber-700 border border-amber-100"
                      }`}>
                        Maturité : {t.diagnosticMaturity || "Moyen"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                      <span>ERP : <strong>{t.hasERP ? t.erpType : "Aucun ERP connecté"}</strong></span>
                      <span>•</span>
                      <span>Admins rattachés : <strong>{totalTenantUsers}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right panel: Assistance tickets */}
          <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <span className="text-xs uppercase font-black text-[#0F172A] tracking-wider block border-b border-slate-100 pb-3">
              Tickets d'assistance et Support Cabinet
            </span>

            <div className="space-y-4 h-[420px] overflow-y-auto pr-1">
              {tickets.map(ticket => (
                <div key={ticket.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[9px] uppercase font-black tracking-wider text-slate-400">Entreprise : {ticket.tenantName}</span>
                      <h4 className="font-black text-xs text-slate-800 mt-0.5">{ticket.title}</h4>
                    </div>
                    <span className={`px-2 py-0.5 text-[9px] font-bold rounded-md ${
                      ticket.status === "Résolu" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border-rose-100"
                    }`}>
                      {ticket.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 bg-white p-3 rounded-xl border border-slate-150 font-medium leading-relaxed">
                    "{ticket.message}"
                  </p>

                  {ticket.reply ? (
                    <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-1">
                      <span className="text-[9.5px] font-black uppercase text-indigo-800 block">Réponse du SuperAdmin :</span>
                      <p className="text-[11px] text-indigo-950 font-medium leading-relaxed italic">
                        "{ticket.reply}"
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        placeholder="Rédigez votre réponse d'assistance..."
                        value={ticketReplyText[ticket.id] || ""}
                        onChange={(e) => setTicketReplyText({ ...ticketReplyText, [ticket.id]: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-slate-200 bg-white rounded-xl focus:outline-hidden resize-none leading-relaxed"
                      />
                      <div className="flex justify-end">
                        <button
                          onClick={() => handleSendReply(ticket.id)}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center space-x-1 cursor-pointer transition-all"
                        >
                          <Send size={10} />
                          <span>Envoyer la Réponse</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
