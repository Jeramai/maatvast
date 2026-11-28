export const color = {
  bg: '#0D0D0F',
  panel: '#141417',
  card: '#17171B',
  cardMuted: '#131316',
  raised: '#26262C',
  sunk: '#1D1D22',
  border: '#222228',
  outline: '#3A3A42',
  text: '#F4F4F5',
  muted: '#A1A1AA',
  faint: '#8A8A93',
  lime: '#D4FF3F',
  limeDim: '#5E7318',
  limeBg: '#1F2A0A',
  early: '#4C8DFF',
  earlyBg: '#0E1A30',
  earlyText: '#BFD6FF',
  late: '#FFA54A',
  lateBg: '#2A1C0E',
  lateText: '#FFD2A3',
  off: '#FF5A5A',
  rec: '#FF5A5A',
  recRing: '#3A1515',
  empty: '#26262C',
  played: '#4A4A55',
};

export const font = {
  display: 'ArchivoBlack_400Regular',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const rhymeColors = ['#D4FF3F', '#FF5C8A', '#FFD84A', '#4CC9FF', '#FFA54A', '#B18CFF', '#4CE0B3', '#FF7A5C'];

export const markColor = { hit: color.lime, early: color.early, late: color.late, off: color.off, miss: color.empty } as const;

export const charColor: Record<string, string> = {
  h: color.lime,
  e: color.early,
  l: color.late,
  o: color.off,
  m: color.outline,
  '-': color.empty,
};
