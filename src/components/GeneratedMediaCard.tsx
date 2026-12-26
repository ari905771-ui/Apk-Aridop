import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  Image as ImageIcon,
  Music,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MediaAspect, MusicMoodId, VisualSceneId } from '../utils/mediaIntent';

export type GeneratedMediaPayload =
  | {
      kind: 'music';
      id: string;
      title: string;
      prompt: string;
      mood: MusicMoodId;
      moodLabel: string;
      bpm: number;
      keyLabel: string;
      durationSec: number;
      instrumentSummary?: string;
      lyrics?: string;
      url: string;
      waveform: number[];
    }
  | {
      kind: 'video';
      id: string;
      title: string;
      prompt: string;
      scene: VisualSceneId;
      aspect: MediaAspect;
      ext: 'webm' | 'mp4';
      durationSec: number;
      url: string;
      posterDataUrl: string;
      hasAudio: boolean;
    }
  | {
      kind: 'image';
      id: string;
      title: string;
      prompt: string;
      scene: VisualSceneId;
      sceneLabel: string;
      aspect: MediaAspect;
      dataUrl: string;
    };

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function safeFileSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'arie-media'
  );
}

interface GeneratedMediaCardProps {
  media: GeneratedMediaPayload;
  onRemixMusic?: (prompt: string, mood: MusicMoodId, remixSeed?: number) => void;
  onRemixVideo?: (prompt: string, aspect: MediaAspect, scene: VisualSceneId) => void;
  onRemixImage?: (prompt: string, aspect: MediaAspect, scene: VisualSceneId) => void;
}

