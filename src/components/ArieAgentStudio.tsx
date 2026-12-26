import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { User } from 'firebase/auth';
import {
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  Crown,
  Download,
  EyeOff,
  FileArchive,
  FileText,
  GitFork,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Mic,
  MicOff,
  Music,
  Palette,
  Paperclip,
  Snowflake,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AGENT_THEME_PALETTES,
  AgentThemeId,
  ArieMascotOrb,
  MascotMood,
} from './ArieMascotOrb';
import { ActionSheetPicker } from './ActionSheetPicker';
import { ProPlanShowcase } from './ProPlanShowcase';
import {
  GemoyFreezeOverlay,
  pickRandomGemoyAnimIndex,
} from './GemoyFreezeOverlay';
import {
  GeneratedMediaCard,
  GeneratedMediaPayload,
} from './GeneratedMediaCard';
import { UnifiedSkillModelMenu } from './UnifiedSkillModelMenu';
import {
  MediaAspect,
  MusicMoodId,
  VisualSceneId,
  detectAspectRatio,
  detectMediaIntent,
  detectMusicMood,
  detectVisualScene,
  extractShortTitle,
  promptWantsLyrics,
} from '../utils/mediaIntent';
import {
  TERMINAL_TAB_MAP,
  VALID_SITE_THEMES,
  extractPureCodeFromText,
  guessCodeExtension,
  hasFencedCodeBlock,
  parseAgentCommand,
} from '../utils/agentTerminalBridge';
import {
  COBY_ALIAS_MAP,
  COBY_SKILL_MAP,
  COBY_SKILLS,
  CobySkill,
  CobySkillId,
  FREE_TRIAL_COST_PER_QUESTION,
  FREE_TRIAL_INITIAL_CREDITS,
  FREE_USER_SKILLS,
  FULL_ACCESS_MONTHLY_PRICE,
  PurchasableItemId,
  canAccessAppFeature,
  hasUnlimitedSkillAccess,
  isSkillUnlockedForUser,
} from '../data/cobySkills';
import {
  OWNER_EMAIL,
  SavedCobySnippet,
  deleteCobySnippet,
  listCobySnippetsPage,
  saveCobySnippet,
} from '../lib/firebase';
import { downloadBlob, estimateStorageBytes } from '../utils/storage';
import { renderMusicTrackFromPrompt } from '../utils/musicRenderer';
import { renderPhotoFromPrompt } from '../utils/photoRenderer';
import { renderPhotoToAnimeVideo } from '../utils/animeVideoRenderer';
import { safeJsonFetch } from '../lib/api';
import {
  BlogPost,
  ContactMessage,
  Project,
  TabId,
  ThemeAccent,
  UploadedFile,
  UserProfile,
} from '../types';

export type AttachmentKind = 'image' | 'zip' | 'file';

export interface ZipEntryInfo {
  name: string;
  size: number;
  dir: boolean;
}

export interface AgentAttachment {
  id: string;
  name: string;
  kind: AttachmentKind;
  size: number;
  mimeType: string;
  previewDataUrl?: string;
  base64?: string;
  textPreview?: string;
  zipEntries?: ZipEntryInfo[];
  zipTotalFiles?: number;
}

interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  modelLabel: string;
  skill?: CobySkillId;
  prompt?: string;
  attachments?: AgentAttachment[];
  media?: GeneratedMediaPayload;
}

interface ModeOption {
  id: string;
  label: string;
  skill: string;
  description: string;
}

const MODE_OPTIONS: ModeOption[] = [
  { id: 'standard', label: 'Standard', skill: 'general', description: 'Respons cepat & seimbang' },
  { id: 'gpt-6.3', label: 'OpenAI GPT 6.3', skill: 'javascript', description: 'Preset penalaran & kode' },
  { id: 'gemini-4', label: 'Google Gemini 4', skill: 'general', description: 'Preset multimodal & file' },
  { id: 'claude-5.5', label: 'Claude 5.5', skill: 'review', description: 'Preset tulisan rapi & audit' },
  { id: 'deepseek', label: 'DeepSeek', skill: 'debug', description: 'Preset algoritma & debug' },
  { id: '100-models', label: '100+ Models', skill: 'stokfris', description: 'Preset semua skill aktif' },
];

const QUICK_COMMANDS: {
  id: string;
  label: string;
  desc: string;
  prompt: string;
  action?: 'freeze' | 'send' | 'skills';
}[] = [
  { id: 'cmd-skills', label: 'Semua 23 Skill AI & Model', desc: 'Pilih skill & model AI di pojok kanan', prompt: '/skills', action: 'skills' },
  { id: 'cmd-music', label: 'Buat Musik / Lagu Bebas', desc: 'Dangdut, DJ, Rock, Sedih, Jazz, Lo-Fi', prompt: 'Buatkan lagu dangdut koplo seru 20 detik lengkap dengan lirik', action: 'send' },
  { id: 'cmd-video', label: 'Buat Video Vertikal 9:16', desc: 'Langsung render video contoh siap putar', prompt: 'Buatkan video vertikal 9:16 nuansa senja sinematik', action: 'send' },
  { id: 'cmd-photo', label: 'Buat Foto / Poster PNG', desc: 'Langsung render foto siap unduh', prompt: 'Buatkan foto pemandangan galaksi nebula 16:9', action: 'send' },
  { id: 'cmd-status', label: 'Status Workspace & Token', desc: 'Perintah terminal /status', prompt: '/status', action: 'send' },
  { id: 'cmd-freeze', label: 'Beku Otomatis (6 detik)', desc: 'Bekukan kolom chat lalu cair otomatis', prompt: '/beku', action: 'freeze' },
  { id: 'cmd-zip', label: 'Analisis File ZIP', desc: 'Periksa isi arsip & potensi bug', prompt: 'Analisis isi file ZIP yang saya lampirkan, jelaskan struktur folder dan saran perbaikannya.' },
];

function buildLocalIndonesianLyrics(prompt: string, moodLabel: string): string {
  const topic = extractShortTitle(prompt, 'Malam yang Indah');
  return [
    '[Bait]',
    `Nada ${moodLabel.toLowerCase()} mengalir pelan`,
    `Membawa cerita tentang ${topic.toLowerCase()}`,
    'Langit dan rasa menyatu di sini',
    'Setiap detak seirama di hati',
    '',
    '[Reff]',
    `${topic}, terus bersinar`,
    'Biarkan irama ini berputar',
    'Dari awal hingga akhir lagu',
    'Semua warna terasa baru',
  ].join('\n');
}

const STORAGE_AGENT_HISTORY = 'aridop_agent_chat_v1';
const STORAGE_AGENT_THEME = 'aridop_agent_theme_v1';
const FREEZE_DURATION_SECONDS = 6;
const FREEZE_DURATION_MS = FREEZE_DURATION_SECONDS * 1000;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImageFile(file: File): boolean {
  return file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name);
}

function isZipFile(file: File): boolean {
  return (
    file.type === 'application/zip' ||
    file.type === 'application/x-zip-compressed' ||
    /\.zip$/i.test(file.name)
  );
}

