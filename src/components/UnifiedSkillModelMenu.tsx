import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Lock,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  COBY_SKILLS,
  CobySkill,
  CobySkillId,
  FREE_TRIAL_COST_PER_QUESTION,
  FREE_TRIAL_INITIAL_CREDITS,
  FREE_USER_SKILLS,
  FULL_ACCESS_MONTHLY_PRICE,
  PurchasableItemId,
  hasUnlimitedSkillAccess,
  isSkillUnlockedForUser,
} from '../data/cobySkills';

export interface AgentModelOption {
  id: string;
  label: string;
  description: string;
}

interface UnifiedSkillModelMenuProps {
  open: boolean;
  onClose: () => void;
  models: AgentModelOption[];
  activeModelId: string;
  onSelectModel: (id: string) => void;
  activeSkillId: CobySkillId;
  onSelectSkill: (skill: CobySkill, useSamplePrompt?: boolean) => void;
  isOwner: boolean;
  hasFullAccess: boolean;
  hasFreeTime: boolean;
  freeTimeLabel?: string;
  canActivateFreeTime: boolean;
  purchasedSkills: PurchasableItemId[];
  trialCredits: number;
  onBuySkill?: (skillId: PurchasableItemId, priceLabel?: string) => void;
  onActivateFreeTime: () => void;
  onActivatePro: () => void;
}

