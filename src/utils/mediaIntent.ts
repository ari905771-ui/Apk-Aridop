export type MediaIntentKind = 'chat' | 'music' | 'video' | 'image' | 'freeze';

export type MusicMoodId =
  | 'glacial'
  | 'lofi'
  | 'sad'
  | 'epic'
  | 'cyber'
  | 'dj'
  | 'rock'
  | 'dangdut'
  | 'jazz'
  | 'happy'
  | 'retro';

export type VisualSceneId =
  | 'glacial'
  | 'sunset'
  | 'ocean'
  | 'city'
  | 'forest'
  | 'space'
  | 'cyber'
  | 'anime';

export type MediaAspect = '16:9' | '9:16' | '1:1';

const EXPLICIT_CODE_RE =
  /\b(html|css|javascript|typescript|python|java|php|kode\s+lengkap|source\s+code|buat\s+web|bikin\s+web|web\s+app|kalkulator|script\s+coding|coding|react|tailwind)\b/i;

const FREEZE_RE =
  /^\/?(beku|freeze|bekukan)$|\b(bekukan\s+(keyboard|layar|teks)|efek\s+beku)\b/i;

const MUSIC_RE =
  /\b(musik|music|lagu|song|audio|beat|melodi|melody|irama|instrumen|instrumental|synth|synthesizer|lo-?fi|ambient|soundtrack|bgm|nada|hip\s*hop|phonk|piano|gitar|guitar|drum|remix|glacial\s+synth|track|dangdut|koplo|dj|jedag[\s-]*jedug|edm|techno|dubstep|house|trance|rock|metal|punk|jazz|bossa|rap|trap|reggae|akustik|acoustic|ballad|balad|galau|orkestra|orchestra|chiptune|8[\s-]*bit|retro\s+game|seruling|flute|biola|violin|lirik|lyrics|kpop|jpop|pop)\b/i;

const VIDEO_RE =
  /\b(video|animasi|animation|klip|clip|mp4|webm|reels?|tiktok|shorts?|trailer|storyboard|film|movie|iklan\s+vertikal|vertical\s+ad)\b/i;

const IMAGE_RE =
  /\b(foto|photo|gambar|image|picture|poster|wallpaper|ilustrasi|illustration|lukisan|painting|potret|portrait|pemandangan|scenery|banner|cover|thumbnail|desain\s+visual|art|artwork)\b/i;

const CREATION_VERB_RE =
  /\b(buat|buatkan|bikin|bikinkan|render|generate|ciptakan|kirim|kasih|tampilkan|mau|pengen|ingin|bikinin|coba|contoh|play|putar|nyanyi|mainkan|ubah|ganti)\b/i;

export function detectMediaIntent(prompt: string): MediaIntentKind {
  const cleaned = prompt.trim();
  if (!cleaned) return 'chat';

  if (FREEZE_RE.test(cleaned)) {
    return 'freeze';
  }

  // Respect explicit requests for HTML / web / source code
  if (
    EXPLICIT_CODE_RE.test(cleaned) &&
    !/\b(jangan\s+kirim\s+html|tanpa\s+html)\b/i.test(cleaned)
  ) {
    return 'chat';
  }

  const wantsVideo = VIDEO_RE.test(cleaned);
  const wantsMusic = MUSIC_RE.test(cleaned);
  const wantsImage = IMAGE_RE.test(cleaned);
  const hasActionVerb = CREATION_VERB_RE.test(cleaned);
  const isQuestion = /\?\s*$/.test(cleaned) && !hasActionVerb;

  // Video takes priority when explicitly requested (e.g. "video iklan dengan musik latar")
  if (wantsVideo && (hasActionVerb || !isQuestion)) {
    return 'video';
  }
  if (wantsMusic && (hasActionVerb || !isQuestion)) {
    return 'music';
  }
  if (wantsImage && (hasActionVerb || !isQuestion)) {
    return 'image';
  }

  return 'chat';
}

export function detectMusicMood(prompt: string): MusicMoodId {
  const p = prompt.toLowerCase();
  if (/(dangdut|koplo|kendang|goyang|tarik\s+sis|ambyar|campursari)/.test(p)) {
    return 'dangdut';
  }
  if (/(jedag[\s-]*jedug|\bdj\b|edm|house|trance|club|dugem|party|pesta|rave|dubstep)/.test(p)) {
    return 'dj';
  }
  if (/(rock|metal|punk|distorsi|heavy|hardcore|band|gitar\s+listrik)/.test(p)) {
    return 'rock';
  }
  if (/(8[\s-]*bit|chiptune|retro|arcade|pixel|nintendo|mario|game\s+jadul)/.test(p)) {
    return 'retro';
  }
  if (/(jazz|bossa|swing|sax|saksofon|kafe|cafe|blues|smooth)/.test(p)) {
    return 'jazz';
  }
  if (/(sedih|galau|patah\s+hati|menangis|nangis|rindu|kehilangan|ballad|balad|haru|melow|mellow|piano\s+sedih|sepi)/.test(p)) {
    return 'sad';
  }
  if (/(es|dingin|beku|glacial|ice|frost|snow|salju|kutub|arctic|aurora|winter|ambient)/.test(p)) {
    return 'glacial';
  }
  if (/(epic|sinematik|cinematic|anime|action|pertarungan|hero|perang|dramatis|orchestra|orkestra)/.test(p)) {
    return 'epic';
  }
  if (/(cyber|phonk|bass|trap|techno|elektronik|electronic|neon|synthwave|rap|hip[\s-]*hop)/.test(p)) {
    return 'cyber';
  }
  if (/(ceria|happy|senang|pop|upbeat|pagi|cerah|semangat|lucu|fun|summer|joget|ulang\s+tahun|birthday)/.test(p)) {
    return 'happy';
  }
  if (/(lofi|lo-fi|santai|chill|malam|hujan|rain|kopi|belajar|tidur|kalem|tenang)/.test(p)) {
    return 'lofi';
  }
  // Pick a deterministic mood from the prompt itself if no genre keyword was specified
  const fallbackPool: MusicMoodId[] = ['happy', 'lofi', 'epic', 'jazz', 'cyber', 'sad', 'glacial'];
  let hash = 0;
  for (let i = 0; i < p.length; i++) {
    hash = (hash * 31 + p.charCodeAt(i)) >>> 0;
  }
  return fallbackPool[hash % fallbackPool.length];
}