function isTextLikeFileName(name: string): boolean {
  return /\.(txt|md|json|csv|js|jsx|ts|tsx|py|html|css|xml|ya?ml|java|kt|php|go|rs|sql|sh|env|gradle|properties)$/i.test(
    name
  );
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface ArieAgentStudioProps {
  user: User | null;
  isVerifiedUser: boolean;
  isOwner: boolean;
  hasFullAccess: boolean;
  hasFreeTime?: boolean;
  freeTimeLabel?: string;
  canActivateFreeTime: boolean;
  purchasedSkills?: PurchasableItemId[];
  trialCredits?: number;
  initialSkill?: CobySkillId;
  initialPrompt?: string;
  profile?: UserProfile;
  projects?: Project[];
  blogs?: BlogPost[];
  files?: UploadedFile[];
  contactMessages?: ContactMessage[];
  siteTheme?: ThemeAccent;
  onConsumeTrialCredits?: (amount: number) => Promise<number>;
  onBuySkill?: (skillId: PurchasableItemId, priceLabel?: string) => void;
  onChangeSiteTheme?: (theme: ThemeAccent) => void;
  onExportBackup?: () => void;
  onSignOut?: () => Promise<void>;
  onNotify: (msg: string) => void;
  onRequireLogin: () => void;
  onActivatePro: () => void;
  onActivateFreeTime: () => void;
  onNavigate: (tab: TabId) => void;
}

export function ArieAgentStudio({
  user,
  isVerifiedUser,
  isOwner,
  hasFullAccess,
  hasFreeTime = false,
  freeTimeLabel,
  canActivateFreeTime,
  purchasedSkills = [],
  trialCredits = FREE_TRIAL_INITIAL_CREDITS,
  initialSkill,
  initialPrompt,
  profile,
  projects = [],
  blogs = [],
  files = [],
  contactMessages = [],
  siteTheme = 'cobalt',
  onConsumeTrialCredits,
  onBuySkill,
  onChangeSiteTheme,
  onExportBackup,
  onSignOut,
  onNotify,
  onRequireLogin,
  onActivatePro,
  onActivateFreeTime,
  onNavigate,
}: ArieAgentStudioProps) {
  const [theme, setTheme] = useState<AgentThemeId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_AGENT_THEME) as AgentThemeId | null;
      if (saved && saved in AGENT_THEME_PALETTES) return saved;
    } catch {
      // ignore storage errors
    }
    return 'coral';
  });
  const [incognito, setIncognito] = useState(false);
  const [modeId, setModeId] = useState<string>('standard');
  const [activeSkill, setActiveSkill] = useState<CobySkillId>(() =>
    initialSkill && isSkillUnlockedForUser(initialSkill, isOwner, purchasedSkills, hasFullAccess, hasFreeTime)
      ? initialSkill
      : 'python'
  );
  const [input, setInput] = useState(initialPrompt ?? '');
  const [attachments, setAttachments] = useState<AgentAttachment[]>([]);
  const [expandedZipIds, setExpandedZipIds] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<AgentMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_AGENT_HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw) as AgentMessage[];
        if (Array.isArray(parsed)) return parsed.slice(-30);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // Popovers, sheets & modals
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [workflowMenuOpen, setWorkflowMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [snippetsModalOpen, setSnippetsModalOpen] = useState(false);
  const [snippets, setSnippets] = useState<SavedCobySnippet[]>([]);
  const [loadingSnippets, setLoadingSnippets] = useState(false);
  const [savingMsgId, setSavingMsgId] = useState<string | null>(null);
  const [draggingOver, setDraggingOver] = useState(false);

  // Sync external skill/prompt when routed from catalog
  useEffect(() => {
    if (initialSkill) {
      if (isSkillUnlockedForUser(initialSkill, isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
        setActiveSkill(initialSkill);
      } else {
        setActiveSkill('python');
      }
    }
    if (initialPrompt) {
      setInput(initialPrompt);
    }
  }, [initialSkill, initialPrompt, isOwner, purchasedSkills, hasFullAccess, hasFreeTime]);

  useEffect(() => {
    if (!isSkillUnlockedForUser(activeSkill, isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
      setActiveSkill('python');
    }
  }, [activeSkill, isOwner, purchasedSkills, hasFullAccess, hasFreeTime]);

  // Mascot & automatic 6-second freeze state
  const [frozen, setFrozen] = useState(false);
  const [freezeSessionKey, setFreezeSessionKey] = useState(0);
  const [freezeAnimIndex, setFreezeAnimIndex] = useState(0);
  const [freezeSecondsLeft, setFreezeSecondsLeft] = useState(0);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [renderStatus, setRenderStatus] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);
  const [speakingBurst, setSpeakingBurst] = useState(false);
  const [caretRatio, setCaretRatio] = useState(0.5);
  const [pointerOffset, setPointerOffset] = useState<{ x: number; y: number } | null>(null);
  const [listening, setListening] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const freezeEndTimerRef = useRef<number | null>(null);
  const freezeTickTimerRef = useRef<number | null>(null);
  const autoMountFreezeRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const activeMode = useMemo(
    () => MODE_OPTIONS.find((m) => m.id === modeId) ?? MODE_OPTIONS[0],
    [modeId]
  );
  const palette = AGENT_THEME_PALETTES[theme];
  const hasProAccess = isOwner || hasFullAccess;

  const clearFreezeTimers = useCallback(() => {
    if (freezeEndTimerRef.current) {
      window.clearTimeout(freezeEndTimerRef.current);
      freezeEndTimerRef.current = null;
    }
    if (freezeTickTimerRef.current) {
      window.clearInterval(freezeTickTimerRef.current);
      freezeTickTimerRef.current = null;
    }
  }, []);

  const unfreezeNow = useCallback(() => {
    clearFreezeTimers();
    setFrozen(false);
    setFreezeSecondsLeft(0);
  }, [clearFreezeTimers]);

  // Freeze composer for exactly 6 seconds automatically, then unfreeze without manual click!
  const triggerAutoFreeze6s = useCallback(() => {
    clearFreezeTimers();
    setModeMenuOpen(false);
    setWorkflowMenuOpen(false);
    setToolsMenuOpen(false);
    setIsTyping(false);
    setFrozen(true);
    setFreezeAnimIndex((prev) => pickRandomGemoyAnimIndex(prev));
    setFreezeSessionKey((k) => k + 1);
    setFreezeSecondsLeft(FREEZE_DURATION_SECONDS);

    const endAt = Date.now() + FREEZE_DURATION_MS;
    freezeTickTimerRef.current = window.setInterval(() => {
      const leftMs = Math.max(0, endAt - Date.now());
      const leftSec = Math.ceil(leftMs / 1000);
      setFreezeSecondsLeft(leftSec);
      if (leftMs <= 0) {
        unfreezeNow();
      }
    }, 200);

    freezeEndTimerRef.current = window.setTimeout(() => {
      unfreezeNow();
    }, FREEZE_DURATION_MS);
  }, [clearFreezeTimers, unfreezeNow]);

  // Automatically trigger 6-second freeze right after entering the Agen chat screen (no manual click needed!)
  useEffect(() => {
    autoMountFreezeRef.current = window.setTimeout(() => {
      triggerAutoFreeze6s();
    }, 650);
    return () => {
      if (autoMountFreezeRef.current) window.clearTimeout(autoMountFreezeRef.current);
      clearFreezeTimers();
    };
  }, [triggerAutoFreeze6s, clearFreezeTimers]);

  // Save theme preference
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AGENT_THEME, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Save chat history unless incognito (strip transient blob/large base64 media so reloads stay clean)
  useEffect(() => {
    if (incognito) return;
    try {
      const compact = messages.slice(-24).map((m) => ({
        ...m,
        media: undefined,
        attachments: m.attachments?.map((a) => ({
          ...a,
          base64: undefined,
          previewDataUrl:
            a.previewDataUrl && a.previewDataUrl.length < 180_000
              ? a.previewDataUrl
              : undefined,
        })),
      }));
      localStorage.setItem(STORAGE_AGENT_HISTORY, JSON.stringify(compact));
    } catch {
      // ignore quota errors
    }
  }, [messages, incognito]);

  // Auto-scroll chat thread smoothly when messages update
  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, busy]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      clearFreezeTimers();
      recognitionRef.current?.stop();
    };
  }, [clearFreezeTimers]);

  const mascotMood: MascotMood = frozen
    ? 'frozen'
    : busy
    ? 'reading'
    : speakingBurst
    ? 'speaking'
    : isTyping
    ? 'typing'
    : 'idle';

  const closeAllPopovers = () => {
    setModeMenuOpen(false);
    setWorkflowMenuOpen(false);
    setToolsMenuOpen(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (frozen || isTyping || busy) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = (e.clientY - rect.top) / Math.max(rect.height * 0.5, 220) - 0.5;
    setPointerOffset({ x: nx * 0.85, y: ny * 0.7 });
  };

  const triggerTypingReaction = (textVal: string, selectionStart?: number | null) => {
    const pos = typeof selectionStart === 'number' ? selectionStart : textVal.length;
    const denom = Math.max(24, Math.min(textVal.length || 24, 60));
    setCaretRatio(Math.max(0, Math.min(1, pos / denom)));
    setIsTyping(true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      setIsTyping(false);
    }, 1100);
  };

  // Parse selected files (ZIP via jszip, Images as base64, Text/Code previews)
  const processFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const added: AgentAttachment[] = [];
      for (const file of files.slice(0, 6)) {
        if (file.size > 25 * 1024 * 1024) {
          onNotify(`File "${file.name}" melebihi batas 25 MB.`);
          continue;
        }

        if (isZipFile(file)) {
          try {
            const buffer = await file.arrayBuffer();
            const zip = await JSZip.loadAsync(buffer);
            const entries: ZipEntryInfo[] = [];
            let previewChunks = '';
            let inspectedTextCount = 0;

            const keys = Object.keys(zip.files).slice(0, 120);
            for (const key of keys) {
              const entry = zip.files[key];
              const approxSize =
                (entry as unknown as { _data?: { uncompressedSize?: number } })?._data
                  ?.uncompressedSize ?? 0;
              entries.push({
                name: entry.name,
                size: approxSize,
                dir: entry.dir,
              });

              if (
                !entry.dir &&
                inspectedTextCount < 4 &&
                previewChunks.length < 6000 &&
                isTextLikeFileName(entry.name) &&
                approxSize <= 40_000
              ) {
                try {
                  const content = await entry.async('string');
                  previewChunks += `\n--- ${entry.name} ---\n${content.slice(0, 1400)}`;
                  inspectedTextCount += 1;
                } catch {
                  // skip binary entry
                }
              }
            }

            const totalFiles = Object.keys(zip.files).filter((k) => !zip.files[k].dir).length;
            added.push({
              id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: file.name,
              kind: 'zip',
              size: file.size,
              mimeType: file.type || 'application/zip',
              zipEntries: entries,
              zipTotalFiles: totalFiles,
              textPreview: previewChunks.trim() || undefined,
            });
            onNotify(`ZIP "${file.name}" dibaca (${totalFiles} file).`);
          } catch {
            onNotify(`Gagal membaca isi arsip ZIP "${file.name}".`);
          }
          continue;
        }

        if (isImageFile(file)) {
          try {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(new Error('read failed'));
              reader.readAsDataURL(file);
            });
            const commaIdx = dataUrl.indexOf(',');
            const rawBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
            added.push({
              id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: file.name,
              kind: 'image',
              size: file.size,
              mimeType: file.type || 'image/png',
              previewDataUrl: dataUrl,
              base64: rawBase64.length <= 3_000_000 ? rawBase64 : undefined,
            });
            onNotify(`Gambar "${file.name}" siap dikirim.`);
          } catch {
            onNotify(`Gagal membaca gambar "${file.name}".`);
          }
          continue;
        }

        let textPreview: string | undefined;
        if (
          (file.type.startsWith('text/') ||
            file.type === 'application/json' ||
            isTextLikeFileName(file.name)) &&
          file.size <= 500_000
        ) {
          try {
            const txt = await file.text();
            textPreview = txt.slice(0, 4000);
          } catch {
            textPreview = undefined;
          }
        }
        added.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          kind: 'file',
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          textPreview,
        });
        onNotify(`File "${file.name}" ditambahkan.`);
      }

      if (added.length > 0) {
        setAttachments((prev) => [...prev, ...added].slice(0, 8));
      }
    },
    [onNotify]
  );

  const handleToggleMic = () => {
    if (frozen) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      onNotify('Browser ini belum mendukung input suara langsung.');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'id-ID';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          triggerTypingReaction(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        onNotify('Input suara gagal menangkap audio.');
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      onNotify('Tidak dapat mengaktifkan mikrofon saat ini.');
    }
  };

  const handleSend = async (overridePrompt?: string) => {
    const rawText = (overridePrompt !== undefined ? overridePrompt : input).trim();
    if (busy || frozen) return;
    if (!rawText && attachments.length === 0) return;

    if (/^\/?(beku|freeze|bekukan)$/i.test(rawText)) {
      setInput('');
      triggerAutoFreeze6s();
      return;
    }

    const currentAttachments = [...attachments];
    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text:
        rawText ||
        (currentAttachments.length === 1
          ? `Analisis lampiran: ${currentAttachments[0].name}`
          : `Analisis ${currentAttachments.length} lampiran`),
      createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      modelLabel: activeMode.label,
      attachments: currentAttachments,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setAttachments([]);
    setIsTyping(false);
    setBusy(true);

    const contextParts: string[] = [];
    let firstImagePayload: { base64: string; mimeType: string } | undefined;

    for (const att of currentAttachments) {
      if (att.kind === 'image' && att.base64 && !firstImagePayload) {
        firstImagePayload = {
          base64: att.base64,
          mimeType: att.mimeType === 'image/jpg' ? 'image/jpeg' : att.mimeType,
        };
        contextParts.push(`Gambar terlampir: ${att.name} (${formatBytes(att.size)})`);
      } else if (att.kind === 'zip') {
        const list = (att.zipEntries || [])
          .slice(0, 40)
          .map((e) => `${e.dir ? '[DIR]' : '[FILE]'} ${e.name}`)
          .join('\n');
        contextParts.push(
          `Arsip ZIP terlampir: ${att.name} (${att.zipTotalFiles ?? 0} file, ${formatBytes(att.size)})\nDaftar isi:\n${list}${
            att.textPreview ? `\nCuplikan isi file:\n${att.textPreview}` : ''
          }`
        );
      } else {
        contextParts.push(
          `File terlampir: ${att.name} (${formatBytes(att.size)})${
            att.textPreview ? `\nCuplikan teks:\n${att.textPreview}` : ''
          }`
        );
      }
    }

    const pushReply = (
      text: string,
      media?: GeneratedMediaPayload,
      autoFreeze = false,
      meta?: { skill?: CobySkillId; prompt?: string; modelLabel?: string }
    ) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          role: 'assistant',
          text,
          createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          modelLabel:
            meta?.modelLabel ||
            (media
              ? 'Arie Media Studio'
              : `${COBY_SKILL_MAP[meta?.skill ?? activeSkill].label} · ${activeMode.label}`),
          skill: meta?.skill,
          prompt: meta?.prompt,
          media,
        },
      ]);
      setSpeakingBurst(true);
      window.setTimeout(() => setSpeakingBurst(false), 1600);
      if (autoFreeze) {
        window.setTimeout(() => {
          triggerAutoFreeze6s();
        }, 450);
      }
    };

    const loadOwnerSnippets = async () => {
      if (!user || !isOwner) return;
      setLoadingSnippets(true);
      try {
        const page = await listCobySnippetsPage(user, { skillFilter: 'all', cursor: null });
        setSnippets(page.items);
      } catch {
        onNotify('Gagal memuat snippet tersimpan.');
      } finally {
        setLoadingSnippets(false);
      }
    };

    const buildWorkspaceContext = (targetFile?: UploadedFile) => {
      const canSeeFiles = canAccessAppFeature('files', isOwner, purchasedSkills, hasFullAccess, hasFreeTime);
      const parts = [
        `Mode pilihan antarmuka: ${activeMode.label} (Tema: ${palette.label})`,
        incognito ? 'Mode Incognito aktif.' : '',
        profile ? `Nama website: ${profile.siteName}` : '',
        profile ? `Profil: ${profile.name} — ${profile.title} (${profile.location})` : '',
        `Proyek (${projects.length}): ${projects.map((p) => p.title).join('; ') || 'belum ada'}`,
        `Artikel (${blogs.length}): ${blogs.map((b) => b.title).join('; ') || 'belum ada'}`,
        canSeeFiles
          ? `Berkas (${files.length}): ${files.map((f) => `${f.name} (${f.kind}, ${formatBytes(f.size)})`).join('; ') || 'belum ada'}`
          : 'Berkas: terkunci di Mode Gratis',
        `Pesan kontak masuk: ${contactMessages.length}`,
      ];
      if (canSeeFiles && targetFile?.textPreview) {
        parts.push(`Isi berkas "${targetFile.name}":\n${targetFile.textPreview.slice(0, 12000)}`);
      }
      if (contextParts.length > 0) {
        parts.push(contextParts.join('\n\n'));
      }
      return parts.filter(Boolean).join('\n\n');
    };

    // 1. Parse Terminal commands & skill shortcuts merged right into Arie Agen!
    const parsedCmd = parseAgentCommand(userMsg.text);
    if (parsedCmd.kind === 'freeze') {
      setBusy(false);
      triggerAutoFreeze6s();
      return;
    }

    if (parsedCmd.kind === 'local') {
      const { cmd, argText, args } = parsedCmd;
      const done = (txt: string) => {
        pushReply(txt, undefined, false, { modelLabel: 'Arie Terminal' });
        setBusy(false);
      };

      switch (cmd) {
        case 'help':
          done(
            [
              `Arie Agen (${
                isOwner
                  ? 'Admin — 23 Skill & Fitur Gratis'
                  : hasFullAccess
                  ? 'Full Akses Aktif'
                  : hasFreeTime
                  ? `Free Time Aktif (${freeTimeLabel ?? '15 mnt'})`
                  : `Mode Gratis — ${trialCredits}/${FREE_TRIAL_INITIAL_CREDITS} Token (${FREE_TRIAL_COST_PER_QUESTION}/tanya Python)`
              }):`,
              '  /py <tugas> · /sf <tugas> · /heck <tugas> · /gta <tugas>',
              '  /skills                Lihat semua 23 Skill AI & status kunci',
              '  /skill <nama>          Ganti skill aktif (bisa juga lewat pojok kanan)',
              '  /status                Ringkasan token, akses & workspace',
              '  /ls | /cat | /ask      Akses File Vault',
              '  /open <menu>           Buka menu (studio, berkas, gmail, popgame, arievideo, releases, plugins)',
              '  /theme <warna>         Ubah aksen (cobalt, emerald, amber, rose)',
              '  /export | /beku | /clear | /snippets',
              '  Ketik bebas untuk musik, video, foto PNG, atau chat AI.',
            ].join('\n')
          );
          return;
        case 'skills':
          done(
            COBY_SKILLS.map((s) => {
              const unlocked = isSkillUnlockedForUser(s.id, isOwner, purchasedSkills, hasFullAccess, hasFreeTime);
              const unlimited = hasUnlimitedSkillAccess(s.id, isOwner, purchasedSkills, hasFullAccess);
              const badge = isOwner
                ? '[ADMIN]'
                : hasFullAccess
                ? '[FULL]'
                : unlimited
                ? '[DIBELI]'
                : hasFreeTime
                ? '[FREE TIME]'
                : FREE_USER_SKILLS.has(s.id)
                ? s.id === 'freetime'
                  ? '[15 MNT/HARI]'
                  : `[TES ${trialCredits}t]`
                : `[TERKUNCI · ${s.price ?? 'Beli'}]`;
              return `${s.id === activeSkill ? '▸' : ' '} /${s.alias.padEnd(8)} ${s.label.padEnd(20)} ${unlocked ? badge : `[TERKUNCI · ${s.price ?? 'Beli'}]`}`;
            }).join('\n')
          );
          return;
        case 'skill': {
          const mapped = COBY_ALIAS_MAP[argText.toLowerCase()];
          if (!mapped) {
            done('Skill tidak dikenal. Ketik /skills atau pilih di tombol pojok kanan bawah.');
            return;
          }
          if (!isSkillUnlockedForUser(mapped, isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
            const meta = COBY_SKILL_MAP[mapped];
            done(`Skill "${meta.label}" (${meta.price ?? 'Berbayar'}) terkunci. Aktifkan Free Time 15 mnt, beli item ini, atau Full Akses (${FULL_ACCESS_MONTHLY_PRICE}).`);
            return;
          }
          setActiveSkill(mapped);
          done(`Skill aktif diubah ke ${COBY_SKILL_MAP[mapped].label} (/${COBY_SKILL_MAP[mapped].alias}).\nContoh: ${COBY_SKILL_MAP[mapped].samplePrompt}`);
          return;
        }
        case 'status': {
          const bytes = estimateStorageBytes();
          const cv = profile ? files.find((f) => f.id === profile.cvFileId) : undefined;
          done(
            [
              `Website       : ${profile?.siteName ?? 'Web Aridop'}`,
              `Akun          : ${user?.email ?? OWNER_EMAIL}`,
              `Paket Akses   : ${
                isOwner
                  ? 'Admin (Semua 23 Skill & Fitur Gratis)'
                  : hasFullAccess
                  ? `Full Akses (${FULL_ACCESS_MONTHLY_PRICE})`
                  : hasFreeTime
                  ? `Free Time (${freeTimeLabel ?? '15 mnt'} tersisa)`
                  : `Mode Gratis (${trialCredits}/${FREE_TRIAL_INITIAL_CREDITS} token)`
              }`,
              `Skill Aktif   : ${COBY_SKILL_MAP[activeSkill].label} (/${COBY_SKILL_MAP[activeSkill].alias})`,
              `Model Aktif   : ${activeMode.label}`,
              `Item Dibeli   : ${purchasedSkills.length} item`,
              `Tema Aksen    : ${siteTheme} · Mascot: ${palette.label}`,
              `Proyek/Blog   : ${projects.length} / ${blogs.length}`,
              `Berkas        : ${canAccessAppFeature('files', isOwner, purchasedSkills, hasFullAccess, hasFreeTime) ? files.length : 'Terkunci'}`,
              `CV Utama      : ${cv ? cv.name : '(belum dipilih)'}`,
              `Penyimpanan   : ${formatBytes(bytes)}`,
            ].join('\n')
          );
          return;
        }
        case 'ls':
        case 'files':
          if (!canAccessAppFeature('files', isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
            done(`Fitur Berkas terkunci di Mode Gratis. Aktifkan Free Time 15 mnt atau Full Akses (${FULL_ACCESS_MONTHLY_PRICE}).`);
            return;
          }
          done(
            files.length === 0
              ? '(tidak ada berkas di vault)'
              : files
                  .map(
                    (f, i) =>
                      `${String(i + 1).padStart(2, '0')}  ${f.kind.padEnd(8)} ${formatBytes(f.size).padStart(9)}  ${f.name}${f.id === profile?.cvFileId ? ' [CV]' : ''}`
                  )
                  .join('\n')
          );
          return;
        case 'cat': {
          if (!canAccessAppFeature('files', isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
            done('Fitur Berkas terkunci di Mode Gratis.');
            return;
          }
          if (!argText) {
            done('Gunakan: /cat <nama-berkas>');
            return;
          }
          const match = files.find((f) => f.name.toLowerCase().includes(argText.toLowerCase()));
          if (!match) {
            done(`Berkas "${argText}" tidak ditemukan.`);
            return;
          }
          done(
            match.textPreview !== undefined
              ? `--- ${match.name} (${formatBytes(match.size)}) ---\n${match.textPreview.slice(0, 1600)}`
              : `${match.name} (${match.mimeType}, ${formatBytes(match.size)}). Buka tab Berkas untuk pratinjau.`
          );
          return;
        }
        case 'ask': {
          if (!canAccessAppFeature('files', isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
            done('Fitur analisis Berkas terkunci di Mode Gratis.');
            return;
          }
          if (args.length < 2) {
            done('Gunakan: /ask <nama-berkas> <pertanyaan>');
            return;
          }
          const match = files.find((f) => f.name.toLowerCase().includes(args[0].toLowerCase()));
          if (!match) {
            done(`Berkas "${args[0]}" tidak ditemukan.`);
            return;
          }
          // Fall through to AI request with targetFile context below
          userMsg.text = args.slice(1).join(' ');
          contextParts.push(`Isi berkas "${match.name}":\n${(match.textPreview || '').slice(0, 8000)}`);
          break;
        }
        case 'profile':
          done(
            profile
              ? `Nama    : ${profile.name}\nPeran   : ${profile.profession}\nJabatan : ${profile.title}\nLokasi  : ${profile.location}\nEmail   : ${profile.email}\nBio     : ${profile.bio}`
              : 'Profil belum dimuat.'
          );
          return;
        case 'projects':
          done(
            projects.length === 0
              ? '(belum ada proyek)'
              : projects.map((p, i) => `${i + 1}. ${p.title} (${p.category} · ${p.year})`).join('\n')
          );
          return;
        case 'blogs':
          done(
            blogs.length === 0
              ? '(belum ada artikel)'
              : blogs.map((b, i) => `${i + 1}. ${b.title} — ${b.date}`).join('\n')
          );
          return;
        case 'messages':
          done(
            contactMessages.length === 0
              ? '(kotak masuk kosong)'
              : contactMessages.map((m, i) => `${i + 1}. [${m.sentAt}] ${m.name} <${m.email}>\n   ${m.message}`).join('\n')
          );
          return;
        case 'open': {
          const target = TERMINAL_TAB_MAP[argText.toLowerCase()];
          if (!target) {
            done('Menu tidak dikenal. Pilih: tentang, agen, portofolio, blog, studio, berkas, gmail, popgame, arievideo, releases, plugins, kontak');
            return;
          }
          onNavigate(target);
          done(`Membuka menu "${argText.toLowerCase()}".`);
          return;
        }
        case 'theme': {
          const nextSite = argText.toLowerCase() as ThemeAccent;
          if (!VALID_SITE_THEMES.includes(nextSite)) {
            done(`Tema tidak valid. Pilih: ${VALID_SITE_THEMES.join(', ')}`);
            return;
          }
          onChangeSiteTheme?.(nextSite);
          done(`Aksen warna situs diubah ke "${nextSite}".`);
          return;
        }
        case 'export':
          onExportBackup?.();
          done('Backup JSON workspace berhasil disiapkan untuk diunduh.');
          return;
        case 'whoami':
          done(`${user?.email ?? OWNER_EMAIL} (${isOwner ? 'Admin — Semua Gratis' : 'Pengguna'})`);
          return;
        case 'date':
          done(new Date().toLocaleString('id-ID'));
          return;
        case 'clear':
          handleClearChat();
          setBusy(false);
          return;
        case 'snippets':
          if (!isOwner) {
            done('Penyimpanan cloud snippet khusus Admin. Gunakan tombol Salin atau ZIP Kode.');
            return;
          }
          setSnippetsModalOpen(true);
          void loadOwnerSnippets();
          done('Membuka daftar snippet cloud Admin.');
          return;
        case 'logout':
          void onSignOut?.();
          setBusy(false);
          return;
        default:
          break;
      }
    }

    // Effective skill & prompt (supports "/py ...", "sf ...", etc.)
    const effectiveSkill: CobySkillId = parsedCmd.kind === 'skill-ask' ? parsedCmd.skill : activeSkill;
    const effectivePrompt = parsedCmd.kind === 'skill-ask' ? parsedCmd.prompt : userMsg.text;
    if (parsedCmd.kind === 'skill-ask') {
      if (isSkillUnlockedForUser(parsedCmd.skill, isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
        setActiveSkill(parsedCmd.skill);
      }
    }

    // Route strictly by user intent so music, video, and photo requests NEVER return HTML code!
    const intent = parsedCmd.kind === 'skill-ask' && parsedCmd.explicitSlash ? 'chat' : detectMediaIntent(effectivePrompt);

    if (intent === 'music') {
      try {
        setRenderStatus('Menyusun nada, ritme & instrumen sesuai perintah…');
        const mood = detectMusicMood(userMsg.text);
        const wantsLyrics = promptWantsLyrics(userMsg.text);
        const track = await renderMusicTrackFromPrompt(userMsg.text, {
          mood,
          seed: Math.floor(Date.now() % 100000),
        });

        let lyricsText: string | undefined;
        if (wantsLyrics) {
          if (isVerifiedUser && user) {
            try {
              setRenderStatus('Menulis lirik sesuai perintah…');
              const idToken = await user.getIdToken();
              const { ok, data } = await safeJsonFetch<{ result?: string; error?: string }>(
                '/api/ai/generate',
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                  },
                  body: JSON.stringify({
                    prompt: `Tuliskan lirik lagu singkat bahasa Indonesia (1 Bait 4 baris dan 1 Reff 4 baris, teks biasa tanpa HTML atau kode) sesuai permintaan ini: ${userMsg.text}`,
                    type: 'terminal',
                    skill: 'general',
                    context: `Genre musik: ${track.moodLabel} (${track.bpm} BPM, ${track.keyLabel}). Hanya berikan lirik lagu.`,
                  }),
                }
              );
              const cleaned = ok && !data.error ? data.result?.trim() : '';
              if (cleaned && !/<html|<div|<script|```/i.test(cleaned)) {
                lyricsText = cleaned;
              }
            } catch {
              // fallback below
            }
          }
          if (!lyricsText) {
            lyricsText = buildLocalIndonesianLyrics(userMsg.text, track.moodLabel);
          }
        }

        pushReply(
          `Lagu "${track.title}" selesai dirender (${track.moodLabel} · ${track.bpm} BPM · ${track.keyLabel} · ${track.durationSec}d · ${track.instrumentSummary}).${
            lyricsText ? ' Lirik siap dibuka & dibaca di tombol "Lirik".' : ''
          } Tekan putar, "Acak Baru", atau pilih genre lain di bawah.`,
          {
            kind: 'music',
            id: track.id,
            title: track.title,
            prompt: userMsg.text,
            mood: track.mood,
            moodLabel: track.moodLabel,
            bpm: track.bpm,
            keyLabel: track.keyLabel,
            durationSec: track.durationSec,
            instrumentSummary: track.instrumentSummary,
            lyrics: lyricsText,
            url: track.url,
            waveform: track.waveform,
          },
          false
        );
      } catch (err) {
        pushReply(
          `Gagal merender musik: ${err instanceof Error ? err.message : 'Browser tidak mendukung audio offline.'}`,
          undefined,
          false
        );
      } finally {
        setRenderStatus('');
        setBusy(false);
      }
      return;
    }

    if (intent === 'image') {
      try {
        setRenderStatus('Merender foto PNG sesuai perintah…');
        await new Promise((r) => setTimeout(r, 220));
        const scene = detectVisualScene(userMsg.text);
        const aspect = detectAspectRatio(userMsg.text);
        const photo = renderPhotoFromPrompt(userMsg.text, { scene, aspect });
        pushReply(
          `Foto "${photo.title}" selesai dibuat (${photo.sceneLabel} · ${photo.aspect}). Bisa langsung diunduh atau ganti gaya di bawah.`,
          {
            kind: 'image',
            id: photo.id,
            title: photo.title,
            prompt: userMsg.text,
            scene: photo.scene,
            sceneLabel: photo.sceneLabel,
            aspect: photo.aspect,
            dataUrl: photo.dataUrl,
          },
          false
        );
      } catch (err) {
        pushReply(
          `Gagal membuat foto: ${err instanceof Error ? err.message : 'Canvas tidak tersedia.'}`,
          undefined,
          false
        );
      } finally {
        setRenderStatus('');
        setBusy(false);
      }
      return;
    }

    if (intent === 'video') {
      try {
        const aspect = detectAspectRatio(userMsg.text);
        const scene = detectVisualScene(userMsg.text);
        const title = extractShortTitle(userMsg.text, 'Video Arie Agen');
        const uploadedImg = currentAttachments.find((a) => a.kind === 'image' && a.previewDataUrl);
        setRenderStatus('Menyiapkan frame video…');
        const baseImageUrl =
          uploadedImg?.previewDataUrl ??
          renderPhotoFromPrompt(userMsg.text, { scene, aspect, showCaption: false }).dataUrl;

        const videoResult = await renderPhotoToAnimeVideo({
          imageDataUrl: baseImageUrl,
          title,
          subtitleLines: [title, 'Dibuat otomatis oleh Arie Agen'],
          modelName: activeMode.label,
          aspectRatio: aspect,
          durationSec: 6,
          motionStyle: scene === 'anime' ? 'action-pulse' : scene === 'city' || scene === 'cyber' ? 'pan-right' : 'zoom-in',
          onProgress: (pct) => setRenderStatus(`Merender video… ${pct}%`),
        });

        pushReply(
          `Video "${title}" selesai dirender (${aspect} · ${videoResult.durationSec} detik · ${videoResult.ext.toUpperCase()}). Langsung putar, unduh, atau ganti rasio/gaya di bawah.`,
          {
            kind: 'video',
            id: `vid-${Date.now()}`,
            title,
            prompt: userMsg.text,
            scene,
            aspect,
            ext: videoResult.ext,
            durationSec: videoResult.durationSec,
            url: videoResult.url,
            posterDataUrl: videoResult.posterDataUrl,
            hasAudio: videoResult.hasAudio,
          },
          false
        );
      } catch (err) {
        pushReply(
          `Gagal merender video: ${err instanceof Error ? err.message : 'Perangkat belum mendukung MediaRecorder video.'}`,
          undefined,
          false
        );
      } finally {
        setRenderStatus('');
        setBusy(false);
      }
      return;
    }

    // Enforce Paket Akses & Skill lock on AI server calls (exact Terminal parity)
    if (!isSkillUnlockedForUser(effectiveSkill, isOwner, purchasedSkills, hasFullAccess, hasFreeTime)) {
      const skillMeta = COBY_SKILL_MAP[effectiveSkill];
      pushReply(
        `Skill "${skillMeta.label}" terkunci (${skillMeta.price ?? 'Berbayar'}). Aktifkan Free Time 15 menit, beli item ini di menu pojok kanan bawah, atau Full Akses (${FULL_ACCESS_MONTHLY_PRICE}).`,
        undefined,
        false,
        { skill: effectiveSkill, modelLabel: 'Paket Akses' }
      );
      setBusy(false);
      return;
    }

    if (!isVerifiedUser || !user) {
      await new Promise((r) => setTimeout(r, 450));
      if (currentAttachments.some((a) => a.kind === 'zip')) {
        const zipAtt = currentAttachments.find((a) => a.kind === 'zip')!;
        const sampleNames = (zipAtt.zipEntries || [])
          .filter((e) => !e.dir)
          .slice(0, 8)
          .map((e) => `• ${e.name}`)
          .join('\n');
        pushReply(
          `Arsip ZIP "${zipAtt.name}" terbaca (${zipAtt.zipTotalFiles ?? 0} file, ${formatBytes(zipAtt.size)}).\n\n${sampleNames || '• (arsip kosong)'}\n\nMasuk dengan Google agar Arie Agen dapat menganalisis isi kode lebih dalam.`
        );
      } else {
        pushReply(
          `Pesan diterima (Skill: ${COBY_SKILL_MAP[effectiveSkill].label} · ${activeMode.label}). Masuk dengan akun Google untuk balasan penuh dari server Arie Agen.`
        );
      }
      setBusy(false);
      return;
    }

    const unlimited = hasUnlimitedSkillAccess(effectiveSkill, isOwner, purchasedSkills, hasFullAccess) || hasFreeTime;
    if (!unlimited && trialCredits < FREE_TRIAL_COST_PER_QUESTION) {
      pushReply(
        `Token gratis habis (sisa ${trialCredits} token; butuh ${FREE_TRIAL_COST_PER_QUESTION} token per pertanyaan ${COBY_SKILL_MAP[effectiveSkill].label}). Beli item "${COBY_SKILL_MAP[effectiveSkill].label}" (${COBY_SKILL_MAP[effectiveSkill].price ?? 'Rp 75.000'}) atau aktifkan Full Akses (${FULL_ACCESS_MONTHLY_PRICE}).`,
        undefined,
        false,
        { skill: effectiveSkill, modelLabel: 'Paket Akses' }
      );
      setBusy(false);
      return;
    }

    try {
      const idToken = await user.getIdToken();
      const history = messages.slice(-8).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      const matchedFile = files.find(
        (f) => f.textPreview && effectivePrompt.toLowerCase().includes(f.name.toLowerCase())
      );
      const contextStr = buildWorkspaceContext(matchedFile);

      const { ok, unreachableBackend, data } = await safeJsonFetch<{
        result?: string;
        error?: string;
      }>('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          prompt: effectivePrompt,
          type: 'terminal',
          skill: effectiveSkill,
          context: contextStr,
          history,
          image: firstImagePayload,
        }),
      });

      if (!ok || data.error || !data.result) {
        if (unreachableBackend) {
          pushReply(
            'Server Arie Agen belum dapat dijangkau. Token tidak dipotong; lampiran ZIP, media, dan efek beku tetap berjalan lokal.'
          );
        } else {
          pushReply(`Gagal memproses: ${data.error || 'Kendala pada server AI.'}`);
        }
      } else {
        let creditNote = '';
        if (!unlimited && onConsumeTrialCredits) {
          try {
            const remaining = await onConsumeTrialCredits(FREE_TRIAL_COST_PER_QUESTION);
            creditNote = `\n\n[Mode Gratis: -${FREE_TRIAL_COST_PER_QUESTION} token · Sisa: ${remaining}]`;
          } catch (creditErr) {
            pushReply(
              creditErr instanceof Error ? creditErr.message : 'Gagal memotong token uji coba.'
            );
            return;
          }
        }
        pushReply(
          `${String(data.result).trim()}${creditNote}`,
          undefined,
          true,
          { skill: effectiveSkill, prompt: effectivePrompt }
        );
      }
    } catch {
      pushReply('Terjadi gangguan koneksi ke Arie Agen. Token Anda tidak dipotong.');
    } finally {
      setBusy(false);
    }
  };

  const handleComposerDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingOver(false);
    if (frozen) return;
    if (e.dataTransfer.files?.length) {
      await processFiles(e.dataTransfer.files);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    try {
      localStorage.removeItem(STORAGE_AGENT_HISTORY);
    } catch {
      // ignore
    }
    onNotify('Percakapan dibersihkan.');
  };

  const handleProFeatureSelect = (
    prompt: string,
    featureId: string,
    actionTab?: 'arievideo' | 'files' | 'plugins' | 'studio'
  ) => {
    setProModalOpen(false);
    if (featureId === 'pdf-file') {
      setActionSheetOpen(true);
      return;
    }
    if (actionTab) {
      onNavigate(actionTab);
      return;
    }
    if (prompt) {
      unfreezeNow();
      setInput(prompt);
      triggerTypingReaction(prompt);
      window.setTimeout(() => textareaRef.current?.focus(), 80);
    }
  };

  const toggleZipExpand = (id: string) => {
    setExpandedZipIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointerOffset(null)}
      className="flex-1 min-h-0 flex flex-col overflow-hidden gap-2"
    >
      {/* Hidden File Inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void processFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void processFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={zipInputRef}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void processFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".zip,.pdf,.txt,.md,.json,.csv,.js,.jsx,.ts,.tsx,.py,.html,.css,.xml,.yaml,.yml,.java,.kt,.php,.go,.sql,image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void processFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Compact Single-Row Chat Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800/70">
        <div className="flex items-center gap-2 min-w-0">
          {messages.length > 0 && (
            <ArieMascotOrb
              theme={theme}
              mood={mascotMood}
              frozen={frozen}
              caretRatio={caretRatio}
              size="sm"
              pointerOffset={pointerOffset}
              onTap={() => (frozen ? unfreezeNow() : triggerAutoFreeze6s())}
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-medium text-zinc-100 truncate">
              <span>Arie Agen</span>
              {incognito && <EyeOff className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
            </div>
            <p className="text-[11px] text-zinc-400 truncate tabular-nums">
              {frozen
                ? `Beku otomatis · cair dalam ${freezeSecondsLeft}d`
                : busy
                ? 'Sedang membaca…'
                : isTyping
                ? 'Memperhatikan ketikan…'
                : `${COBY_SKILL_MAP[activeSkill].label} · ${
                    isOwner
                      ? 'Admin'
                      : hasFullAccess
                      ? 'Full Akses'
                      : hasFreeTime
                      ? `Free ${freeTimeLabel ?? ''}`
                      : `${trialCredits}t`
                  }`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => (frozen ? unfreezeNow() : triggerAutoFreeze6s())}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              frozen
                ? 'bg-cyan-400/20 border-cyan-300/55 text-cyan-100'
                : 'bg-[#141416] border-zinc-800 text-zinc-300 hover:text-white'
            }`}
          >
            <Snowflake className="w-3.5 h-3.5 text-cyan-300" />
            <span>{frozen ? `${freezeSecondsLeft}d` : 'Beku 6d'}</span>
          </button>

          <button
            type="button"
            onClick={() => setProModalOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#141416] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-emerald-400 whitespace-nowrap"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Pro</span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearChat}
              aria-label="Hapus riwayat chat"
              className="p-1.5 rounded-lg bg-[#141416] hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Middle Area (Fits cleanly inside 1 screen!) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-0.5 py-2 flex flex-col">
        {messages.length === 0 ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4">
            {/* Compact Centered Animated Orb */}
            <ArieMascotOrb
              theme={theme}
              mood={mascotMood}
              frozen={frozen}
              caretRatio={caretRatio}
              size="md"
              pointerOffset={pointerOffset}
              onTap={() => (frozen ? unfreezeNow() : triggerAutoFreeze6s())}
            />

            {/* Compact horizontal quick result cards — clicking runs real media renderers! */}
            <div className="w-full pt-2">
              <p className="text-xs text-zinc-400 mb-2 px-1">
                Pilih hasil langsung (tanpa kode HTML)
              </p>
              <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar snap-x snap-mandatory">
                <button
                  type="button"
                  onClick={() => {
                    unfreezeNow();
                    void handleSend('Buatkan lagu dangdut koplo seru 20 detik dengan lirik');
                  }}
                  className="snap-start shrink-0 w-[156px] text-left rounded-2xl bg-[#141416] border border-cyan-300/25 hover:border-cyan-300/60 p-2.5 transition-colors"
                >
                  <div className="h-[58px] rounded-xl bg-gradient-to-br from-sky-950/90 to-cyan-900/60 flex items-end justify-center gap-1 p-3">
                    <span className="w-1.5 h-3 bg-cyan-300/80 rounded-full" />
                    <span className="w-1.5 h-6 bg-cyan-200 rounded-full" />
                    <span className="w-1.5 h-4 bg-cyan-300/80 rounded-full" />
                    <span className="w-1.5 h-7 bg-white/90 rounded-full" />
                    <span className="w-1.5 h-5 bg-cyan-300/80 rounded-full" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-zinc-100 flex items-center gap-1 truncate">
                    <Music className="w-3 h-3 text-cyan-300 shrink-0" />
                    <span>Render Musik</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">11 genre · WAV &amp; lirik</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    unfreezeNow();
                    void handleSend('Buatkan video vertikal 9:16 nuansa senja sinematik');
                  }}
                  className="snap-start shrink-0 w-[156px] text-left rounded-2xl bg-[#141416] border border-violet-400/25 hover:border-violet-400/60 p-2.5 transition-colors"
                >
                  <div className="h-[58px] rounded-xl bg-gradient-to-b from-amber-800/55 to-rose-950/80 flex items-center justify-center">
                    <span className="px-2 py-0.5 rounded bg-black/70 text-[9.5px] text-white font-medium">
                      Contoh Video
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-zinc-100 flex items-center gap-1 truncate">
                    <Clapperboard className="w-3 h-3 text-violet-300 shrink-0" />
                    <span>Render Video</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">Video 9:16 / 16:9 / 1:1</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    unfreezeNow();
                    void handleSend('Buatkan foto pemandangan galaksi nebula 16:9');
                  }}
                  className="snap-start shrink-0 w-[156px] text-left rounded-2xl bg-[#141416] border border-emerald-400/25 hover:border-emerald-400/60 p-2.5 transition-colors"
                >
                  <div className="h-[58px] rounded-xl bg-gradient-to-br from-indigo-950 via-purple-900 to-sky-900 flex items-center justify-center">
                    <ImageIcon className="w-5 h-5 text-emerald-200" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-zinc-100 flex items-center gap-1 truncate">
                    <ImageIcon className="w-3 h-3 text-emerald-300 shrink-0" />
                    <span>Buat Foto</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">Gambar PNG siap unduh</p>
                </button>

                <button
                  type="button"
                  onClick={() => zipInputRef.current?.click()}
                  className="snap-start shrink-0 w-[156px] text-left rounded-2xl bg-[#141416] border border-zinc-800/80 hover:border-amber-500/40 p-2.5 transition-colors"
                >
                  <div className="h-[58px] rounded-xl bg-[#1b1b1e] flex flex-col items-center justify-center gap-1 text-amber-300">
                    <FileArchive className="w-5 h-5" />
                    <span className="text-[10px] text-zinc-300">project.zip</span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-zinc-100 flex items-center gap-1 truncate">
                    <Globe className="w-3 h-3 text-amber-300 shrink-0" />
                    <span>ZIP &amp; File</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">Baca isi arsip &amp; foto</p>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 py-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === 'user'
                      ? `${palette.accentBg} border ${palette.accentBorder} text-zinc-100`
                      : 'bg-[#141416] border border-zinc-800/90 text-zinc-200'
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {msg.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="rounded-xl bg-black/35 border border-white/10 overflow-hidden max-w-full"
                        >
                          {att.kind === 'image' && att.previewDataUrl ? (
                            <img
                              src={att.previewDataUrl}
                              alt={att.name}
                              referrerPolicy="no-referrer"
                              className="w-32 h-20 object-cover"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => att.kind === 'zip' && toggleZipExpand(att.id)}
                              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-zinc-200"
                            >
                              {att.kind === 'zip' ? (
                                <FileArchive className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              ) : (
                                <FileText className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                              )}
                              <span className="truncate max-w-[140px]">{att.name}</span>
                              {att.kind === 'zip' && (
                                <span className="text-zinc-400">({att.zipTotalFiles ?? 0})</span>
                              )}
                            </button>
                          )}
                          {att.kind === 'zip' && expandedZipIds[att.id] && att.zipEntries && (
                            <div className="px-2.5 pb-2 pt-1 border-t border-white/10 max-h-28 overflow-y-auto text-[10.5px] text-zinc-300 space-y-0.5">
                              {att.zipEntries.slice(0, 20).map((entry) => (
                                <div key={entry.name} className="truncate">
                                  {entry.dir ? '📁 ' : '📄 '}
                                  {entry.name}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <p>{msg.text}</p>
                  {msg.media && (
                    <GeneratedMediaCard
                      media={msg.media}
                      onRemixMusic={async (prompt, mood: MusicMoodId, remixSeed?: number) => {
                        if (busy) return;
                        setBusy(true);
                        setRenderStatus('Merender variasi lagu baru…');
                        try {
                          const existingLyrics =
                            msg.media?.kind === 'music' ? msg.media.lyrics : undefined;
                          const track = await renderMusicTrackFromPrompt(prompt, {
                            mood,
                            seed: Math.floor((remixSeed ?? Date.now()) % 100000),
                            lyrics: existingLyrics,
                          });
                          setMessages((prev) => [
                            ...prev,
                            {
                              id: `a-${Date.now()}`,
                              role: 'assistant',
                              text: `Variasi baru "${track.title}" (${track.moodLabel} · ${track.bpm} BPM · ${track.keyLabel} · ${track.durationSec}d · ${track.instrumentSummary}).`,
                              createdAt: new Date().toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              }),
                              modelLabel: 'Arie Media Studio',
                              media: {
                                kind: 'music',
                                id: track.id,
                                title: track.title,
                                prompt,
                                mood: track.mood,
                                moodLabel: track.moodLabel,
                                bpm: track.bpm,
                                keyLabel: track.keyLabel,
                                durationSec: track.durationSec,
                                instrumentSummary: track.instrumentSummary,
                                lyrics: track.lyrics,
                                url: track.url,
                                waveform: track.waveform,
                              },
                            },
                          ]);
                        } finally {
                          setRenderStatus('');
                          setBusy(false);
                        }
                      }}
                      onRemixVideo={async (prompt, aspect: MediaAspect, scene: VisualSceneId) => {
                        if (busy) return;
                        setBusy(true);
                        setRenderStatus(`Menyiapkan video ${aspect}…`);
                        try {
                          const title = extractShortTitle(prompt, 'Video Arie Agen');
                          const baseImageUrl = renderPhotoFromPrompt(prompt, {
                            scene,
                            aspect,
                            showCaption: false,
                            seed: Date.now() % 9999,
                          }).dataUrl;
                          const videoResult = await renderPhotoToAnimeVideo({
                            imageDataUrl: baseImageUrl,
                            title,
                            subtitleLines: [title, 'Dibuat otomatis oleh Arie Agen'],
                            modelName: activeMode.label,
                            aspectRatio: aspect,
                            durationSec: 6,
                            motionStyle: scene === 'anime' ? 'action-pulse' : 'zoom-in',
                            onProgress: (pct) => setRenderStatus(`Merender video… ${pct}%`),
                          });
                          setMessages((prev) => [
                            ...prev,
                            {
                              id: `a-${Date.now()}`,
                              role: 'assistant',
                              text: `Versi baru video "${title}" (${aspect} · ${scene}).`,
                              createdAt: new Date().toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              }),
                              modelLabel: 'Arie Media Studio',
                              media: {
                                kind: 'video',
                                id: `vid-${Date.now()}`,
                                title,
                                prompt,
                                scene,
                                aspect,
                                ext: videoResult.ext,
                                durationSec: videoResult.durationSec,
                                url: videoResult.url,
                                posterDataUrl: videoResult.posterDataUrl,
                                hasAudio: videoResult.hasAudio,
                              },
                            },
                          ]);
                        } finally {
                          setRenderStatus('');
                          setBusy(false);
                        }
                      }}
                      onRemixImage={(prompt, aspect: MediaAspect, scene: VisualSceneId) => {
                        const photo = renderPhotoFromPrompt(prompt, {
                          scene,
                          aspect,
                          seed: Date.now() % 99999,
                        });
                        setMessages((prev) => [
                          ...prev,
                          {
                            id: `a-${Date.now()}`,
                            role: 'assistant',
                            text: `Variasi foto "${photo.title}" (${photo.sceneLabel} · ${aspect}).`,
                            createdAt: new Date().toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            }),
                            modelLabel: 'Arie Media Studio',
                            media: {
                              kind: 'image',
                              id: photo.id,
                              title: photo.title,
                              prompt,
                              scene: photo.scene,
                              sceneLabel: photo.sceneLabel,
                              aspect: photo.aspect,
                              dataUrl: photo.dataUrl,
                            },
                          },
                        ]);
                      }}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 px-1 text-[10px] text-zinc-500 tabular-nums">
                  <span>
                    {msg.role === 'user' ? 'Anda' : msg.modelLabel} · {msg.createdAt}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const fallbackCopy = () => {
                        const ta = document.createElement('textarea');
                        ta.value = msg.text;
                        ta.style.position = 'fixed';
                        ta.style.opacity = '0';
                        document.body.appendChild(ta);
                        ta.select();
                        try {
                          document.execCommand('copy');
                        } catch {
                          // ignore fallback error
                        }
                        document.body.removeChild(ta);
                      };
                      if (navigator.clipboard?.writeText) {
                        navigator.clipboard.writeText(msg.text).catch(fallbackCopy);
                      } else {
                        fallbackCopy();
                      }
                      setCopiedMsgId(msg.id);
                      onNotify('Teks berhasil disalin.');
                      window.setTimeout(() => {
                        setCopiedMsgId((cur) => (cur === msg.id ? null : cur));
                      }, 1500);
                    }}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 transition-colors"
                    aria-label="Salin pesan"
                  >
                    {copiedMsgId === msg.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>

                  {msg.role === 'assistant' && hasFencedCodeBlock(msg.text) && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const pureCode = extractPureCodeFromText(msg.text);
                          const ext = guessCodeExtension(msg.text, msg.skill ?? activeSkill);
                          const zip = new JSZip();
                          zip.file(`code_solution.${ext}`, pureCode);
                          const blob = await zip.generateAsync({ type: 'blob' });
                          downloadBlob(blob, `aridop-code-${Date.now()}.zip`);
                          onNotify('ZIP kode bersih berhasil diunduh.');
                        } catch {
                          onNotify('Gagal membuat ZIP kode.');
                        }
                      }}
                      className="inline-flex items-center gap-1 text-cyan-300/90 hover:text-cyan-200 transition-colors"
                      aria-label="Unduh kode murni sebagai ZIP"
                    >
                      <Download className="w-3 h-3" />
                      <span>ZIP Kode</span>
                    </button>
                  )}

                  {msg.role === 'assistant' && isOwner && user && msg.prompt && (
                    <button
                      type="button"
                      disabled={savingMsgId === msg.id}
                      onClick={async () => {
                        setSavingMsgId(msg.id);
                        try {
                          const saved = await saveCobySnippet(user, {
                            skill: msg.skill ?? activeSkill,
                            title: (msg.prompt || 'Snippet').slice(0, 80),
                            prompt: msg.prompt || '',
                            output: msg.text,
                          });
                          setSnippets((prev) => [saved, ...prev.filter((i) => i.id !== saved.id)]);
                          onNotify('Snippet tersimpan di cloud Admin.');
                        } catch {
                          onNotify('Gagal menyimpan snippet.');
                        } finally {
                          setSavingMsgId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-amber-300/90 hover:text-amber-200 transition-colors disabled:opacity-40"
                      aria-label="Simpan snippet ke cloud"
                    >
                      <Bookmark className="w-3 h-3" />
                      <span>{savingMsgId === msg.id ? 'Simpan…' : 'Simpan'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-zinc-300 px-2 py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-300" />
                <span>{renderStatus || 'Arie Agen sedang membaca…'}</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Docked Compact Composer matching Screenshot_20261226_131357_Chrome */}
      <div className="shrink-0 relative pt-1">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDraggingOver(true);
          }}
          onDragLeave={() => setDraggingOver(false)}
          onDrop={handleComposerDrop}
          className={`relative overflow-hidden rounded-[26px] border transition-all duration-300 ${
            frozen
              ? 'border-cyan-200/70 bg-[#141418] shadow-[0_0_26px_rgba(56,189,248,0.35)]'
              : draggingOver
              ? `${palette.accentBorder} bg-[#18181c]`
              : 'border-white/12 bg-[#141416] focus-within:border-white/25'
          }`}
        >
          {/* Attachment chips bar inside composer */}
          {attachments.length > 0 && (
            <div className="px-3.5 pt-2.5 flex flex-wrap gap-1.5">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-lg bg-zinc-900 border border-zinc-700/80 text-[11px] text-zinc-100 max-w-full"
                >
                  {att.kind === 'image' && att.previewDataUrl ? (
                    <img
                      src={att.previewDataUrl}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded object-cover shrink-0"
                    />
                  ) : att.kind === 'zip' ? (
                    <FileArchive className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  )}
                  <button
                    type="button"
                    onClick={() => att.kind === 'zip' && toggleZipExpand(att.id)}
                    className="truncate max-w-[120px]"
                  >
                    {att.name}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Hapus ${att.name}`}
                    className="p-0.5 rounded hover:bg-zinc-800 text-zinc-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Compact Textarea */}
          <div className="px-4 pt-3 pb-1">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              readOnly={frozen}
              onFocus={() =>
                !frozen && triggerTypingReaction(input, textareaRef.current?.selectionStart)
              }
              onChange={(e) => {
                if (frozen) return;
                setInput(e.target.value);
                triggerTypingReaction(e.target.value, e.target.selectionStart);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Type a message..."
              className="w-full max-h-20 resize-none bg-transparent text-[15px] leading-snug text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          {/* Compact Bottom Toolbar */}
          <div className="px-2.5 pb-2 pt-0.5 flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  closeAllPopovers();
                  setActionSheetOpen(true);
                }}
                aria-label="Lampirkan kamera, file, ZIP, atau gambar"
                className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-white/5 transition-colors"
              >
                <Paperclip className="w-[17px] h-[17px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={listening ? 'Hentikan rekaman suara' : 'Input suara'}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  listening
                    ? 'text-rose-400 bg-rose-500/15'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
              >
                {listening ? (
                  <MicOff className="w-[17px] h-[17px]" strokeWidth={1.8} />
                ) : (
                  <Mic className="w-[17px] h-[17px]" strokeWidth={1.8} />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setModeMenuOpen(false);
                  setToolsMenuOpen(false);
                  setWorkflowMenuOpen((prev) => !prev);
                }}
                aria-label="Pilih perintah cepat"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  workflowMenuOpen
                    ? 'text-zinc-100 bg-white/10'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
              >
                <GitFork className="w-[17px] h-[17px]" strokeWidth={1.8} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setModeMenuOpen(false);
                  setWorkflowMenuOpen(false);
                  setToolsMenuOpen((prev) => !prev);
                }}
                aria-label="Tema chat dan tools"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  toolsMenuOpen
                    ? 'text-zinc-100 bg-white/10'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
              >
                <LayoutGrid className="w-[17px] h-[17px]" strokeWidth={1.8} />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setWorkflowMenuOpen(false);
                  setToolsMenuOpen(false);
                  setModeMenuOpen((prev) => !prev);
                }}
                aria-label="Pilih Skill AI, Paket Akses, dan Model"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap border ${
                  modeMenuOpen
                    ? 'bg-white/15 border-white/25 text-white'
                    : COBY_SKILL_MAP[activeSkill].tier === 'ultimate'
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
                    : 'bg-white/5 border-white/10 text-zinc-100 hover:bg-white/10'
                }`}
              >
                <Sparkles className="w-3 h-3 text-cyan-300 shrink-0" />
                <span className="max-w-[116px] truncate">
                  {COBY_SKILL_MAP[activeSkill].label}
                </span>
                <span className="hidden sm:inline text-[10.5px] text-zinc-400 max-w-[72px] truncate">
                  · {activeMode.label}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-zinc-400 transition-transform shrink-0 ${
                    modeMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={busy || (!input.trim() && attachments.length === 0)}
                aria-label="Kirim pesan"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-zinc-100 hover:bg-white text-zinc-950 transition-all disabled:opacity-35 shrink-0"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4" strokeWidth={2.4} />
                )}
              </button>
            </div>
          </div>

          {/* === RANDOM 5-ANIMATION GEMOY ICE FROST OVERLAY === */}
          {frozen && (
            <GemoyFreezeOverlay
              sessionKey={freezeSessionKey}
              animIndex={freezeAnimIndex}
              secondsLeft={freezeSecondsLeft}
              onUnfreeze={unfreezeNow}
            />
          )}
        </div>

        {/* Floating Popovers rendered cleanly above the docked composer */}
        {workflowMenuOpen && (
          <div className="absolute left-0 bottom-full mb-2 z-40 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#18181b] border border-zinc-700/80 shadow-2xl p-2 space-y-1">
            <p className="px-2.5 pt-1 pb-1 text-[11px] font-medium text-zinc-400">
              Perintah &amp; Skill Cepat
            </p>
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  setWorkflowMenuOpen(false);
                  if (cmd.action === 'freeze') {
                    triggerAutoFreeze6s();
                  } else if (cmd.action === 'skills') {
                    setModeMenuOpen(true);
                  } else if (cmd.action === 'send') {
                    unfreezeNow();
                    void handleSend(cmd.prompt);
                  } else {
                    unfreezeNow();
                    setInput(cmd.prompt);
                    triggerTypingReaction(cmd.prompt);
                    textareaRef.current?.focus();
                  }
                }}
                className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-white/5 transition-colors"
              >
                <p className="text-xs font-medium text-zinc-100">{cmd.label}</p>
                <p className="text-[11px] text-zinc-400">{cmd.desc}</p>
              </button>
            ))}
          </div>
        )}

        {toolsMenuOpen && (
          <div className="absolute left-0 bottom-full mb-2 z-40 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#18181b] border border-zinc-700/80 shadow-2xl p-3 space-y-3">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 mb-2">
                <Palette className="w-3.5 h-3.5" />
                Tema Chat &amp; Maskot
              </p>
              <div className="grid grid-cols-5 gap-2">
                {(Object.keys(AGENT_THEME_PALETTES) as AgentThemeId[]).map((tid) => {
                  const p = AGENT_THEME_PALETTES[tid];
                  const selected = theme === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        setTheme(tid);
                        onNotify(`Tema diubah ke ${p.label}.`);
                      }}
                      title={p.label}
                      aria-label={`Tema ${p.label}`}
                      className={`h-8 rounded-xl transition-transform ${
                        selected ? 'ring-2 ring-white scale-105' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ background: p.sphereGradient }}
                    />
                  );
                })}
              </div>
            </div>
            <div className="pt-2 border-t border-zinc-800 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setIncognito((v) => !v);
                  onNotify(!incognito ? 'Mode Incognito aktif.' : 'Mode Incognito mati.');
                }}
                className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center justify-between text-xs text-zinc-200"
              >
                <span className="inline-flex items-center gap-2">
                  <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                  Incognito Mode
                </span>
                <span className={`text-[11px] ${incognito ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  {incognito ? 'Aktif' : 'Mati'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setToolsMenuOpen(false);
                  triggerAutoFreeze6s();
                }}
                className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center gap-2 text-xs text-cyan-200"
              >
                <Snowflake className="w-3.5 h-3.5" />
                <span>Beku Otomatis (6 detik)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setToolsMenuOpen(false);
                  setModeMenuOpen(true);
                }}
                className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center gap-2 text-xs text-zinc-100"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                <span>23 Skill AI &amp; Model</span>
              </button>
              {isOwner && user && (
                <button
                  type="button"
                  onClick={async () => {
                    setToolsMenuOpen(false);
                    setSnippetsModalOpen(true);
                    setLoadingSnippets(true);
                    try {
                      const page = await listCobySnippetsPage(user, { skillFilter: 'all', cursor: null });
                      setSnippets(page.items);
                    } catch {
                      onNotify('Gagal memuat snippet tersimpan.');
                    } finally {
                      setLoadingSnippets(false);
                    }
                  }}
                  className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center gap-2 text-xs text-amber-200"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Snippet Cloud Admin</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setToolsMenuOpen(false);
                  setProModalOpen(true);
                }}
                className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center gap-2 text-xs text-emerald-300"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Lihat Fitur Pro Plan</span>
              </button>
            </div>
          </div>
        )}

        <UnifiedSkillModelMenu
          open={modeMenuOpen}
          onClose={() => setModeMenuOpen(false)}
          models={MODE_OPTIONS.map((m) => ({
            id: m.id,
            label: m.label,
            description: m.description,
          }))}
          activeModelId={modeId}
          onSelectModel={(id) => {
            setModeId(id);
            const found = MODE_OPTIONS.find((m) => m.id === id);
            if (found) onNotify(`Model: ${found.label}`);
          }}
          activeSkillId={activeSkill}
          onSelectSkill={(skill: CobySkill, useSamplePrompt?: boolean) => {
            setActiveSkill(skill.id);
            if (useSamplePrompt) {
              unfreezeNow();
              setInput(skill.samplePrompt);
              triggerTypingReaction(skill.samplePrompt);
              window.setTimeout(() => textareaRef.current?.focus(), 60);
            } else {
              onNotify(`Skill aktif: ${skill.label} (/${skill.alias})`);
            }
          }}
          isOwner={isOwner}
          hasFullAccess={hasFullAccess}
          hasFreeTime={hasFreeTime}
          freeTimeLabel={freeTimeLabel}
          canActivateFreeTime={canActivateFreeTime}
          purchasedSkills={purchasedSkills}
          trialCredits={trialCredits}
          onBuySkill={onBuySkill}
          onActivateFreeTime={onActivateFreeTime}
          onActivatePro={onActivatePro}
        />

        {!isVerifiedUser && (
          <div className="mt-1.5 px-2 flex items-center justify-between text-[10.5px] text-zinc-500">
            <span className="truncate">Mode pratinjau lokal · ZIP &amp; Beku 6d aktif</span>
            <button
              type="button"
              onClick={onRequireLogin}
              className="text-zinc-300 hover:text-white underline underline-offset-2 whitespace-nowrap ml-2"
            >
              Masuk Google
            </button>
          </div>
        )}
      </div>

      {/* Pro Plan Modal Sheet (keeps chat screen compact & never overflows!) */}
      {proModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setProModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Fitur Pro Plan"
        >
          <div
            className="w-full sm:max-w-xl max-h-[86dvh] overflow-y-auto rounded-t-[28px] sm:rounded-3xl bg-[#111113] border border-zinc-800 relative arie-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setProModalOpen(false)}
              aria-label="Tutup daftar Pro"
              className="sticky top-3 float-right mr-3 mt-3 z-20 w-8 h-8 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <ProPlanShowcase
              hasProAccess={hasProAccess}
              canActivateFreeTime={canActivateFreeTime}
              incognitoEnabled={incognito}
              onToggleIncognito={() => {
                setIncognito((v) => !v);
                onNotify(!incognito ? 'Mode Incognito aktif.' : 'Mode Incognito dimatikan.');
              }}
              onSelectFeature={handleProFeatureSelect}
              onSelectModelPreset={(modelPresetId) => {
                setModeId(modelPresetId);
                setProModalOpen(false);
                onNotify(
                  `Preset dipilih: ${
                    MODE_OPTIONS.find((m) => m.id === modelPresetId)?.label ?? modelPresetId
                  }`
                );
              }}
              onActivatePro={() => {
                setProModalOpen(false);
                onActivatePro();
              }}
              onActivateFreeTime={() => {
                setProModalOpen(false);
                onActivateFreeTime();
              }}
            />
          </div>
        </div>
      )}

      {/* Admin Cloud Snippets Modal */}
      {snippetsModalOpen && isOwner && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSnippetsModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Snippet Cloud Admin"
        >
          <div
            className="w-full sm:max-w-lg max-h-[75dvh] flex flex-col rounded-t-[24px] sm:rounded-2xl bg-[#121216] border border-zinc-800 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-300" />
                <span>Snippet Tersimpan ({snippets.length})</span>
              </p>
              <button
                type="button"
                onClick={() => setSnippetsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
              {loadingSnippets ? (
                <p className="text-xs text-zinc-400 text-center py-6">Memuat snippet…</p>
              ) : snippets.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">
                  Belum ada snippet tersimpan. Tekan &ldquo;Simpan&rdquo; di bawah jawaban AI.
                </p>
              ) : (
                snippets.map((snip) => (
                  <div
                    key={snip.id}
                    className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-100 truncate">
                        {snip.title}
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!user) return;
                          try {
                            await deleteCobySnippet(user, snip.id);
                            setSnippets((prev) => prev.filter((i) => i.id !== snip.id));
                            onNotify('Snippet dihapus.');
                          } catch {
                            onNotify('Gagal menghapus snippet.');
                          }
                        }}
                        className="text-zinc-500 hover:text-rose-300 shrink-0"
                        aria-label="Hapus snippet"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[10px] text-cyan-300">
                      {COBY_SKILL_MAP[snip.skill]?.label ?? snip.skill}
                    </p>
                    <pre className="text-[11px] text-zinc-300 whitespace-pre-wrap font-mono bg-black/40 rounded-lg p-2 max-h-28 overflow-y-auto select-text">
                      {snip.output}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* White Bottom Action Sheet matching Screenshot 3 (Kamera, File, ZIP, Gambar) */}
      <ActionSheetPicker
        open={actionSheetOpen}
        onClose={() => setActionSheetOpen(false)}
        onPickCamera={() => cameraInputRef.current?.click()}
        onPickFile={() => fileInputRef.current?.click()}
        onPickZip={() => zipInputRef.current?.click()}
        onPickImage={() => imageInputRef.current?.click()}
      />
    </div>
  );
}