export function UnifiedSkillModelMenu({
  open,
  onClose,
  models,
  activeModelId,
  onSelectModel,
  activeSkillId,
  onSelectSkill,
  isOwner,
  hasFullAccess,
  hasFreeTime,
  freeTimeLabel,
  canActivateFreeTime,
  purchasedSkills,
  trialCredits,
  onBuySkill,
  onActivateFreeTime,
  onActivatePro,
}: UnifiedSkillModelMenuProps) {
  const [tab, setTab] = useState<'skills' | 'models'>('skills');
  const [query, setQuery] = useState('');

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COBY_SKILLS;
    return COBY_SKILLS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.alias.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const activeModel = models.find((m) => m.id === activeModelId) ?? models[0];
  const activeSkill = COBY_SKILLS.find((s) => s.id === activeSkillId) ?? COBY_SKILLS[0];

  const accessBadge = isOwner
    ? { label: 'Admin Gratis Penuh', color: 'text-emerald-300' }
    : hasFullAccess
    ? { label: 'Full Akses Aktif', color: 'text-emerald-300' }
    : hasFreeTime
    ? { label: `Free Time · ${freeTimeLabel ?? '15:00'}`, color: 'text-cyan-300' }
    : {
        label: `Gratis · ${trialCredits}/${FREE_TRIAL_INITIAL_CREDITS} token`,
        color: trialCredits >= FREE_TRIAL_COST_PER_QUESTION ? 'text-blue-300' : 'text-rose-300',
      };

  return (
    <div
      className="absolute right-0 bottom-full mb-2 z-50 w-[min(360px,calc(100vw-1.5rem))] max-h-[68dvh] flex flex-col rounded-2xl bg-[#151519] border border-zinc-700/90 shadow-2xl overflow-hidden"
      role="dialog"
      aria-label="Pilih Skill AI, Paket Akses, dan Model"
    >
      {/* Header & Paket Akses Summary */}
      <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-zinc-800/90 bg-[#18181d] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5 truncate">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>Skill AI &amp; Model ({COBY_SKILLS.length})</span>
            </p>
            <p className={`text-[10.5px] font-medium truncate tabular-nums ${accessBadge.color}`}>
              {accessBadge.label}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {!isOwner && !hasFullAccess && canActivateFreeTime && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onActivateFreeTime();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-[10px] font-semibold text-cyan-100 whitespace-nowrap"
              >
                <Clock className="w-3 h-3" />
                <span>Free 15m</span>
              </button>
            )}
            {!isOwner && !hasFullAccess && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onActivatePro();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[10px] font-semibold text-amber-200 whitespace-nowrap"
              >
                <Crown className="w-3 h-3" />
                <span>Full</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup menu skill dan model"
              className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Unified Tabs */}
        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-black/40 border border-zinc-800">
          <button
            type="button"
            onClick={() => setTab('skills')}
            className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
              tab === 'skills'
                ? 'bg-zinc-100 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            23 Skill AI
          </button>
          <button
            type="button"
            onClick={() => setTab('models')}
            className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
              tab === 'models'
                ? 'bg-zinc-100 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Model AI ({models.length})
          </button>
        </div>
      </div>

      {/* Body */}
      {tab === 'skills' ? (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="shrink-0 px-2.5 py-2 border-b border-zinc-800/70">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-black/40 border border-zinc-800 focus-within:border-zinc-600">
              <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari skill atau alias (py, sf, gta, heck…)"
                className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-zinc-500 hover:text-zinc-200"
                  aria-label="Hapus pencarian skill"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-1">
            {filteredSkills.length === 0 ? (
              <p className="text-center text-xs text-zinc-500 py-6">
                Skill &ldquo;{query}&rdquo; tidak ditemukan.
              </p>
            ) : (
              filteredSkills.map((skill) => {
                const isSelected = skill.id === activeSkillId;
                const unlocked = isSkillUnlockedForUser(
                  skill.id,
                  isOwner,
                  purchasedSkills,
                  hasFullAccess,
                  hasFreeTime
                );
                const unlimited = hasUnlimitedSkillAccess(
                  skill.id,
                  isOwner,
                  purchasedSkills,
                  hasFullAccess
                );
                const isUltimate = skill.tier === 'ultimate';
                const isFreeSkill = FREE_USER_SKILLS.has(skill.id);

                const statusText = isOwner
                  ? 'Gratis Admin'
                  : hasFullAccess
                  ? 'Full Akses'
                  : unlimited
                  ? 'Dibeli'
                  : hasFreeTime
                  ? 'Free Time'
                  : isFreeSkill
                  ? skill.id === 'freetime'
                    ? '15 mnt/hari'
                    : `${trialCredits}t`
                  : skill.price ?? 'Berbayar';

                return (
                  <div
                    key={skill.id}
                    className={`rounded-xl border p-2 transition-colors ${
                      isSelected
                        ? isUltimate
                          ? 'bg-amber-500/15 border-amber-400/60'
                          : 'bg-white/10 border-zinc-500/60'
                        : unlocked
                        ? isUltimate
                          ? 'bg-amber-500/5 border-amber-500/25 hover:bg-amber-500/10'
                          : 'bg-zinc-900/50 border-zinc-800/80 hover:bg-zinc-800/60'
                        : 'bg-black/30 border-zinc-800/60 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!unlocked) {
                            if (skill.id === 'freetime') {
                              onClose();
                              onActivateFreeTime();
                              return;
                            }
                            if (onBuySkill) {
                              onClose();
                              onBuySkill(skill.id, skill.price);
                              return;
                            }
                          }
                          onSelectSkill(skill, false);
                          onClose();
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {!unlocked && (
                            <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                          )}
                          <span
                            className={`text-xs font-semibold truncate ${
                              isUltimate ? 'text-amber-200' : 'text-zinc-100'
                            }`}
                          >
                            {skill.label}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-black/50 border border-zinc-700/80 text-[9.5px] font-mono text-zinc-300">
                            /{skill.alias}
                          </span>
                          {isUltimate && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-400/20 text-[9px] font-bold text-amber-200">
                              GOD
                            </span>
                          )}
                          {isSelected && unlocked && (
                            <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-zinc-400 line-clamp-2">
                          {skill.description}
                        </p>
                      </button>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap ${
                            unlocked
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          }`}
                        >
                          {statusText}
                        </span>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectSkill(skill, true);
                              onClose();
                            }}
                            className="text-[10px] font-medium text-cyan-300 hover:text-cyan-200 underline underline-offset-2 whitespace-nowrap"
                          >
                            Contoh
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              if (skill.id === 'freetime') {
                                onActivateFreeTime();
                              } else {
                                onBuySkill?.(skill.id, skill.price);
                              }
                            }}
                            className="text-[10px] font-medium text-amber-300 hover:text-amber-200 underline underline-offset-2 whitespace-nowrap"
                          >
                            Buka
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-1">
          {models.map((opt) => {
            const active = opt.id === activeModelId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectModel(opt.id);
                  onClose();
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-white/10 border-zinc-500/60 text-zinc-50'
                    : 'bg-zinc-900/40 border-zinc-800/70 text-zinc-300 hover:bg-zinc-800/60'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{opt.label}</p>
                  <p className="text-[10.5px] text-zinc-400 truncate">{opt.description}</p>
                </div>
                {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
          {!isOwner && !hasFullAccess && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onActivatePro();
              }}
              className="w-full mt-2 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-medium text-amber-200 text-center"
            >
              Pesan Full Akses ({FULL_ACCESS_MONTHLY_PRICE})
            </button>
          )}
        </div>
      )}

      {/* Compact Active Footer */}
      <div className="shrink-0 px-3 py-1.5 border-t border-zinc-800/90 bg-[#121216] flex items-center justify-between gap-2 text-[10px] text-zinc-400">
        <span className="truncate">
          Aktif: <strong className="text-zinc-200">{activeSkill.label}</strong> ·{' '}
          <strong className="text-zinc-200">{activeModel.label}</strong>
        </span>
        <span className="text-zinc-500 shrink-0">/{activeSkill.alias}</span>
      </div>
    </div>
  );
}
