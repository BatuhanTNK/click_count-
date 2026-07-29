import React, { useCallback, useState } from 'react';
import { View, StyleSheet, Dimensions, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CLICK_AREA_HEIGHT = SCREEN_HEIGHT * 0.65;

interface RippleData {
  id: number;
  x: number;
  y: number;
}

interface BigClickAreaProps {
  color: string;
  onPress: () => void;
  onLongPress?: () => void;
  isRunning?: boolean;
  mode?: 'manual' | 'timer' | 'stopwatch';
}

// ─── Ripple Component ───────────────────────────────
function Ripple({ x, y, color, onDone }: {
  x: number;
  y: number;
  color: string;
  onDone: () => void;
}) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0.35);

  React.useEffect(() => {
    scale.value = withTiming(2.5, { duration: 500, easing: Easing.out(Easing.ease) });
    opacity.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.ease) }, () => {
      runOnJS(onDone)();
    });
  }, [scale, opacity, onDone]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.ripple,
        {
          left: x - 40,
          top: y - 40,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
}

// ─── BigClickArea Component ─────────────────────────
export default function BigClickArea({ color, onPress, onLongPress, isRunning, mode }: BigClickAreaProps) {
  const [ripples, setRipples] = useState<RippleData[]>([]);
  const rippleId = React.useRef(0);

  // Pulsating idle animasyonu
  const pulseScale = useSharedValue(1);

  React.useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.98, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [pulseScale]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const handlePress = useCallback(
    (event: { nativeEvent: { locationX: number; locationY: number } }) => {
      const { locationX, locationY } = event.nativeEvent;

      // Ripple ekle
      const id = ++rippleId.current;
      setRipples((prev) => [...prev, { id, x: locationX, y: locationY }]);

      // Parent callback
      onPress();
    },
    [onPress]
  );

  const removeRipple = useCallback((id: number) => {
    setRipples((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return (
    <Animated.View style={[styles.container, pulseStyle]}>
      <Pressable
        style={styles.pressable}
        onPress={handlePress}
        onLongPress={onLongPress}
      >
        <View style={styles.rippleContainer}>
          {ripples.map((ripple) => (
            <Ripple
              key={ripple.id}
              x={ripple.x}
              y={ripple.y}
              color={color + '40'}
              onDone={() => removeRipple(ripple.id)}
            />
          ))}
        </View>
        {(mode === 'timer' || mode === 'stopwatch') && (
          <View style={styles.iconOverlay}>
            <MaterialCommunityIcons
              name={isRunning ? 'pause' : 'play'}
              size={48}
              color={color}
            />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    height: CLICK_AREA_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressable: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rippleContainer: {
    ...StyleSheet.absoluteFill as object,
    overflow: 'hidden',
  },
  ripple: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  iconOverlay: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
});
