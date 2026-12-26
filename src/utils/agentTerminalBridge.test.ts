import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractPureCodeFromText,
  guessCodeExtension,
  hasFencedCodeBlock,
  parseAgentCommand,
} from './agentTerminalBridge.ts';

test('parseAgentCommand handles local Terminal commands, slash commands, freeze, and skill shortcuts', () => {
  assert.deepEqual(parseAgentCommand('help'), { kind: 'local', cmd: 'help', argText: '', args: [] });
  assert.deepEqual(parseAgentCommand('/skills'), { kind: 'local', cmd: 'skills', argText: '', args: [] });
  assert.deepEqual(parseAgentCommand('skill sf'), { kind: 'local', cmd: 'skill', argText: 'sf', args: ['sf'] });
  assert.deepEqual(parseAgentCommand('/status'), { kind: 'local', cmd: 'status', argText: '', args: [] });
  assert.deepEqual(parseAgentCommand('open studio'), { kind: 'local', cmd: 'open', argText: 'studio', args: ['studio'] });
  assert.deepEqual(parseAgentCommand('theme emerald'), { kind: 'local', cmd: 'theme', argText: 'emerald', args: ['emerald'] });
  assert.deepEqual(parseAgentCommand('/beku'), { kind: 'freeze' });
  assert.deepEqual(parseAgentCommand('freeze'), { kind: 'freeze' });

  assert.deepEqual(parseAgentCommand('py buat parser csv'), {
    kind: 'skill-ask',
    skill: 'python',
    prompt: 'buat parser csv',
    explicitSlash: false,
  });
  assert.deepEqual(parseAgentCommand('/sf rancang bot catur'), {
    kind: 'skill-ask',
    skill: 'stokfris',
    prompt: 'rancang bot catur',
    explicitSlash: true,
  });
  assert.deepEqual(parseAgentCommand('/heck'), {
    kind: 'local',
    cmd: 'skill',
    argText: 'heck',
    args: ['heck'],
  });

  // Natural Indonesian chat should not falsely trigger skill shortcuts
  assert.deepEqual(parseAgentCommand('game kucing lucu'), { kind: 'none' });
  assert.deepEqual(parseAgentCommand('buatkan lagu dangdut koplo'), { kind: 'none' });
  assert.deepEqual(parseAgentCommand('apa kabar hari ini?'), { kind: 'none' });
});

test('extractPureCodeFromText, hasFencedCodeBlock, and guessCodeExtension work cleanly', () => {
  const sample = 'Penjelasan singkat:\n```python\nprint("halo")\n```\nSelesai.';
  assert.equal(hasFencedCodeBlock(sample), true);
  assert.equal(hasFencedCodeBlock('Teks biasa tanpa blok kode'), false);
  assert.equal(extractPureCodeFromText(sample), 'print("halo")');
  assert.equal(guessCodeExtension(sample, 'general'), 'py');
  assert.equal(guessCodeExtension('tanpa tag kode', 'kotlin'), 'kt');
  assert.equal(guessCodeExtension('tanpa tag kode', 'stokfris'), 'py');
});