export function GeneratedMediaCard({
  media,
  onRemixMusic,
  onRemixVideo,
  onRemixImage,
}: GeneratedMediaCardProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [showLyrics, setShowLyrics] = useState(false);
  const [speakingLyrics, setSpeakingLyrics] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setCurrentSec(0);
    setShowLyrics(false);
    setSpeakingLyrics(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [media.id]);

  if (media.kind === 'music') {
    const togglePlay = () => {
      const el = audioRef.current;
      if (!el) return;
      if (playing) {
        el.pause();
      } else {
        void el.play();
      }
    };

    const moodButtons: { id: MusicMoodId; label: string }[] = [
      { id: 'glacial', label: 'Es' },
      { id: 'lofi', label: 'Lo-Fi' },
      { id: 'sad', label: 'Sedih' },
      { id: 'epic', label: 'Epic' },
      { id: 'cyber', label: 'Cyber' },
      { id: 'dj', label: 'DJ' },
      { id: 'rock', label: 'Rock' },
      { id: 'dangdut', label: 'Dangdut' },
      { id: 'jazz', label: 'Jazz' },
      { id: 'happy', label: 'Ceria' },
      { id: 'retro', label: '8-Bit' },
    ];

    const toggleSpeakLyrics = () => {
      if (!media.lyrics || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      const synth = window.speechSynthesis;
      if (speakingLyrics) {
        synth.cancel();
        setSpeakingLyrics(false);
        return;
      }
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(media.lyrics);
      utter.lang = 'id-ID';
      utter.rate = 0.96;
      utter.onend = () => setSpeakingLyrics(false);
      utter.onerror = () => setSpeakingLyrics(false);
      setSpeakingLyrics(true);
      synth.speak(utter);
    };

    return (
      <div className="mt-2 rounded-2xl bg-[#0e1014] border border-zinc-700/80 p-3 space-y-2.5 w-full min-w-[230px]">
        <audio
          ref={audioRef}
          src={media.url}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setProgress(0);
            setCurrentSec(0);
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            const dur = Math.max(0.1, el.duration || media.durationSec);
            setCurrentSec(el.currentTime);
            setProgress(Math.min(1, el.currentTime / dur));
          }}
        />

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Jeda musik' : 'Putar musik'}
            className="w-10 h-10 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center shrink-0 transition-transform active:scale-95"
          >
            {playing ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-zinc-100 truncate flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">{media.title}</span>
            </p>
            <p className="text-[10.5px] text-zinc-400 truncate tabular-nums">
              {media.moodLabel} · {media.bpm} BPM · {media.keyLabel}
            </p>
            {media.instrumentSummary && (
              <p className="text-[10px] text-cyan-200/75 truncate">
                {media.instrumentSummary}
              </p>
            )}
          </div>

          <a
            href={media.url}
            download={`${safeFileSlug(media.title)}.wav`}
            aria-label="Unduh file WAV"
            className="p-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 transition-colors shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Waveform bars */}
        <div
          className="flex items-center gap-[3px] h-9 px-1 cursor-pointer"
          onClick={(e) => {
            const el = audioRef.current;
            if (!el || !el.duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            el.currentTime = ratio * el.duration;
          }}
        >
          {media.waveform.map((peak, i) => {
            const active = i / media.waveform.length <= progress;
            return (
              <span
                key={i}
                className={`flex-1 rounded-full transition-colors ${
                  active ? 'bg-cyan-300' : 'bg-zinc-700'
                }`}
                style={{ height: `${Math.round(peak * 100)}%` }}
              />
            );
          })}
        </div>

        <div className="space-y-2 text-[10.5px] text-zinc-400 tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span>
              {formatClock(currentSec)} / {formatClock(media.durationSec)}
            </span>
            <div className="flex items-center gap-1.5">
              {media.lyrics && (
                <button
                  type="button"
                  onClick={() => setShowLyrics((v) => !v)}
                  className="px-2 py-0.5 rounded-md border bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
                >
                  {showLyrics ? 'Tutup Lirik' : 'Lirik'}
                </button>
              )}
              {onRemixMusic && (
                <button
                  type="button"
                  onClick={() => onRemixMusic(media.prompt, media.mood, Date.now())}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border bg-zinc-900 border-cyan-300/35 text-cyan-200 hover:bg-cyan-400/15 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>Acak Baru</span>
                </button>
              )}
            </div>
          </div>

          {onRemixMusic && (
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {moodButtons.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onRemixMusic(media.prompt, b.id, Date.now())}
                  className={`px-2 py-0.5 rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    media.mood === b.id
                      ? 'bg-cyan-400/20 border-cyan-300/50 text-cyan-100'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          )}

          {media.lyrics && showLyrics && (
            <div className="rounded-xl bg-black/45 border border-zinc-800/90 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300/90">
                  Lirik Lagu
                </span>
                {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                  <button
                    type="button"
                    onClick={toggleSpeakLyrics}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[10px]"
                  >
                    {speakingLyrics ? (
                      <>
                        <VolumeX className="w-3 h-3 text-rose-300" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3 text-cyan-300" />
                        <span>Baca Lirik</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              <pre className="text-[11px] leading-relaxed text-zinc-200 whitespace-pre-wrap font-sans select-text max-h-36 overflow-y-auto">
                {media.lyrics}
              </pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (media.kind === 'video') {
    const aspectOptions: { id: MediaAspect; label: string }[] = [
      { id: '9:16', label: '9:16' },
      { id: '16:9', label: '16:9' },
      { id: '1:1', label: '1:1' },
    ];
    const sceneOptions: { id: VisualSceneId; label: string }[] = [
      { id: 'glacial', label: 'Es' },
      { id: 'sunset', label: 'Senja' },
      { id: 'cyber', label: 'Cyber' },
      { id: 'anime', label: 'Anime' },
    ];

    return (
      <div className="mt-2 rounded-2xl bg-[#0e1014] border border-zinc-700/80 overflow-hidden w-full max-w-[320px]">
        <div className="bg-black flex items-center justify-center">
          <video
            src={media.url}
            poster={media.posterDataUrl}
            controls
            playsInline
            loop
            className={`w-full ${
              media.aspect === '9:16' ? 'max-h-[300px]' : 'max-h-[210px]'
            } object-contain`}
          />
        </div>
        <div className="p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-100 truncate flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                <span className="truncate">{media.title}</span>
              </p>
              <p className="text-[10.5px] text-zinc-400 tabular-nums">
                {media.aspect} · {media.durationSec}d · {media.ext.toUpperCase()}
                {media.hasAudio ? ' · Audio' : ''}
              </p>
            </div>
            <a
              href={media.url}
              download={`${safeFileSlug(media.title)}.${media.ext}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-[11px] font-semibold shrink-0"
            >
              <Download className="w-3 h-3" />
              <span>Unduh</span>
            </a>
          </div>

          {onRemixVideo && (
            <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-zinc-800/80">
              {aspectOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onRemixVideo(media.prompt, opt.id, media.scene)}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] border transition-colors ${
                    media.aspect === opt.id
                      ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              {sceneOptions.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onRemixVideo(media.prompt, media.aspect, sc.id)}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] border transition-colors ${
                    media.scene === sc.id
                      ? 'bg-cyan-400/20 border-cyan-300/50 text-cyan-100'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Image / Photo Card
  const imgScenes: { id: VisualSceneId; label: string }[] = [
    { id: 'glacial', label: 'Es' },
    { id: 'sunset', label: 'Senja' },
    { id: 'city', label: 'Kota' },
    { id: 'space', label: 'Galaksi' },
    { id: 'anime', label: 'Anime' },
  ];

  return (
    <div className="mt-2 rounded-2xl bg-[#0e1014] border border-zinc-700/80 overflow-hidden w-full max-w-[320px]">
      <img
        src={media.dataUrl}
        alt={media.title}
        referrerPolicy="no-referrer"
        className={`w-full ${
          media.aspect === '9:16' ? 'max-h-[300px]' : 'max-h-[220px]'
        } object-cover bg-black`}
      />
      <div className="p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-100 truncate flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">{media.title}</span>
            </p>
            <p className="text-[10.5px] text-zinc-400">
              {media.sceneLabel} · {media.aspect} · PNG
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onRemixImage && (
              <button
                type="button"
                onClick={() => onRemixImage(media.prompt, media.aspect, media.scene)}
                aria-label="Buat variasi foto"
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
            <a
              href={media.dataUrl}
              download={`${safeFileSlug(media.title)}.png`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-[11px] font-semibold"
            >
              <Download className="w-3 h-3" />
              <span>Unduh</span>
            </a>
          </div>
        </div>

        {onRemixImage && (
          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-zinc-800/80">
            {(['16:9', '9:16', '1:1'] as MediaAspect[]).map((asp) => (
              <button
                key={asp}
                type="button"
                onClick={() => onRemixImage(media.prompt, asp, media.scene)}
                className={`px-2 py-0.5 rounded-md text-[10.5px] border transition-colors ${
                  media.aspect === asp
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {asp}
              </button>
            ))}
            {imgScenes.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => onRemixImage(media.prompt, media.aspect, sc.id)}
                className={`px-2 py-0.5 rounded-md text-[10.5px] border transition-colors ${
                  media.scene === sc.id
                    ? 'bg-cyan-400/20 border-cyan-300/50 text-cyan-100'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
