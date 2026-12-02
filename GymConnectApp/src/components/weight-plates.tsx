import Svg, { Circle, Defs, G, Line, LinearGradient, RadialGradient, Rect, Stop, Text } from 'react-native-svg';

import { SportFonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Two stacked 20 kg plates for the dashboard header, drawn in SVG so they follow light/dark mode.
// The left and bottom edges fade into the page so the greeting text stays readable on top.
export function WeightPlates({ size }: { size: number }) {
  const theme = useTheme();
  const metal = theme.sportPlate;
  const shade = theme.sportPlateShade;

  return (
    <Svg width={size} height={size} viewBox="0 0 240 240">
      <Defs>
        <RadialGradient id="face" cx="40%" cy="35%" r="75%">
          <Stop offset="0" stopColor={metal} stopOpacity={0.95} />
          <Stop offset="1" stopColor={shade} stopOpacity={1} />
        </RadialGradient>
        <LinearGradient id="fadeLeft" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={theme.sportBackground} stopOpacity={1} />
          <Stop offset="0.45" stopColor={theme.sportBackground} stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="fadeBottom" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.6" stopColor={theme.sportBackground} stopOpacity={0} />
          <Stop offset="1" stopColor={theme.sportBackground} stopOpacity={1} />
        </LinearGradient>
      </Defs>

      {/* Diagonal court lines behind the plates. */}
      <G opacity={0.6}>
        {[0, 14, 28, 42, 56].map((x) => (
          <Line key={x} x1={40 + x} y1={0} x2={140 + x} y2={-100} stroke={theme.sportStripe} strokeWidth={3} transform="translate(0 110)" />
        ))}
      </G>

      {/* Back plate, then the front plate tilted towards the viewer. */}
      <G transform="rotate(-28 150 150)">
        <Circle cx={168} cy={168} r={92} fill={shade} />
        <Circle cx={168} cy={168} r={92} fill="url(#face)" opacity={0.6} />
        <Circle cx={150} cy={140} r={96} fill="url(#face)" />
        <Circle cx={150} cy={140} r={88} fill="none" stroke={shade} strokeWidth={4} />
        <Circle cx={150} cy={140} r={58} fill="none" stroke={metal} strokeWidth={6} opacity={0.7} />
        <Circle cx={150} cy={140} r={30} fill={shade} />
        <Circle cx={150} cy={140} r={15} fill={theme.sportBackground} />
        <Text
          x={150}
          y={98}
          fill={shade}
          fontSize={22}
          fontFamily={SportFonts.headingBold}
          fontWeight="700"
          textAnchor="middle">
          20 KG
        </Text>
      </G>

      <Rect x={0} y={0} width={240} height={240} fill="url(#fadeLeft)" />
      <Rect x={0} y={0} width={240} height={240} fill="url(#fadeBottom)" />
    </Svg>
  );
}
