'use client';

import React, { useState, useRef } from 'react';
import { X, UploadCloud, FileText, Loader2 } from 'lucide-react';
import { Label } from '@/design-system/components/atoms/Label/Label';
import { Button } from '@/design-system/components/atoms/Button/Button';
import { AppSelect } from '@/components/shared/AppSelect';

interface ImportFileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (file: File, type: string) => Promise<boolean>;
}
export function ImportFileModal({ isOpen, onClose, onUpload }: ImportFileModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file || !fileType) {
      alert('Veuillez sélectionner un fichier et un type.');
      return;
    }

    setIsUploading(true);

    const success = await onUpload(file, fileType);
    setIsUploading(false);
    
    if (success) {
      onClose();
      setFile(null);
      setFileType('');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div 
        className="bg-white w-full max-w-[700px] rounded-[24px] shadow-2xl overflow-hidden relative animate-in fade-in zoom-in duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-8 text-center relative">
          <h2 className="text-[22px] font-bold text-[#1a2340] mb-1">Importer un document</h2>
          <p className="text-[13px] font-semibold text-[#9aaccc] uppercase tracking-wider">TXT, CSV — 20 Mo max</p>
          
          <button 
            onClick={onClose}
            className="absolute right-6 top-6 w-10 h-10 flex items-center justify-center rounded-full bg-[#f1f5f9] text-[#64748b] hover:bg-[#e2e8f0] transition-colors"
          >
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {/* Content */}
        <div className="px-12 pb-12">
          {/* Document Upload Section */}
          <div className="mb-10">
            <Label className="text-[11px] font-bold text-[#9aaccc] uppercase tracking-widest mb-4 block">Document</Label>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              className="hidden" 
              accept=".txt,.csv"
            />
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`w-full border-2 border-dashed rounded-[16px] p-10 flex flex-col items-center justify-center transition-colors cursor-pointer group ${
                file ? 'border-[#173F7A] bg-blue-50/30' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
              }`}
            >
              <div className="w-14 h-14 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-[#173F7A] mb-4 group-hover:scale-110 transition-transform">
                {file ? <FileText size={28} /> : <UploadCloud size={28} />}
              </div>
              <p className="text-[14px] font-bold text-[#1a2340] mb-1">
                {file ? file.name : (
                  <>Glissez votre fichier ici ou <span className="text-[#173F7A] underline">parcourez</span></>
                )}
              </p>
              <p className="text-[12px] font-medium text-[#9aaccc]">
                {file ? `${(file.size / (1024 * 1024)).toFixed(2)} Mo` : 'Fichiers texte (.txt, .csv) uniquement'}
              </p>
            </div>
          </div>

          {/* Identification Section */}
          <div className="mb-10 min-h-[120px]">
            <Label className="text-[11px] font-bold text-[#9aaccc] uppercase tracking-widest mb-4 block">Identification du document</Label>
            <div className="grid grid-cols-1">
              <AppSelect
                label="Type de fichier*"
                value={fileType}
                onValueChange={setFileType}
                placeholder="Sélectionner un type"
                triggerClassName="h-11 rounded-lg border-slate-200"
                options={[
                  { value: 'SINGA_EAU_ELEC', label: 'Fichier SINGA (Eau/Elec)' },
                  { value: 'ASSUR_AUTO', label: 'Fichier Assurance Auto' }
                ]}
              />
            </div>
          </div>

          <div className="flex justify-between items-center mt-4">
            <Button 
              variant="ghost"
              onClick={onClose}
              disabled={isUploading}
              className="w-[140px] h-11 rounded-lg bg-slate-100 text-slate-600 font-bold text-[14px] hover:bg-slate-200 transition-all"
            >
              Annuler
            </Button>
            <Button 
              onClick={handleUpload}
              disabled={isUploading || !file || !fileType}
              className="w-[140px] h-11 rounded-lg bg-[#173F7A] hover:bg-[#152e55] text-white font-bold text-[14px] shadow-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
            >
              {isUploading && <Loader2 className="animate-spin" size={16} />}
              {isUploading ? 'Chargement...' : 'Enregistrer'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
