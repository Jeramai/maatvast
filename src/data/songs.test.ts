import { describe, expect, test } from 'bun:test';

import { byAlbum, latestSong, newSong, practiceSong, type Song, starterSong, toggleWord } from './songs';

const song = (title: string, album: string, updated: string): Song => ({ id: title, title, album, lines: [], bank: [], updated });

describe('byAlbum', () => {
  test('puts the album edited last first and loose songs at the end', () => {
    const groups = byAlbum([song('a', '', '3'), song('b', 'Eerste', '1'), song('c', 'Tweede', '2'), song('d', 'Eerste', '0')]);
    expect(groups.map((g) => g.album)).toEqual(['Tweede', 'Eerste', '']);
    expect(groups[1].songs.map((s) => s.title)).toEqual(['b', 'd']);
  });

  test('treats an album name with spaces as the same album', () => {
    expect(byAlbum([song('a', 'Eerste ', '1'), song('b', 'Eerste', '2')])).toHaveLength(1);
  });
});

describe('latestSong', () => {
  test('finds the song edited last', () => {
    expect(latestSong([song('a', '', '1'), song('b', '', '2')])?.title).toBe('b');
    expect(latestSong([])).toBeUndefined();
  });
});

describe('practiceSong', () => {
  const empty = song('leeg', '', '9');
  const full = { ...song('vol', '', '1'), lines: ['ik zie de nacht'] };

  test('takes the asked song', () => {
    expect(practiceSong([empty, full], 'leeg')?.title).toBe('leeg');
  });

  test('skips songs without text when no song is asked', () => {
    expect(practiceSong([empty, full])?.title).toBe('vol');
    expect(practiceSong([empty])?.title).toBe('leeg');
    expect(practiceSong([])).toBeUndefined();
  });
});

describe('starterSong', () => {
  test('keeps the old verse id so old takes still find it', () => {
    expect(starterSong(['a']).id).toBe('verse');
    expect(starterSong().lines).toHaveLength(8);
  });
});

describe('newSong', () => {
  test('starts with one empty line in the given album', () => {
    const s = newSong('Eerste');
    expect(s.lines).toEqual(['']);
    expect(s.album).toBe('Eerste');
  });
});

describe('toggleWord', () => {
  test('saves a word once and removes it on the second toggle', () => {
    expect(toggleWord(['geld'], 'held')).toEqual(['geld', 'held']);
    expect(toggleWord(['geld', 'held'], 'held')).toEqual(['geld']);
  });
});
