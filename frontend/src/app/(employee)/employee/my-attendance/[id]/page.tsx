'use client';

import React from 'react';
import { ArrowLeft, Check, Loader2, FileText, History, Info, ChevronLeft, Send, Pencil, Settings, Clock, ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getPortailAgentMesHeuresSupp } from '@/domains/shared/api/generated/employee/portail-agent-mes-heures-supp/portail-agent-mes-heures-supp';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface OvertimeDetail {
  id: number;
  employeeId: number;
  workDate: string;
  rateCode: string;
  hours: number;
  status: string;
  motif: string;
  commentaireChef: string | null;
  commentaireEmploye: string | null;
  casConfirmation: number | null;
  heuresConfirmees: number | null;
  updatedAt?: string;
  createdAt?: string;
  chefSecteurName?: string;
}

interface OvertimeResponseData {
  items?: OvertimeDetail[];
  data?: OvertimeDetail[];
}

export default function AttendanceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [declaration, setDeclaration] = React.useState<OvertimeDetail | null>(null);
  const [annotation, setAnnotation] = React.useState('');

  React.useEffect(() => {
    const fetchDetail = async () => {
      try {
        setLoading(true);
        const api = getPortailAgentMesHeuresSupp(axiosInstance);
        const response = await api.getV1MeOvertime();
        const data = response.data as unknown;
        const list: OvertimeDetail[] = Array.isArray(data) 
          ? data 
          : ((data as OvertimeResponseData)?.items || (data as OvertimeResponseData)?.data || []);
        
        const item = list.find((d) => d.id.toString() === id);
        setDeclaration(item || null);
      } catch (error) {
        console.error("Erreur lors du chargement du détail:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  const handleAction = async (cas: number) => {
    try {
      setSubmitting(true);
      
      const payload = {
        commentaire: cas === 2 ? annotation : "Confirmé sans annotation",
      };

      console.log(`Envoi vers /comment (ID: ${id})`, payload);
      
      try {
        const api = getPortailAgentMesHeuresSupp(axiosInstance);
        await api.patchV1MeOvertimeIdComment(Number(id), payload);
        console.log("Succès de l'appel /comment");
      } catch (err: unknown) {
        console.error("Erreur lors de l'appel API:", err);
        throw err;
      }
      
      router.push('/employee/my-attendance');
    } catch (error: unknown) {
      console.error("Erreur lors de l'action:", error);
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { data?: unknown; status?: number } };
        const errorData = axiosError.response?.data;
        const status = axiosError.response?.status;
        
        alert(`Erreur (${status}): ${typeof errorData === 'string' ? errorData : JSON.stringify(errorData) || 'Serveur indisponible'}`);
      } else {
        alert("Une erreur inattendue est survenue.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <Loader2 className="w-10 h-10 text-[#173F7A] animate-spin" />
      </div>
    );
  }

  if (!declaration) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] gap-4">
        <p className="text-slate-500 font-medium text-[15px]">Déclaration introuvable.</p>
        <Link href="/employee/my-attendance" className="px-6 py-2 bg-[#173F7A] text-white rounded-lg text-[13px] font-bold shadow-sm hover:bg-[#11274c] transition-all">
          Retour à la liste
        </Link>
      </div>
    );
  }

  const statusStr = (declaration.status || '').toLowerCase();
  const isPending = statusStr.includes('attente') || statusStr.includes('pending');
  const isValidated = statusStr.includes('validé') || statusStr.includes('validated') || statusStr.includes('valide');
  const isRefused = statusStr.includes('refus') || statusStr.includes('rejected') || statusStr.includes('rejet');
  const isNew = !statusStr || statusStr === 'new' || statusStr === 'nouvelle';

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans w-full">
      
      {/* ── MOBILE VIEW ─────────────────────────────────────────────────── */}
      <div className="md:hidden flex flex-col pb-10">
        {/* Header */}
        <div className="bg-[#173F7A] pt-12 pb-6 px-6 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button onClick={() => router.push('/employee/my-attendance')} className="text-white/80 hover:text-white transition-colors">
                <ChevronLeft size={24} />
              </button>
              <div className="flex flex-col">
                <h1 className="text-[18px] font-bold text-white tracking-tight leading-tight">Déclaration</h1>
                <p className="text-[11px] font-medium text-white/60 tracking-tight">
                  {declaration.workDate ? format(new Date(declaration.workDate), 'dd MMM. yyyy', { locale: fr }) : '25 nov. 2025'}
                </p>
              </div>
            </div>
            <div className={`px-4 py-1 rounded-full text-[12px] font-bold tracking-tight ${
              isValidated ? 'bg-green-500/20 text-green-400' : 
              isRefused ? 'bg-red-500/20 text-red-400' :
              isPending ? 'bg-orange-500/20 text-orange-400' : 
              'bg-[#3b82f633] text-[#60a5fa]'
            }`}>
              {isValidated ? 'Validée' : isRefused ? 'Refusée' : isPending ? 'En attente' : 'Nouvelle'}
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-6">
          {/* Info Banner */}
          <div className={`rounded-xl p-4 flex gap-4 shadow-sm border ${
            isValidated ? 'bg-green-50 border-green-200' : 
            isRefused ? 'bg-red-50 border-red-200' :
            isPending ? 'bg-blue-50/80 border-blue-200' : 
            'bg-blue-50/80 border-blue-200'
          }`}>
            {isValidated ? (
              <Check size={20} className="text-green-600 shrink-0 mt-0.5" />
            ) : isRefused ? (
              <ArrowLeft size={20} className="text-red-600 shrink-0 mt-0.5" />
            ) : (
              <Info size={20} className="text-blue-600 shrink-0 mt-0.5" />
            )}
            <div className="flex flex-col gap-1">
              <p className={`text-[14px] font-bold tracking-tight ${isValidated ? 'text-green-800' : isRefused ? 'text-red-800' : 'text-blue-800'}`}>
                {isValidated ? 'Déclaration corrigée et validée' : isRefused ? 'Déclaration refusée par le RH' : isPending ? 'Annotation transmise au RH' : 'Déclaration reçue'}
              </p>
              <p className={`text-[12px] font-medium leading-relaxed ${isValidated ? 'text-green-600/80' : isRefused ? 'text-red-600/80' : 'text-blue-600/80'}`}>
                {isValidated ? (
                  <>Le RH a corrigé les heures suite à votre annotation.<br />{declaration.heuresConfirmees || 2}h ont été retenues et intégrées en paie.</>
                ) : isRefused ? (
                  <>Cette déclaration a été refusée par le RH.<br />Motif : {declaration.motif || "Pas besoin de ces heures supplémentaires."}</>
                ) : isPending ? (
                  <>Le RH seul décide de la suite. Vous serez notifié du résultat.<br />Aucune autre action requise.</>
                ) : (
                  <>Le RH a également reçu cette déclaration.<br />Si tout est correct, aucune action n&apos;est requise.<br />Si vous constatez un problème, annotez ci-dessous.</>
                )}
              </p>
            </div>
          </div>

          {/* Validated Correction Section */}
          {isValidated && (
            <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm">
              <div className="p-5 border-b border-slate-50 flex items-center gap-3">
                <Settings size={18} className="text-slate-400" />
                <h2 className="text-[14px] font-bold text-slate-700 tracking-tight">Correction RH</h2>
              </div>
              <div className="p-6 flex flex-col gap-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 bg-slate-100/50 rounded-xl p-4 flex flex-col items-center gap-1 border border-slate-100">
                    <span className="text-[11px] font-bold text-slate-400">Déclaration chef</span>
                    <span className="text-[20px] font-bold text-slate-800 line-through decoration-2 decoration-slate-300">{declaration.hours || 2}h</span>
                  </div>
                  <ArrowRight size={20} className="text-slate-300 shrink-0" />
                  <div className="flex-1 bg-green-50 rounded-xl p-4 flex flex-col items-center gap-1 border border-green-100">
                    <span className="text-[11px] font-bold text-green-600">Retenues</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[20px] font-bold text-green-600">{declaration.heuresConfirmees || 2}h</span>
                      <Check size={18} className="text-green-600" strokeWidth={3} />
                    </div>
                  </div>
                </div>
                <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-3">
                  <p className="text-[11px] font-bold text-blue-600 mb-1">Motif de correction RH</p>
                  <p className="text-[12px] font-medium text-blue-800/80 leading-relaxed italic">
                    &quot;Correction suite à votre annotation. {declaration.heuresConfirmees || 2}h confirmées.&quot;
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Details Section (Hidden if Validated to match Image 2) */}
          {!isValidated && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 px-1">
                <FileText size={18} className="text-slate-400" />
                <h2 className="text-[14px] font-bold text-slate-700 tracking-tight uppercase tracking-wider">Détails de la déclaration</h2>
              </div>
              <div className="flex flex-col gap-3">
                {[
                  { label: 'Déclaré par', value: `Agent ${declaration.employeeId}` },
                  { label: 'Période', value: declaration.workDate ? format(new Date(declaration.workDate), 'dd MMM. yyyy', { locale: fr }) : 'Non spécifiée' },
                  { label: 'Heures', value: `${declaration.hours || 0}h` },
                  { label: 'Motif', value: declaration.motif || 'Aucun motif' }
                ].map((item, i) => (
                  <div key={i} className="bg-white border border-slate-100 rounded-xl p-4 flex flex-col gap-1 shadow-sm">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{item.label}</span>
                    <span className="text-[14px] font-bold text-slate-600 tracking-tight">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Annotation Section / Display */}
          {!isValidated && (
            isPending ? (
              <div className="bg-orange-100/50 border border-orange-200 rounded-xl p-6 flex flex-col gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <Pencil size={18} className="text-orange-500" />
                  <h2 className="text-[14px] font-bold text-orange-600 tracking-tight">Votre annotation</h2>
                </div>
                <div className="flex flex-col gap-3">
                  <p className="text-[15px] font-bold text-slate-900 leading-snug">
                    &quot;{declaration.commentaireEmploye || "Les heures déclarées sont incorrectes. J'ai effectué 4h et non 6h sur cette période."}&quot;
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    {declaration.updatedAt ? format(new Date(declaration.updatedAt), 'dd MMM. · HH:mm', { locale: fr }) : '20 nov. · 18h30'} · Chef et RH notifiés
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-100 rounded-xl p-6 flex flex-col gap-6 shadow-sm">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <FileText size={18} className="text-slate-400" />
                    <h2 className="text-[14px] font-bold text-slate-700 tracking-tight">Annoter un problème</h2>
                  </div>
                  <span className="text-[11px] font-bold text-slate-300 uppercase">Optionnel</span>
                </div>
                
                <div className="flex flex-col gap-4">
                  <p className="text-[12px] font-medium text-slate-400 leading-relaxed">
                    Si les informations sont incorrectes, précisez le problème. Le RH et votre chef seront notifiés.
                  </p>
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-bold text-slate-900 uppercase tracking-tight">Votre annotation</span>
                    <textarea 
                      value={annotation}
                      onChange={(e) => setAnnotation(e.target.value)}
                      placeholder="Ex : Les heures déclarées sont incorrectes (4h et non 2h)"
                      className="w-full min-h-[100px] bg-slate-50 border border-slate-100 rounded-xl p-4 text-[13px] font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/10 transition-all placeholder:text-slate-300 resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => handleAction(1)}
                      disabled={submitting}
                      className="bg-white border-2 border-blue-100 text-blue-600 py-3 rounded-xl text-[13px] font-bold shadow-sm hover:bg-blue-50 transition-colors"
                    >
                      Aucun problème
                    </button>
                    <button 
                      onClick={() => handleAction(2)}
                      disabled={submitting || !annotation.trim()}
                      className="bg-[#173F7A] text-white py-3 rounded-xl text-[13px] font-bold shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 hover:bg-[#11274c] transition-all disabled:opacity-50"
                    >
                      <Send size={14} />
                      Envoyer
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {/* History Section */}
          <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-50 flex items-center gap-3">
              <History size={18} className="text-slate-400" />
              <h2 className="text-[14px] font-bold text-slate-700 tracking-tight">Historique</h2>
            </div>
            <div className="p-5 flex flex-col gap-6">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 shrink-0">
                  <Send size={14} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-[13px] font-bold text-slate-900 tracking-tight leading-tight">Déclaration reçue · RH notifié</p>
                  <p className="text-[11px] font-medium text-slate-400">
                    {declaration.createdAt ? format(new Date(declaration.createdAt), "dd MMM. yyyy · HH:mm", { locale: fr }) : '—'}
                  </p>
                </div>
              </div>

              {(isPending || (declaration.commentaireEmploye && !isValidated)) && (
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 shrink-0">
                    <Pencil size={14} />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[13px] font-bold text-slate-900 tracking-tight leading-tight">Annotation envoyée - Chef et RH notifiés</p>
                    <p className="text-[11px] font-medium text-slate-400">
                      {declaration.updatedAt ? format(new Date(declaration.updatedAt), "dd MMM. · HH:mm", { locale: fr }) : '—'}
                    </p>
                  </div>
                </div>
              )}

              {isPending && (
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-400 shrink-0">
                    <Clock size={14} />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[13px] font-bold text-slate-900 tracking-tight leading-tight">En attente de décision RH</p>
                    <p className="text-[11px] font-medium text-slate-400">RH seul décide</p>
                  </div>
                </div>
              )}

              {isValidated && (
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-500 shrink-0">
                    <Check size={14} strokeWidth={3} />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[13px] font-bold text-slate-900 tracking-tight leading-tight">
                      {declaration.heuresConfirmees || declaration.hours}h validées - Intégrées en paie
                    </p>
                    <p className="text-[11px] font-medium text-slate-400">
                      {declaration.updatedAt ? format(new Date(declaration.updatedAt), "dd MMM. · HH:mm", { locale: fr }) : '—'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── DESKTOP VIEW ────────────────────────────────────────────────── */}
      <div className="hidden md:flex min-h-screen bg-[#f8fafc] px-12 py-10 flex-col gap-8 font-sans max-w-full w-full animate-in fade-in duration-500">
        
        {/* Top Navigation */}
        <button 
          onClick={() => router.push('/employee/my-attendance')}
          className="flex items-center gap-2 text-[14px] font-bold text-slate-900 hover:opacity-70 transition-opacity w-fit"
        >
          <ArrowLeft size={20} strokeWidth={2.5} className="text-slate-900" />
          Retour
        </button>

        {/* Main Header Card */}
        <div className="bg-white rounded-[12px] p-8 flex justify-between items-center shadow-sm border border-slate-50">
          <div className="flex flex-col gap-1.5">
              <h1 className="text-[24px] font-bold text-slate-900 tracking-tight">
                Déclaration · Heures supplémentaires
              </h1>
              <p className="text-[14px] font-medium text-slate-400">
                Période du {declaration.workDate ? format(new Date(declaration.workDate), 'dd MMMM yyyy', { locale: fr }) : '—'}
              </p>
          </div>
          
          <div className={`px-4 py-1.5 rounded-full text-[13px] font-bold flex items-center gap-2 ${
            isValidated ? 'bg-[#dcfce7] text-[#16a34a]' : 
            isRefused ? 'bg-[#fee2e2] text-[#ef4444]' :
            isPending ? 'bg-[#fff7ed] text-[#f97316]' : 
            'bg-[#dbeafe] text-[#3b82f6]'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
            {isValidated ? 'Validé' : isRefused ? 'Refusé' : isPending ? 'En attente' : 'Nouvelle'}
          </div>
        </div>

        {/* Dynamic Alert Banner */}
        <div className={`rounded-[12px] p-6 flex gap-4 border ${
          isValidated ? 'bg-[#dcfce7] border-[#bbf7d0]' : 
          isRefused ? 'bg-[#fee2e2] border-[#fca5a5]' :
          isPending ? 'bg-[#fff7ed] border-[#fed7aa]' : 
          'bg-[#D1E1FF]/40 border-[#B8D1FF]'
        }`}>
          <div className={isValidated ? 'text-[#16a34a]' : isRefused ? 'text-[#dc2626]' : isPending ? 'text-[#f97316]' : 'text-[#173F7A]'}>
            {isValidated ? <Check size={20} strokeWidth={3} /> : isRefused ? <X size={20} strokeWidth={2.5} /> : <Info size={20} strokeWidth={2.5} />}
          </div>
          <div className="flex flex-col gap-1">
            <p className={`text-[14px] font-bold ${isValidated ? 'text-[#16a34a]' : isRefused ? 'text-[#dc2626]' : isPending ? 'text-[#f97316]' : 'text-[#173F7A]'}`}>
              {isValidated 
                ? (declaration.heuresConfirmees !== declaration.hours ? 'Déclaration corrigée et validée par le RH' : 'Déclaration validée par le RH')
                : isRefused ? 'Déclaration refusée par le RH' : isPending ? 'Annotation transmise au RH et au chef de service' : 'Déclaration reçue'}
            </p>
            <p className={`text-[13px] font-medium opacity-90 ${isValidated ? 'text-[#16a34a]' : isRefused ? 'text-[#dc2626]' : isPending ? 'text-[#f97316]' : 'text-[#173F7A]'}`}>
              {isValidated && (
                declaration.heuresConfirmees !== declaration.hours 
                  ? `Suite à votre annotation, le RH a corrigé les heures de ${declaration.hours}h à ${declaration.heuresConfirmees}h. Les heures corrigées ont été validées et transmises en paie.`
                  : `${declaration.heuresConfirmees}h ont été validées et transmises au gestionnaire paie. Ces heures seront intégrées dans votre prochain bulletin de salaire.`
              )}
              {isRefused && `Cette déclaration d'heures supplémentaires a été refusée par le RH. Motif : ${declaration.motif || "Non précisé."}`}
              {isPending && "Le RH a reçu votre annotation et prendra la décision finale. Vous serez notifié dès que la déclaration sera validée. Aucune autre action requise de votre part."}
              {isNew && !isRefused && "Votre chef de service a déclaré des heures supplémentaires en votre nom. Si tout est correct, aucune action n'est requise de votre part. Si vous constatez un problème, annotez ci-dessous."}
            </p>
          </div>
        </div>

        {!isValidated && (
          <>
            {/* Details Section */}
            <div className="bg-white rounded-[12px] shadow-sm border border-slate-50 overflow-hidden">
              <div className="p-6 flex items-center gap-3 border-b border-slate-50">
                <FileText size={18} className="text-slate-400" strokeWidth={2.5} />
                <h3 className="text-[14px] font-bold text-slate-400 uppercase tracking-widest">Détail de la déclaration</h3>
              </div>
              <div className="p-8 flex flex-col gap-8">
                <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] items-center gap-4">
                  <span className="text-[13px] font-bold text-slate-500 uppercase tracking-tight">Date de déclaration</span>
                  <div className="bg-[#f8fafc] px-5 py-3.5 rounded-xl text-[14px] font-bold text-slate-900 border border-slate-100 flex items-center shadow-sm">
                    {declaration.createdAt ? format(new Date(declaration.createdAt), 'dd MMMM yyyy', { locale: fr }) : (declaration.workDate ? format(new Date(declaration.workDate), 'dd MMMM yyyy', { locale: fr }) : '—')}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] items-center gap-4">
                  <span className="text-[13px] font-bold text-slate-500 uppercase tracking-tight">Période concernée</span>
                  <div className="bg-[#f8fafc] px-5 py-3.5 rounded-xl text-[14px] font-bold text-slate-900 border border-slate-100 flex items-center shadow-sm">
                    {declaration.workDate ? format(new Date(declaration.workDate), 'dd MMMM yyyy', { locale: fr }) : '—'}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] items-center gap-4">
                  <span className="text-[13px] font-bold text-slate-500 uppercase tracking-tight">Volume horaire déclaré</span>
                  <div className="bg-[#f8fafc] px-5 py-3.5 rounded-xl text-[14px] font-bold text-slate-900 border border-slate-100 flex items-center shadow-sm">
                    {declaration.hours || 0} heures supplémentaires
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] items-center gap-4">
                  <span className="text-[13px] font-bold text-slate-500 uppercase tracking-tight">Motif de la demande</span>
                  <div className="bg-[#f8fafc] px-5 py-3.5 rounded-xl text-[14px] font-bold text-slate-900 border border-slate-100 flex items-center shadow-sm">
                    {declaration.motif || 'Aucun motif particulier précisé'}
                  </div>
                </div>
              </div>
            </div>

            {/* Annotation Section */}
            <div className="bg-white rounded-[12px] shadow-sm border border-slate-50 overflow-hidden flex flex-col">
              <div className="p-6 flex items-center gap-3 border-b border-slate-50">
                <Pencil size={18} className="text-slate-400" />
                <h3 className="text-[14px] font-bold text-slate-400 uppercase tracking-widest">Votre annotation</h3>
              </div>
              <div className="p-8 flex flex-col gap-5">
                {isPending || declaration.commentaireEmploye ? (
                  <div className="bg-[#fff7ed] border border-[#fed7aa] rounded-lg p-6 flex flex-col gap-3">
                    <p className="text-[13px] font-bold text-[#f97316]">Problème signalé</p>
                    <p className="text-[14px] font-medium text-slate-700 leading-relaxed">
                      &quot;{declaration.commentaireEmploye || "Aucun détail d'annotation fourni."}&quot;
                    </p>
                    <p className="text-[12px] font-medium text-[#f97316] opacity-80">
                      Envoyée le {declaration.updatedAt ? format(new Date(declaration.updatedAt), 'dd MMM. yyyy · HH:mm', { locale: fr }) : '—'} - Chef et RH notifiés
                    </p>
                  </div>
                ) : (
                  <>
                    {declaration.commentaireChef && (
                      <div className="bg-slate-50 border border-slate-100 rounded-lg p-5 mb-4 flex flex-col gap-2">
                        <p className="text-[12px] font-bold text-slate-400 uppercase tracking-tight">Note du chef de service</p>
                        <p className="text-[14px] font-medium text-slate-700 italic">&quot;{declaration.commentaireChef}&quot;</p>
                      </div>
                    )}
                    <p className="text-[13px] font-medium text-slate-400 leading-relaxed">
                      Si les informations ci-dessus sont incorrectes ou si vous ne pouvez pas effectuer ces heures, précisez le problème.<br />
                      Le RH et votre chef de service seront notifiés.
                    </p>
                    <div className="flex flex-col gap-3">
                      <span className="text-[13px] font-bold text-slate-900 uppercase tracking-tight">Votre annotation</span>
                      <textarea 
                        value={annotation}
                        onChange={(e) => setAnnotation(e.target.value)}
                        className="w-full min-h-[160px] rounded-xl border border-slate-200 p-6 text-[14px] font-medium text-slate-700 focus:outline-none focus:border-[#173F7A] focus:ring-4 focus:ring-blue-500/5 transition-all placeholder:text-slate-300 resize-none shadow-sm"
                        placeholder="EX : &quot;Les heures déclarées sont incorrectes car j'ai fini à 20h et non 18h sur cette période.&quot;"
                      />
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                      <button 
                        onClick={() => handleAction(1)}
                        disabled={submitting}
                        className="px-10 py-3.5 bg-[#173F7A] text-white rounded-xl text-[14px] font-bold hover:bg-[#11274c] transition-all shadow-lg shadow-blue-900/10 flex items-center gap-2"
                      >
                        {submitting ? <Loader2 size={16} className="animate-spin" /> : <Check size={18} />}
                        Confirmer sans problème
                      </button>
                      <button 
                        onClick={() => handleAction(2)}
                        disabled={submitting || !annotation.trim()}
                        className="px-10 py-3.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-[14px] font-bold hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
                      >
                        {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                        Envoyer l&apos;annotation
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* History Section */}
        <div className="bg-white rounded-[12px] shadow-sm border border-slate-50 overflow-hidden flex flex-col">
          <div className="p-6 flex items-center gap-3 border-b border-slate-50">
            <History size={18} className="text-slate-400" strokeWidth={2.5} />
            <h3 className="text-[14px] font-bold text-slate-400 uppercase tracking-widest">Historique</h3>
          </div>
          <div className="p-8 flex flex-col">
            <div className="flex flex-col gap-8 relative">
              <div className="absolute left-[5px] top-2 bottom-2 w-[1px] bg-slate-100"></div>
              
              {/* Étape 1: Création */}
              <div className="flex flex-col gap-1 pl-8 relative">
                <div className="absolute left-[-2px] top-1.5 w-4 h-4 rounded-full bg-white border-2 border-slate-200"></div>
                <p className="text-[14px] font-bold text-slate-900">
                  Déclaration reçue {declaration.chefSecteurName ? `de ${declaration.chefSecteurName}` : ''}
                </p>
                <p className="text-[12px] font-medium text-slate-400">
                  {declaration.createdAt ? format(new Date(declaration.createdAt), "dd MMM. yyyy · HH:mm", { locale: fr }) : '—'} · RH également notifié
                </p>
              </div>

              {/* Étape 2: Annotation (si applicable) */}
              {(isPending || (declaration.commentaireEmploye && !isValidated)) && (
                <div className="flex flex-col gap-1 pl-8 relative">
                  <div className="absolute left-[-2px] top-1.5 w-4 h-4 rounded-full bg-[#f97316] border-2 border-white shadow-sm"></div>
                  <p className="text-[14px] font-bold text-[#f97316]">Annotation envoyée - Chef et RH notifiés</p>
                  <p className="text-[12px] font-medium text-slate-400">
                    {declaration.updatedAt ? format(new Date(declaration.updatedAt), "dd MMM. yyyy · HH:mm", { locale: fr }) : '—'}
                  </p>
                </div>
              )}

              {/* Étape 3: Attente RH (si applicable) */}
              {isPending && (
                <div className="flex flex-col gap-1 pl-8 relative">
                  <div className="absolute left-[-2px] top-1.5 w-4 h-4 rounded-full bg-slate-100 border-2 border-white"></div>
                  <p className="text-[14px] font-bold text-slate-900">En attente de décision du RH</p>
                  <p className="text-[12px] font-medium text-slate-400">RH seul décide de la suite</p>
                </div>
              )}

              {/* Étape 4: Validation RH */}
              {isValidated && (
                <>
                  <div className="flex flex-col gap-1 pl-8 relative">
                    <div className="absolute left-[-2px] top-1.5 w-4 h-4 rounded-full bg-[#16a34a] border-2 border-white shadow-sm"></div>
                    <p className="text-[14px] font-bold text-[#16a34a]">
                      Validée par le RH · {declaration.heuresConfirmees || declaration.hours}h retenues
                    </p>
                    <p className="text-[12px] font-medium text-slate-400">
                      {declaration.updatedAt ? format(new Date(declaration.updatedAt), "dd MMM. yyyy · HH:mm", { locale: fr }) : '—'} · Transmis en paie
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 pl-8 relative">
                    <div className="absolute left-[-2px] top-1.5 w-4 h-4 rounded-full bg-white border-2 border-slate-200"></div>
                    <p className="text-[14px] font-bold text-slate-900">Employé et chef notifiés</p>
                    <p className="text-[12px] font-medium text-slate-400">
                      {declaration.updatedAt ? format(new Date(declaration.updatedAt), "dd MMM. yyyy · HH:mm", { locale: fr }) : '—'} · Automatique
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        {isValidated && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#e2e8f0]/50 rounded-[12px] p-6 flex flex-col gap-2">
              <span className="text-[12px] font-bold text-slate-400 uppercase tracking-tight">Heures déclarées</span>
              <p className="text-[18px] font-bold text-slate-600">{declaration.hours}H</p>
            </div>
            
            <div className="bg-[#dcfce7]/50 border border-[#bbf7d0] rounded-[12px] p-6 flex flex-col gap-2">
              <span className="text-[12px] font-bold text-slate-400 uppercase tracking-tight">Heures corrigées / retenues</span>
              <p className="text-[18px] font-bold text-[#16a34a] flex items-center gap-2">
                {declaration.heuresConfirmees || declaration.hours}h
                <Check size={18} strokeWidth={3} />
              </p>
            </div>

            <div className="bg-[#dcfce7]/50 border border-[#bbf7d0] rounded-[12px] p-6 flex flex-col gap-2">
              <span className="text-[12px] font-bold text-slate-400 uppercase tracking-tight">intégré en paie</span>
              <p className="text-[18px] font-bold text-[#16a34a] flex items-center gap-2">
                Oui
                <Check size={18} strokeWidth={3} />
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
