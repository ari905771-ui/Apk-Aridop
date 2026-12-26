import React, { useEffect } from 'react';
import { Camera, FileArchive, FolderOpen, Image as ImageIcon, X } from 'lucide-react';

interface ActionSheetPickerProps {
  open: boolean;
  onClose: () => void;
  onPickCamera: () => void;
  onPickFile: () => void;
  onPickZip: () => void;
  onPickImage: () => void;
}

export function ActionSheetPicker({
  open,
  onClose,
  onPickCamera,
  onPickFile,
  onPickZip,
  onPickImage,
}: ActionSheetPickerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const actions = [
    {
      id: 'camera',
      label: 'Kamera',
      sub: 'Foto langsung',
      onClick: () => {
        onClose();
        onPickCamera();
      },
      icon: (
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-slate-200 to-slate-300 border border-slate-300/80 shadow-sm flex items-center justify-center">
          <Camera className="w-7 h-7 text-slate-800" strokeWidth={2.2} />
        </div>
      ),
    },
    {
      id: 'file',
      label: 'File',
      sub: 'PDF, teks & kode',
      onClick: () => {
        onClose();
        onPickFile();
      },
      icon: (
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-sky-100 to-blue-200 border border-blue-200/80 shadow-sm flex items-center justify-center">
          <FolderOpen className="w-7 h-7 text-blue-600" strokeWidth={2.2} />
        </div>
      ),
    },
    {
      id: 'zip',
      label: 'File ZIP',
      sub: 'Baca isi arsip',
      onClick: () => {
        onClose();
        onPickZip();
      },
      icon: (
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-amber-100 to-orange-200 border border-amber-200/80 shadow-sm flex items-center justify-center">
          <FileArchive className="w-7 h-7 text-amber-700" strokeWidth={2.2} />
        </div>
      ),
    },
    {
      id: 'image',
      label: 'Gambar',
      sub: 'PNG, JPG, WebP',
      onClick: () => {
        onClose();
        onPickImage();
      },
      icon: (
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-emerald-100 to-teal-200 border border-emerald-200/80 shadow-sm flex items-center justify-center">
          <ImageIcon className="w-7 h-7 text-emerald-700" strokeWidth={2.2} />
        </div>
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pilih tindakan"
    >
      <div
        className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white text-zinc-900 shadow-2xl px-6 pt-3 pb-7 arie-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle bar */}
        <div
          className="w-10 h-1 rounded-full bg-zinc-300 mx-auto mb-4 sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between mb-6">
          <h3 className="text-[17px] font-semibold tracking-tight text-zinc-900">
            Pilih tindakan
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan"
            className="w-9 h-9 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-500 hover:text-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {actions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="group flex flex-col items-center gap-2 py-2.5 px-2 rounded-2xl hover:bg-zinc-100 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="transition-transform duration-150 group-hover:-translate-y-0.5">
                {item.icon}
              </div>
              <span className="text-[13px] font-medium text-zinc-800 whitespace-nowrap">
                {item.label}
              </span>
              <span className="text-[11px] text-zinc-500 whitespace-nowrap">
                {item.sub}
              </span>
            </button>
          ))}
        </div>

        <p className="mt-5 pt-4 border-t border-zinc-100 text-center text-[11px] text-zinc-500">
          Kirim gambar, dokumen, atau arsip ZIP (daftar file di dalam ZIP dibaca otomatis).
        </p>
      </div>
    </div>
  );
}
