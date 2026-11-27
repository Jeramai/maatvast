export type Song = { id: string; title: string; album: string; lines: string[]; bank: string[]; updated: string };

export type AlbumGroup = { album: string; songs: Song[] };

/** Albums by last edit, songs in the order they were made, loose songs last. */
export function byAlbum(songs: Song[]): AlbumGroup[] {
  const groups = new Map<string, Song[]>();
  songs.forEach((s) => {
    const album = s.album.trim();
    groups.set(album, [...(groups.get(album) ?? []), s]);
  });
  const latest = (list: Song[]) => list.reduce((max, s) => (s.updated > max ? s.updated : max), '');
  return [...groups.entries()]
    .map(([album, list]) => ({ album, songs: list }))
    .sort((a, b) => {
      if (!a.album !== !b.album) return a.album ? -1 : 1;
      return latest(b.songs).localeCompare(latest(a.songs));
    });
}

export function newSong(album = '', now = new Date()): Song {
  return { id: `${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: 'Nieuw nummer', album, lines: [''], bank: [], updated: now.toISOString() };
}

export function latestSong(songs: Song[]): Song | undefined {
  return songs.reduce<Song | undefined>((best, s) => (!best || s.updated > best.updated ? s : best), undefined);
}

export function toggleWord(bank: string[], word: string): string[] {
  return bank.includes(word) ? bank.filter((w) => w !== word) : [...bank, word];
}

export function albumNames(songs: Song[]): string[] {
  return [...new Set(songs.map((s) => s.album.trim()).filter(Boolean))];
}
