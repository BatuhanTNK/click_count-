import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  withDelay,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const COLORS = [
  '#FFC107', // Sarı
  '#FF5722', // Turuncu
  '#E91E63', // Pembe
  '#9C27B0', // Mor
  '#3F51B5', // İndigo
  '#00BCD4', // Açık Mavi
  '#4CAF50', // Yeşil
  '#2ECC71', // Zümrüt
];

interface ParticleProps {
  index: number;
}

function ConfettiParticle({ index }: ParticleProps) {
  const startX = Math.random() * SCREEN_WIDTH;
  const size = Math.random() * 8 + 6;
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const rotateStart = Math.random() * 360;
  const rotateEnd = rotateStart + Math.random() * 720 - 360;

  const translateY = useSharedValue(-50);
  const translateX = useSharedValue(startX);
  const rotate = useSharedValue(rotateStart);
  const opacity = useSharedValue(1);

  useEffect(() => {
    const duration = Math.random() * 2000 + 2000; // 2 ila 4 saniye
    const delay = Math.random() * 800; // kademeli düşüş gecikmesi

    translateY.value = withDelay(
      delay,
      withTiming(SCREEN_HEIGHT + 50, {
        duration,
        easing: Easing.linear,
      })
    );

    translateX.value = withDelay(
      delay,
      withTiming(startX + (Math.random() * 100 - 50), {
        duration,
        easing: Easing.out(Easing.ease),
      })
    );

    rotate.value = withDelay(
      delay,
      withTiming(rotateEnd, {
        duration,
        easing: Easing.linear,
      })
    );

    opacity.value = withDelay(
      delay + duration - 800,
      withTiming(0, { duration: 800 })
    );
  }, [translateY, translateX, rotate, opacity, startX, rotateEnd]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  const isCircle = index % 2 === 0;

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          width: size,
          height: size,
          backgroundColor: color,
          borderRadius: isCircle ? size / 2 : 2,
        },
        animatedStyle,
      ]}
    />
  );
}

export default function Confetti() {
  const particles = Array.from({ length: 60 });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {particles.map((_, i) => (
        <ConfettiParticle key={i} index={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  particle: {
    position: 'absolute',
    top: 0,
    zIndex: 999,
  },
});
