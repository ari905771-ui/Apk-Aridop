import React from 'react';
import {
  Check,
  Columns2,
  Crown,
  EyeOff,
  FileSearch,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Minus,
  Music,
  Play,
  Plus,
  Search,
  Sparkles,
  Subtitles,
  Waves,
  Wrench,
  Cpu,
} from 'lucide-react';
import { FULL_ACCESS_MONTHLY_PRICE, FREE_TIME_DURATION_MINUTES } from '../data/cobySkills';

interface ProModelRow {
  id: string;
  label: string;
  icon: React.ReactNode;
  modelPresetId?: string;
}

interface ProIncludedFeature {
  id: string;
  label: string;
  promptPreset: string;
  icon: React.ReactNode;
  actionTab?: 'arievideo' | 'files' | 'plugins' | 'studio';
}

const MODEL_ROWS: ProModelRow[] = [
  {
    id: 'gpt63',
    label: 'OpenAI GPT 6.3',
    modelPresetId: 'gpt-6.3',
    icon: <Cpu className="w-4 h-4 text-zinc-300" />,
  },
  {
    id: 'gemini4',
    label: 'Google Gemini 4',
    modelPresetId: 'gemini-4',
    icon: <Sparkles className="w-4 h-4 text-zinc-300" />,
  },
  {
    id: 'claude55',
    label: 'Claude 5.5',
    modelPresetId: 'claude-5.5',
    icon: <Layers className="w-4 h-4 text-zinc-300" />,
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    modelPresetId: 'deepseek',
    icon: <Globe className="w-4 h-4 text-zinc-300" />,
  },
];

const INCLUDED_FEATURES: ProIncludedFeature[] = [
  {
    id: 'image-gen',
    label: 'Image Generation',
    promptPreset: 'Buatkan konsep dan prompt visual detail untuk gambar poster modern resolusi tinggi.',
    icon: <ImageIcon className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'video-gen',
    label: 'Video Generation',
    promptPreset: 'Buat storyboard video pendek vertikal 15 detik beserta naskah suara dan transisi scene.',
    actionTab: 'arievideo',
    icon: <Play className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'music-gen',
    label: 'Music Generation',
    promptPreset: 'Susun struktur musik latar lo-fi sinematik lengkap dengan BPM, akor, dan suasana tiap bagian.',
    icon: <Music className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'voice-gen',
    label: 'Voice Generation',
    promptPreset: 'Tulis naskah voiceover Bahasa Indonesia yang ekspresif dengan penanda jeda dan intonasi.',
    icon: <Waves className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'audio-transcribe',
    label: 'Audio Transcription',
    promptPreset: 'Bantu rapikan dan ringkas hasil transkripsi audio menjadi poin tindakan yang jelas.',
    icon: <Subtitles className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'model-compare',
    label: 'Model Comparison',
    promptPreset: 'Bandingkan kelebihan pendekatan arsitektur MVC vs Clean Architecture dalam tabel ringkas.',
    icon: <Columns2 className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'incognito',
    label: 'Incognito Mode',
    promptPreset: '',
    icon: <EyeOff className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'docs-slides',
    label: 'Docs, Slides & Sheets',
    promptPreset: 'Buat kerangka presentasi 6 slide dan struktur tabel anggaran proyek aplikasi mobile.',
    icon: <FileText className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'pdf-file',
    label: 'PDF & File Analysis',
    promptPreset: 'Analisis struktur file atau arsip ZIP yang saya lampirkan lalu temukan potensi bug dan saran perbaikan.',
    actionTab: 'files',
    icon: <FileSearch className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'deep-research',
    label: 'AI Deep Research',
    promptPreset: 'Lakukan riset terstruktur mengenai tren keamanan aplikasi Android modern dan praktik defensif terbaik.',
    icon: <Search className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'web-search',
    label: 'Advanced Web Search',
    promptPreset: 'Rangkum referensi teknis terbaik dan dokumentasi resmi untuk optimasi performa web dan Capacitor APK.',
    icon: <Globe className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'app-integrations',
    label: 'App Integrations',
    promptPreset: 'Buat rencana integrasi workflow GitHub Actions, auto-release APK, dan sinkronisasi plugin.',
    actionTab: 'plugins',
    icon: <LayoutGrid className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'advanced-tools',
    label: 'Advanced AI Tools',
    promptPreset: 'Buatkan utilitas TypeScript siap pakai untuk validasi input aman dan kompresi payload JSON.',
    icon: <Wrench className="w-4 h-4 text-zinc-400" />,
  },
  {
    id: 'more-tools',
    label: 'Many more AI tools',
    promptPreset: 'Rekomendasikan kombinasi tool & skill terbaik untuk menyelesaikan proyek web + APK saya hari ini.',
    icon: <Plus className="w-4 h-4 text-zinc-400" />,
  },
];

interface ProPlanShowcaseProps {
  hasProAccess: boolean;
  canActivateFreeTime: boolean;
  incognitoEnabled: boolean;
  onToggleIncognito: () => void;
  onSelectFeature: (prompt: string, featureId: string, actionTab?: 'arievideo' | 'files' | 'plugins' | 'studio') => void;
  onSelectModelPreset: (modelId: string) => void;
  onActivatePro: () => void;
  onActivateFreeTime: () => void;
}

