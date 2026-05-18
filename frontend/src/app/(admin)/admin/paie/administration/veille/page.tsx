'use client';

import React from 'react';
import { 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  Download,
  CheckCircle2,
  MoreHorizontal,
  Archive
} from 'lucide-react';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { cn } from '@/lib/utils';
import { Card } from '@/design-system/components/atoms/Card/Card';
import { Button } from '@/design-system/components/atoms/Button/Button';
import { Loader2 } from 'lucide-react';
import { useVeille } from '@/domains/paie/administration/hooks/useVeille';
import { VeilleModal } from '@/domains/paie/administration/components/VeilleModal';
import type { LegalDoc } from '@/domains/paie/administration/types/veille.types';
import { GitMerge } from 'lucide-react';

export default function BaseDocumentairePage() {
  const { user } = useAuthStore();
  const {
    docs, isLoading, filters,
    importOpen,
    goToPage, handleSearch, handleFilter,
    importDoc, downloadDoc, archiveDoc, requestIntegration, viewDetail,
    openImport, closeImport, page, totalPages, isFallback
  } = useVeille();

  const [activeMenuId, setActiveMenuId] = React.useState<number | null>(null);
  const [isStatusOpen, setIsStatusOpen] = React.useState(false);

  return (
    <div className="flex flex-col gap-6 p-8 bg-[#F8FAFC] min-h-screen font-sans text-slate-900 animate-in fade-in duration-500">
      {/* Header Card */}
      <Card className="p-10 shadow-sm border-none rounded-[16px] bg-white">
        <div className="flex flex-col gap-10">
          <div>
            <h1 className="text-[28px] font-bold text-slate-900 mb-1 leading-tight tracking-tight">Veille légale et réglementaire</h1>
            <p className="text-[13px] font-medium text-[#173F7A]/60">
              Suivre, documenter et centraliser les évolutions légales et réglementaires.
            </p>
          </div>

          <div className="flex items-end gap-4 ml-auto">
            {/* Search Bar */}
            <div className="w-[350px] relative">
              <input 
                type="text" 
                placeholder="Chercher une règle..."
                value={filters.search}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full h-[38px] px-4 pr-10 rounded-[8px] border border-slate-200 text-[13px] outline-none focus:border-blue-400 transition-all placeholder:text-slate-300 shadow-sm shadow-slate-200/50"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
            </div>

            {/* Dropdowns */}
            <div className="flex gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-slate-900 ml-1">Par Type</label>
                <div className="flex items-center justify-between bg-white border border-slate-200 rounded-[8px] h-[38px] px-4 min-w-[160px] cursor-not-allowed opacity-50 shadow-sm shadow-slate-200/50">
                  <span className="text-[13px] font-medium text-slate-600">Tous</span>
                  <ChevronRight size={14} className="text-slate-400" />
                </div>
              </div>
              <div className="flex flex-col gap-1.5 relative">
                <label className="text-[11px] font-bold text-slate-900 ml-1">Par Statut</label>
                <div 
                  onClick={() => setIsStatusOpen(!isStatusOpen)}
                  className="flex items-center justify-between bg-white border border-slate-200 rounded-[8px] h-[38px] px-4 min-w-[140px] cursor-pointer hover:border-slate-300 transition-colors shadow-sm shadow-slate-200/50"
                >
                  <span className="text-[13px] font-medium text-slate-600">{filters.status || 'Tous'}</span>
                  <ChevronRight size={14} className={cn("text-slate-400 transition-transform", isStatusOpen && "rotate-90")} />
                </div>
                {isStatusOpen && (
                  <div className="absolute top-full left-0 mt-1 w-full bg-white border border-slate-100 shadow-xl rounded-lg py-1 z-50 animate-in fade-in slide-in-from-top-1">
                    {['', 'NOUVEAU', 'À vérifier', 'En attente', 'Validé'].map(s => (
                      <button 
                        key={s}
                        onClick={() => { handleFilter('status', s); setIsStatusOpen(false); }}
                        className="w-full px-4 py-2 text-left text-[13px] hover:bg-slate-50 text-slate-600"
                      >
                        {s || 'Tous'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Action Button - Restricted to Admins */}
      {(() => {
        const role = user?.role?.toLowerCase() || '';
        const isAdmin = ['admin', 'admin_sirh', 'gestionnaire_paie', 'gestionnaire paie', 'dsi'].includes(role);
        if (!isAdmin) return null;
        
        return (
          <div className="flex justify-end mt-2">
            <Button 
              onClick={openImport}
              className="bg-[#173F7A] hover:bg-blue-900 text-white h-[44px] px-6 rounded-lg font-bold shadow-lg shadow-blue-900/10 flex items-center gap-2 transition-all"
            >
              <Download size={18} />
              Importer un document
            </Button>
          </div>
        );
      })()}

      {/* Fallback Banner */}
      {isFallback && (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg flex items-center gap-3 text-yellow-800 text-[13px] font-medium">
          <span className="font-bold">⚠ Données de démonstration</span> — L&apos;endpoint backend n&apos;est pas encore disponible.
        </div>
      )}

      {/* Data Table Card */}
      <Card className="p-0 shadow-sm border-none rounded-[12px] bg-white overflow-hidden relative min-h-[400px]">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <Loader2 className="w-8 h-8 text-[#173F7A] animate-spin" />
          </div>
        )}
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#173F7A] text-white">
            <tr>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Document</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Type</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Organisme</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Progression</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Statut</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs.map((item: LegalDoc, idx: number) => {
              let progress = 0;
              if (item.status === 'À vérifier' || item.status === 'En attente') progress = 1;
              if (item.status === 'Validé') progress = 2;
              if (item.status === 'NOUVEAU') progress = 0;

              return (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="py-4 px-6 text-[14px] font-medium text-slate-500">{item.titre}</td>
                  <td className="py-4 px-6 text-[14px] font-bold text-slate-500 uppercase tracking-tight leading-tight w-[200px]">{item.type || 'Aucun'}</td>
                  <td className="py-4 px-6 text-[14px] font-medium text-slate-400">{item.referenceCode || '—'}</td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col items-center gap-1 w-[130px]">
                      <div className="flex items-center gap-2">
                        <div className={cn("w-6 h-6 rounded-full flex items-center justify-center", progress >= 1 ? "bg-green-500 text-white" : "bg-slate-200 text-slate-400")}>
                          <CheckCircle2 size={14} />
                        </div>
                        <div className="w-16 h-[2px] bg-slate-200"></div>
                        <div className={cn("w-6 h-6 rounded-full flex items-center justify-center", progress >= 2 ? "bg-green-500 text-white" : "bg-slate-200 text-slate-400")}>
                          <CheckCircle2 size={14} />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={cn(
                      "px-4 py-1 rounded-full text-[11px] font-bold",
                      item.status === 'NOUVEAU' && "bg-blue-100 text-blue-600",
                      item.status === 'À vérifier' && "bg-yellow-100 text-yellow-600",
                      item.status === 'Validé' && "bg-green-100 text-green-600",
                      "bg-slate-100 text-slate-500"
                    )}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right relative">
                    <button 
                      onClick={() => setActiveMenuId(activeMenuId === item.id ? null : item.id)}
                      className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <MoreHorizontal size={20} />
                    </button>

                    {activeMenuId === item.id && (
                      <div className={cn(
                        "absolute right-12 bg-white border border-slate-100 shadow-xl rounded-xl py-2 w-[160px] z-50 animate-in fade-in zoom-in duration-200",
                        idx === docs.length - 1 ? "bottom-0 mb-4" : "top-1/2 -translate-y-1/2"
                      )}>
                        <button 
                          onClick={() => { viewDetail(item.id); setActiveMenuId(null); }}
                          className="w-full px-4 py-2 text-left text-[13px] font-medium text-slate-600 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                        >
                          <Eye size={16} className="text-slate-400" />
                          Consulter
                        </button>
                        <button 
                          onClick={() => { downloadDoc(item.id, item.titre); setActiveMenuId(null); }}
                          className="w-full px-4 py-2 text-left text-[13px] font-medium text-slate-600 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                        >
                          <Download size={16} className="text-slate-400" />
                          Télécharger
                        </button>
                        <div className="h-[1px] bg-slate-50 my-1 mx-2" />
                        <button
                          onClick={() => { void requestIntegration(item.id); setActiveMenuId(null); }}
                          className="w-full px-4 py-2 text-left text-[13px] font-medium text-blue-600 hover:bg-blue-50 flex items-center gap-3 transition-colors"
                        >
                          <GitMerge size={16} className="text-blue-400" />
                          Demander intégration
                        </button>
                        <div className="h-[1px] bg-slate-50 my-1 mx-2" />
                        <button
                          onClick={() => { void archiveDoc(item.id); setActiveMenuId(null); }}
                          className="w-full px-4 py-2 text-left text-[13px] font-bold text-red-500 hover:bg-red-50 flex items-center gap-3 transition-colors"
                        >
                          <Archive size={16} className="text-red-400" />
                          Archiver
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-8">
          <button 
            disabled={page === 1}
            onClick={() => goToPage(page - 1)}
            className="text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-30"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button 
                key={i}
                onClick={() => goToPage(i + 1)}
                className={cn(
                  "w-8 h-8 flex items-center justify-center rounded-full text-[13px] font-bold transition-all",
                  (i + 1) === page 
                    ? "bg-[#173F7A] text-white shadow-md shadow-blue-900/20" 
                    : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button 
            disabled={page >= totalPages}
            onClick={() => goToPage(page + 1)}
            className="text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-30"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}

      <VeilleModal
        isOpen={importOpen}
        mode="import"
        onClose={closeImport}
        onSubmit={importDoc}
      />
    </div>
  );
}
