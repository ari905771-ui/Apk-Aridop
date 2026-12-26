import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectAspectRatio,
  detectMediaIntent,
  detectMusicBpm,
  detectMusicDurationSec,
  detectMusicMood,
  detectVisualScene,
  extractShortTitle,
  promptWantsLyrics,
} from './mediaIntent.ts';

test('detectMediaIntent routes music, video, image, freeze, and explicit HTML accurately', () => {
  assert.equal(detectMediaIntent('Buatkan musik nuansa dingin es glacial synth pad'), 'music');
  assert.equal(detectMediaIntent('bikin lagu lo-fi santai malam'), 'music');
  assert.equal(detectMediaIntent('render audio ambient'), 'music');
  assert.equal(detectMediaIntent('lagu dangdut koplo goyang malam 130 bpm'), 'music');
  assert.equal(detectMediaIntent('dj jedag jedug bass kencang'), 'music');
  assert.equal(detectMediaIntent('soundtrack rock gitar listrik'), 'music');

  assert.equal(detectMediaIntent('Buatkan video vertikal 9:16 nuansa senja'), 'video');
  assert.equal(detectMediaIntent('bikin animasi iklan tiktok'), 'video');
  assert.equal(detectMediaIntent('video kucing lucu'), 'video');

  assert.equal(detectMediaIntent('Buatkan foto pemandangan galaksi nebula 16:9'), 'image');
  assert.equal(detectMediaIntent('bikin gambar kota malam neon'), 'image');
  assert.equal(detectMediaIntent('buat poster gunung es'), 'image');

  assert.equal(detectMediaIntent('/beku'), 'freeze');
  assert.equal(detectMediaIntent('bekukan keyboard'), 'freeze');

  assert.equal(detectMediaIntent('Buatkan kode HTML kalkulator web'), 'chat');
  assert.equal(detectMediaIntent('bikin web app React'), 'chat');
  assert.equal(detectMediaIntent('apa perbedaan TCP dan UDP?'), 'chat');
  assert.equal(detectMediaIntent('apa itu lagu dangdut?'), 'chat');
});

test('detectMusicMood recognizes all 11 genres and picks deterministic fallback moods', () => {
  assert.equal(detectMusicMood('musik nuansa dingin es glacial'), 'glacial');
  assert.equal(detectMusicMood('lagu lo-fi santai hujan malam'), 'lofi');
  assert.equal(detectMusicMood('lagu sedih galau patah hati piano'), 'sad');
  assert.equal(detectMusicMood('soundtrack epic anime action'), 'epic');
  assert.equal(detectMusicMood('beat cyber bass trap'), 'cyber');
  assert.equal(detectMusicMood('musik dj jedag jedug edm pesta'), 'dj');
  assert.equal(detectMusicMood('lagu rock metal gitar listrik'), 'rock');
  assert.equal(detectMusicMood('lagu dangdut koplo kendang ambyar'), 'dangdut');
  assert.equal(detectMusicMood('musik jazz bossa santai kafe'), 'jazz');
  assert.equal(detectMusicMood('musik pop ceria pagi'), 'happy');
  assert.equal(detectMusicMood('lagu retro 8-bit chiptune arcade'), 'retro');
});

test('detectMusicBpm, detectMusicDurationSec, and promptWantsLyrics parse song parameters', () => {
  assert.equal(detectMusicBpm('lagu dj 140 bpm', 132), 140);
  assert.equal(detectMusicBpm('lagu sangat lambat santai', 100), 76);
  assert.equal(detectMusicBpm('lagu cepat enerjik', 100), 114);
  assert.equal(detectMusicBpm('musik biasa', 96), 96);

  assert.equal(detectMusicDurationSec('lagu durasi 30 detik', 18), 30);
  assert.equal(detectMusicDurationSec('lagu 1 menit', 18), 30);
  assert.equal(detectMusicDurationSec('lagu 90 detik', 18), 45);
  assert.equal(detectMusicDurationSec('lagu pendek 3 detik', 18), 18);
  assert.equal(detectMusicDurationSec('lagu tanpa durasi', 18), 18);

  assert.equal(promptWantsLyrics('buatkan lagu sedih dengan lirik'), true);
  assert.equal(promptWantsLyrics('bikin lagu tentang hujan di kota'), true);
  assert.equal(promptWantsLyrics('buatkan beat instrumental lo-fi'), false);
});

test('detectVisualScene, detectAspectRatio, and extractShortTitle parse prompts accurately', () => {
  assert.equal(detectVisualScene('pemandangan salju aurora kutub'), 'glacial');
  assert.equal(detectVisualScene('senja matahari terbenam'), 'sunset');
  assert.equal(detectVisualScene('kota malam lampu'), 'city');
  assert.equal(detectVisualScene('galaksi planet bintang'), 'space');

  assert.equal(detectAspectRatio('video vertikal 9:16 reels'), '9:16');
  assert.equal(detectAspectRatio('poster kotak 1:1'), '1:1');
  assert.equal(detectAspectRatio('foto pemandangan 16:9'), '16:9');

  assert.equal(
    extractShortTitle('Buatkan musik nuansa dingin es', 'Musik'),
    'Musik nuansa dingin es'
  );
});