export function detectMusicBpm(prompt: string, defaultBpm: number): number {
  const bpmMatch = prompt.match(/\b(\d{2,3})\s*bpm\b/i);
  if (bpmMatch) {
    const val = Number(bpmMatch[1]);
    if (Number.isFinite(val) && val >= 55 && val <= 190) {
      return Math.round(val);
    }
  }
  const p = prompt.toLowerCase();
  if (/(sangat\s+lambat|super\s+lambat|very\s+slow)/.test(p)) return Math.max(58, defaultBpm - 24);
  if (/(lambat|pelan|slow|kalem|tenang|santai|tidur)/.test(p)) return Math.max(62, defaultBpm - 14);
  if (/(sangat\s+cepat|ngebut|super\s+cepat|hyper|very\s+fast)/.test(p)) return Math.min(180, defaultBpm + 26);
  if (/(cepat|kencang|fast|semangat|energi|enerjik|upbeat)/.test(p)) return Math.min(165, defaultBpm + 14);
  return defaultBpm;
}

export function detectMusicDurationSec(prompt: string, defaultSec = 18): number {
  const minMatch = prompt.match(/\b(\d+)\s*(menit|min|minute)/i);
  if (minMatch) {
    const mins = Number(minMatch[1]);
    if (Number.isFinite(mins) && mins >= 1) return Math.min(40, Math.round(mins * 30));
  }
  const secMatch = prompt.match(/\b(\d{1,3})\s*(detik|dtk|sec|second|s\b)/i);
  if (secMatch) {
    const sec = Number(secMatch[1]);
    if (Number.isFinite(sec) && sec >= 6) return Math.min(45, Math.round(sec));
  }
  return defaultSec;
}

export function promptWantsLyrics(prompt: string): boolean {
  return /\b(lirik|lyrics|nyanyi|menyanyi|vokal|vocal|lagu\s+tentang|bait|reff|chorus)\b/i.test(
    prompt
  );
}

export function detectVisualScene(prompt: string): VisualSceneId {
  const p = prompt.toLowerCase();
  if (/(es|beku|glacial|salju|snow|ice|frost|kutub|arctic|aurora|dingin|winter)/.test(p)) {
    return 'glacial';
  }
  if (/(sunset|senja|sore|matahari\s+terbenam|golden|jingga|orange|dawn|fajar)/.test(p)) {
    return 'sunset';
  }
  if (/(laut|pantai|ocean|sea|beach|ombak|wave|pulau|island|air|sungai|danau)/.test(p)) {
    return 'ocean';
  }
  if (/(kota|city|gedung|skyline|tokyo|jakarta|jalan|malam|street|lampu)/.test(p)) {
    return 'city';
  }
  if (/(hutan|forest|pohon|gunung|alam|nature|mountain|hijau|bukit)/.test(p)) {
    return 'forest';
  }
  if (/(angkasa|space|galaxy|galaksi|bintang|star|planet|bulan|moon|nebula|kosmik)/.test(p)) {
    return 'space';
  }
  if (/(cyber|neon|futuristic|futuristik|robot|synthwave|vaporwave|laser|hacker|matrix)/.test(p)) {
    return 'cyber';
  }
  if (/(anime|manga|karakter|hero|sakura|pedang|ninja|samurai|action)/.test(p)) {
    return 'anime';
  }
  return 'sunset';
}

export function detectAspectRatio(prompt: string): MediaAspect {
  const p = prompt.toLowerCase();
  if (/(9:16|vertikal|vertical|tiktok|reels?|shorts?|story|hp|potret|portrait)/.test(p)) {
    return '9:16';
  }
  if (/(1:1|kotak|square|instagram\s+feed|avatar|icon|logo)/.test(p)) {
    return '1:1';
  }
  return '16:9';
}

export function extractShortTitle(prompt: string, fallback: string): string {
  const cleaned = prompt
    .replace(
      /^(tolong|coba|please|hey|hai|halo)?\s*(buat|buatkan|bikin|bikinkan|render|generate|ciptakan|bikinin|kasih|kirim)\s+(saya|aku|kami)?\s*/i,
      ''
    )
    .replace(/\b(jangan\s+kirim\s+html|tanpa\s+html)\b/gi, '')
    .trim();
  if (!cleaned) return fallback;
  const titled = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return titled.length > 42 ? `${titled.slice(0, 39)}…` : titled;
}