export function ProPlanShowcase({
  hasProAccess,
  canActivateFreeTime,
  incognitoEnabled,
  onToggleIncognito,
  onSelectFeature,
  onSelectModelPreset,
  onActivatePro,
  onActivateFreeTime,
}: ProPlanShowcaseProps) {
  return (
    <section
      id="pro-plan-features"
      className="w-full max-w-xl mx-auto rounded-3xl bg-[#111113] border border-zinc-800/80 overflow-hidden"
    >
      {/* Subtle policy note matching reference top spacing */}
      <div className="px-5 pt-5 pb-4 text-center border-b border-zinc-800/70">
        <p className="text-[11px] leading-relaxed text-zinc-400">
          Dengan mengaktifkan paket Pro, Anda menyetujui{' '}
          <span className="underline underline-offset-2 text-zinc-300">Ketentuan Layanan</span>,{' '}
          <span className="underline underline-offset-2 text-zinc-300">Kebijakan Privasi</span>, dan{' '}
          <span className="underline underline-offset-2 text-zinc-300">Kebijakan Paket</span>{' '}
          Web Aridop.
        </p>
      </div>

      {/* Header Row: Crown + Pro plan includes | Free | Pro */}
      <div className="px-5 pt-5 pb-3 grid grid-cols-[1fr_52px_52px] items-center gap-2 border-b border-zinc-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <Crown className="w-5 h-5 text-orange-400 shrink-0" />
          <h2 className="text-[15px] font-semibold text-zinc-100 truncate">
            Pro plan includes:
          </h2>
        </div>
        <span className="text-center text-xs font-medium text-zinc-400">Free</span>
        <span className="text-center text-xs font-semibold text-emerald-400">Pro</span>
      </div>

      {/* Model Access Comparison Rows */}
      <div className="divide-y divide-zinc-800/60">
        {MODEL_ROWS.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => row.modelPresetId && onSelectModelPreset(row.modelPresetId)}
            className="w-full px-5 py-3.5 grid grid-cols-[1fr_52px_52px] items-center gap-2 text-left hover:bg-zinc-900/70 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-5 h-5 flex items-center justify-center shrink-0">
                {row.icon}
              </span>
              <span className="text-[13.5px] text-zinc-300 truncate">
                Access to <strong className="font-semibold text-zinc-50">{row.label}</strong>
              </span>
            </div>
            <span className="flex items-center justify-center text-zinc-600" aria-label="Tidak tersedia di Free">
              <Minus className="w-4 h-4" />
            </span>
            <span className="flex items-center justify-center text-emerald-400" aria-label="Tersedia di Pro">
              <Check className="w-4 h-4" strokeWidth={2.6} />
            </span>
          </button>
        ))}

        {/* 100+ Models composite row matching reference */}
        <button
          type="button"
          onClick={() => onSelectModelPreset('100-models')}
          className="w-full px-5 py-3.5 grid grid-cols-[1fr_52px_52px] items-center gap-2 text-left hover:bg-zinc-900/70 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1 text-zinc-400 shrink-0" aria-hidden="true">
              <Cpu className="w-3.5 h-3.5" />
              <Sparkles className="w-3.5 h-3.5" />
              <Layers className="w-3.5 h-3.5" />
              <Plus className="w-3 h-3" />
            </span>
            <span className="text-[13.5px] text-zinc-300 truncate">
              Access to <strong className="font-semibold text-zinc-50">100+ Models</strong>
            </span>
          </div>
          <span className="flex items-center justify-center text-zinc-600" aria-label="Tidak tersedia di Free">
            <Minus className="w-4 h-4" />
          </span>
          <span className="flex items-center justify-center text-emerald-400" aria-label="Tersedia di Pro">
            <Check className="w-4 h-4" strokeWidth={2.6} />
          </span>
        </button>
      </div>

      {/* Also included in Pro */}
      <div className="px-5 pt-6 pb-4">
        <p className="text-xs font-medium text-zinc-400 mb-3">
          Also included in Pro:
        </p>
        <div className="space-y-0.5">
          {INCLUDED_FEATURES.map((feat) => {
            const isIncognitoRow = feat.id === 'incognito';
            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => {
                  if (isIncognitoRow) {
                    onToggleIncognito();
                  } else {
                    onSelectFeature(feat.promptPreset, feat.id, feat.actionTab);
                  }
                }}
                className="w-full py-2.5 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-zinc-900/80 transition-colors group"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span className="w-5 h-5 flex items-center justify-center shrink-0 group-hover:text-zinc-200 transition-colors">
                    {feat.icon}
                  </span>
                  <span className="text-[14px] text-zinc-100 font-medium truncate">
                    {feat.label}
                  </span>
                </span>
                {isIncognitoRow && (
                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      incognitoEnabled ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  >
                    {incognitoEnabled ? 'Aktif' : 'Nonaktif'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Action footer */}
      <div className="px-5 pb-6 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 border-t border-zinc-800/70">
        {hasProAccess ? (
          <div className="w-full py-3 px-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center text-xs font-semibold text-emerald-300">
            Paket Pro / Full Akses sudah aktif di akun Anda
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={onActivatePro}
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Aktifkan Pro ({FULL_ACCESS_MONTHLY_PRICE})
            </button>
            {canActivateFreeTime && (
              <button
                type="button"
                onClick={onActivateFreeTime}
                className="py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-medium transition-colors whitespace-nowrap"
              >
                Coba Free Time ({FREE_TIME_DURATION_MINUTES} mnt)
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
