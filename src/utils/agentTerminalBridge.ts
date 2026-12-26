import { COBY_ALIAS_MAP, CobySkillId } from '../data/cobySkills.ts';
import { TabId, ThemeAccent } from '../types.ts';

export const TERMINAL_TAB_MAP: Record<string, TabId> = {
  tentang: 'about',
  about: 'about',
  agen: 'agent',
  agent: 'agent',
  portofolio: 'portfolio',
  portfolio: 'portfolio',
  blog: 'blog',
  studio: 'studio',
  game: 'studio',
  '3d': 'studio',
  berkas: 'files',
  files: 'files',
  upload: 'files',
  gmail: 'gmail',
  email: 'gmail',
  kontak: 'contact',
  contact: 'contact',
  video: 'arievideo',
  anime: 'arievideo',
  arievideo: 'arievideo',
  popgame: 'popgame',
  pop: 'popgame',
  releases: 'releases',
  release: 'releases',
  rilis: 'releases',
  plugins: 'plugins',
  plugin: 'plugins',
  github: 'plugins',
};

export const VALID_SITE_THEMES: ThemeAccent[] = ['cobalt', 'emerald', 'amber', 'rose'];

// Explicit unambiguous aliases that work without a leading slash when followed by arguments
const UNSLASHED_SHORTCUT_ALIASES = new Set<string>([
  'py',
  'python',
  'sf',
  'stokfris',
  'stockfish',
  'stokfish',
  'heck',
  'secdef',
  'hecking',
  'pentest',
  'owasp',
  'ctf',
  'java',
  'js',
  'ts',
  'javascript',
  'typescript',
  'sql',
  'go',
  'golang',
  'php',
  'laravel',
  'cpp',
  'c++',
  'kt',
  'kotlin',
  'swift',
  'swiftui',
  'gamedev',
  'debug',
  'review',
  'gta',
  'gtasa',
  'kimi',
  'copilot',
  'ghauto',
  'freetime',
  'arie',
  'arieagen',
  'coby',
]);

export type ParsedAgentCommand =
  | { kind: 'local'; cmd: string; argText: string; args: string[] }
  | { kind: 'skill-ask'; skill: CobySkillId; prompt: string; explicitSlash: boolean }
  | { kind: 'freeze' }
  | { kind: 'none' };

const LOCAL_STANDALONE_CMDS = new Set([
  'help',
  'skills',
  'snippets',
  'status',
  'ls',
  'files',
  'profile',
  'projects',
  'blogs',
  'messages',
  'export',
  'whoami',
  'date',
  'clear',
  'logout',
]);

const LOCAL_WITH_ARG_CMDS = new Set(['skill', 'cat', 'ask', 'open', 'theme']);

export function parseAgentCommand(raw: string): ParsedAgentCommand {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: 'none' };

  if (/^\/?(beku|freeze|bekukan)$/i.test(trimmed)) {
    return { kind: 'freeze' };
  }

  const hasSlash = trimmed.startsWith('/');
  const body = hasSlash ? trimmed.slice(1).trim() : trimmed;
  if (!body) return { kind: 'none' };

  const parts = body.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1);
  const argText = args.join(' ').trim();

  if (LOCAL_STANDALONE_CMDS.has(cmd) && (hasSlash || args.length === 0)) {
    return { kind: 'local', cmd, argText, args };
  }

  if (LOCAL_WITH_ARG_CMDS.has(cmd) && (hasSlash || args.length > 0)) {
    return { kind: 'local', cmd, argText, args };
  }

  // Skill shortcuts: "/py buat csv", "py buat csv", "sf bot catur", etc.
  const mappedSkill = COBY_ALIAS_MAP[cmd];
  if (mappedSkill && argText) {
    if (hasSlash || UNSLASHED_SHORTCUT_ALIASES.has(cmd)) {
      return {
        kind: 'skill-ask',
        skill: mappedSkill,
        prompt: argText,
        explicitSlash: hasSlash,
      };
    }
  }

  // "/skill" or "/py" without arguments switches skill directly
  if (hasSlash && mappedSkill && !argText) {
    return { kind: 'local', cmd: 'skill', argText: cmd, args: [cmd] };
  }

  return { kind: 'none' };
}

export function extractPureCodeFromText(text: string): string {
  const matches = text.match(/```[\w+-]*\n([\s\S]*?)```/g);
  if (matches && matches.length > 0) {
    return matches
      .map((m) => m.replace(/^```[\w+-]*\n/, '').replace(/```$/, '').trim())
      .join('\n\n');
  }
  return text.trim();
}

export function hasFencedCodeBlock(text: string): boolean {
  return /```[\w+-]*\n[\s\S]+?```/.test(text);
}

export function guessCodeExtension(text: string, skill: CobySkillId): string {
  const langMatch = text.match(/```([\w+-]+)\n/);
  const fencedLang = langMatch?.[1]?.toLowerCase() ?? '';
  const langExtMap: Record<string, string> = {
    py: 'py',
    python: 'py',
    ts: 'ts',
    typescript: 'ts',
    tsx: 'tsx',
    js: 'js',
    jsx: 'jsx',
    javascript: 'js',
    cpp: 'cpp',
    'c++': 'cpp',
    c: 'c',
    cs: 'cs',
    csharp: 'cs',
    gd: 'gd',
    gdscript: 'gd',
    java: 'java',
    go: 'go',
    php: 'php',
    sql: 'sql',
    html: 'html',
    css: 'css',
    kt: 'kt',
    kotlin: 'kt',
    swift: 'swift',
    json: 'json',
    yaml: 'yml',
    yml: 'yml',
  };
  if (langExtMap[fencedLang]) return langExtMap[fencedLang];
  if (skill === 'python' || skill === 'kimi' || skill === 'stokfris') return 'py';
  if (skill === 'java') return 'java';
  if (skill === 'cpp') return 'cpp';
  if (skill === 'javascript') return 'js';
  if (skill === 'go') return 'go';
  if (skill === 'php') return 'php';
  if (skill === 'sql') return 'sql';
  if (skill === 'web') return 'html';
  if (skill === 'kotlin' || skill === 'android') return 'kt';
  if (skill === 'ios') return 'swift';
  return 'txt';
}
