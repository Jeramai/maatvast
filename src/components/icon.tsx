import Svg, { Circle, Path, Rect } from 'react-native-svg';

const paths = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  check: 'M5 12l5 5 9-10',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  levels: 'M5 20v-5M12 20V10M19 20V4',
  headphones: 'M3 18v-6a9 9 0 0 1 18 0v6',
  wind: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7',
  lock: 'M8 11V7a4 4 0 0 1 8 0v4',
  flame: 'M12 2c.5 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5.5.3 1.6 1 2.6 2.2 3.2C11 7.5 11.5 4.5 12 2z',
  sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8',
} as const;

export type IconName = keyof typeof paths | 'play' | 'stop' | 'calendar' | 'mic' | 'trash' | 'note' | 'search';

type Props = { name: IconName; size?: number; color: string; strokeWidth?: number };

export function Icon({ name, size = 24, color, strokeWidth = 2 }: Props) {
  const stroke = { stroke: color, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'play' && <Path d="M7 4.5v15l12.5-7.5z" fill={color} />}
      {name === 'stop' && <Rect x="6" y="6" width="12" height="12" rx="2" fill={color} />}
      {name === 'calendar' && (
        <>
          <Rect x="3" y="4" width="18" height="17" rx="3" {...stroke} />
          <Path d="M16 2v4M8 2v4M3 10h18" {...stroke} />
        </>
      )}
      {name === 'mic' && (
        <>
          <Rect x="9" y="2" width="6" height="12" rx="3" {...stroke} />
          <Path d="M5 10a7 7 0 0 0 14 0M12 17v5" {...stroke} />
        </>
      )}
      {name === 'note' && (
        <>
          <Path d="M9 18V5l11-2v13" {...stroke} />
          <Circle cx="6" cy="18" r="3" {...stroke} />
          <Circle cx="17" cy="16" r="3" {...stroke} />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle cx="11" cy="11" r="7" {...stroke} />
          <Path d="M20 20l-4-4" {...stroke} />
        </>
      )}
      {name === 'trash' && <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" {...stroke} />}
      {name === 'lock' && <Rect x="5" y="11" width="14" height="10" rx="2" {...stroke} />}
      {name === 'sliders' && (
        <>
          <Circle cx="16" cy="7" r="2" {...stroke} />
          <Circle cx="10" cy="17" r="2" {...stroke} />
        </>
      )}
      {name in paths && <Path d={paths[name as keyof typeof paths]} {...stroke} />}
    </Svg>
  );
}
