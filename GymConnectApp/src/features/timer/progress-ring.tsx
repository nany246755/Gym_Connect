import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

type ProgressRingProps = {
  size: number;
  strokeWidth: number;
  progress: number; // 0..1, the part of the ring still filled
  color: string;
  trackColor: string;
  tickColor?: string; // draws 60 stopwatch ticks inside the ring, every 5th one longer
  children?: ReactNode;
};

export function ProgressRing({ size, strokeWidth, progress, color, trackColor, tickColor, children }: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const tickOuter = radius - strokeWidth / 2 - 8;

  return (
    <View style={{
      width: size,
      height: size
    }}>
      {/* Rotated so the ring empties clockwise from 12 o'clock. */}
      <Svg width={size} height={size} style={{
        transform: [{
          rotate: '-90deg'
        }]
      }}>
        {tickColor &&
          Array.from({ length: 60 }, (_, i) => {
            const angle = (i / 60) * 2 * Math.PI;
            const long = i % 5 === 0;
            const inner = tickOuter - (long ? 12 : 6);
            return (
              <Line
                key={i}
                x1={center + Math.cos(angle) * inner}
                y1={center + Math.sin(angle) * inner}
                x2={center + Math.cos(angle) * tickOuter}
                y2={center + Math.sin(angle) * tickOuter}
                stroke={tickColor}
                strokeWidth={long ? 2.5 : 1.5}
                strokeLinecap="round"
                opacity={long ? 1 : 0.6}
              />
            );
          })}
        <Circle cx={center} cy={center} r={radius} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          fill="none"
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center'
  },
});
