import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  FadeInDown,
} from 'react-native-reanimated';
import { Counter } from '../types';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useHaptics } from '../hooks/useHaptics';
import { useTranslation } from '../hooks/useTranslation';
import { playClickSound } from '../utils/soundManager';
import { LinearGradient } from 'expo-linear-gradient';
import { goalProgressPercent, hasValidGoal } from '../utils/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_GAP = 12;
const CARD_PADDING = 16;
const CARD_WIDTH = (SCREEN_WIDTH - CARD_PADDING * 2 - CARD_GAP) / 2;

interface CounterCardProps {
  counter: Counter;
  index: number;
}

export default function CounterCard({ counter, index }: CounterCardProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const { triggerHaptic } = useHaptics();
  const { t } = useTranslation();
  const incrementCounter = useCounterStore((s) => s.incrementCounter);
  const decrementCounter = useCounterStore((s) => s.decrementCounter);
  const removeCounter = useCounterStore((s) => s.removeCounter);
  const soundEnabled = useCounterStore((s) => s.soundEnabled);
  const selectedSound = useCounterStore((s) => s.selectedSound);

  const cardScale = useSharedValue(1);
  const valueScale = useSharedValue(1);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const valueAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: valueScale.value }],
  }));

  const handleIncrement = useCallback(() => {
    incrementCounter(counter.id);
    triggerHaptic();
    if (soundEnabled) {
      playClickSound(selectedSound);
    }
    valueScale.value = withSequence(
      withSpring(1.15, { damping: 6, stiffness: 300 }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
  }, [counter.id, incrementCounter, triggerHaptic, valueScale, soundEnabled, selectedSound]);

  const handleDecrement = useCallback(() => {
    decrementCounter(counter.id);
    triggerHaptic();
    if (soundEnabled) {
      playClickSound(selectedSound);
    }
    valueScale.value = withSequence(
      withSpring(0.85, { damping: 6, stiffness: 300 }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
  }, [counter.id, decrementCounter, triggerHaptic, valueScale, soundEnabled, selectedSound]);

  const handlePress = useCallback(() => {
    router.push(`/counter/${counter.id}`);
  }, [counter.id, router]);

  const handleLongPress = useCallback(() => {
    Alert.alert(counter.name, t('whatToDo'), [
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            t('deleteCounterTitle'),
            t('deleteCounterConfirm', { name: counter.name }),
            [
              { text: t('cancel'), style: 'cancel' },
              {
                text: t('delete'),
                style: 'destructive',
                onPress: () => removeCounter(counter.id),
              },
            ]
          );
        },
      },
      { text: t('cancel'), style: 'cancel' },
    ]);
  }, [counter.id, counter.name, removeCounter, t]);

  const handlePressIn = useCallback(() => {
    cardScale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  }, [cardScale]);

  const handlePressOut = useCallback(() => {
    cardScale.value = withSpring(1, { damping: 15, stiffness: 300 });
  }, [cardScale]);

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 60).duration(400).springify()}
      style={[cardAnimatedStyle, { width: CARD_WIDTH }]}
    >
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card }]}
        onPress={handlePress}
        onLongPress={handleLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        delayLongPress={500}
      >
        {/* Üst kısım: renkli arka plan */}
        {counter.backgroundType === 'gradient' && counter.gradientColors ? (
          <LinearGradient
            colors={counter.gradientColors.map((c) => c + '30') as [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <MaterialCommunityIcons
              name={counter.icon as keyof typeof MaterialCommunityIcons.glyphMap}
              size={28}
              color={counter.color}
            />
            {counter.streak > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakText}>🔥 {counter.streak}</Text>
              </View>
            )}
            {hasValidGoal(counter.targetGoal) && (
              <View style={[styles.progressBarBackground, { backgroundColor: 'rgba(0,0,0,0.06)' }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      backgroundColor: counter.color,
                      width: `${goalProgressPercent(counter.value, counter.targetGoal)}%`,
                    },
                  ]}
                />
              </View>
            )}
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.header,
              { backgroundColor: counter.color + '30' },
            ]}
          >
            <MaterialCommunityIcons
              name={counter.icon as keyof typeof MaterialCommunityIcons.glyphMap}
              size={28}
              color={counter.color}
            />
            {counter.streak > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakText}>🔥 {counter.streak}</Text>
              </View>
            )}
            {hasValidGoal(counter.targetGoal) && (
              <View style={[styles.progressBarBackground, { backgroundColor: 'rgba(0,0,0,0.06)' }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      backgroundColor: counter.color,
                      width: `${goalProgressPercent(counter.value, counter.targetGoal)}%`,
                    },
                  ]}
                />
              </View>
            )}
          </View>
        )}

        {/* İçerik */}
        <View style={styles.content}>
          <Text
            style={[styles.name, { color: colors.text }]}
            numberOfLines={2}
          >
            {counter.name}
          </Text>

          <Animated.Text
            style={[
              styles.value,
              { color: counter.color },
              valueAnimatedStyle,
            ]}
          >
            {counter.value}
          </Animated.Text>
        </View>

        {/* Alt butonlar */}
        <View style={[styles.actions, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleDecrement}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialCommunityIcons
              name="minus"
              size={22}
              color={colors.subtext}
            />
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleIncrement}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialCommunityIcons
              name="plus"
              size={22}
              color={counter.color}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  streakBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  streakText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FF5722',
  },
  progressBarBackground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  content: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  name: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
    lineHeight: 18,
  },
  value: {
    fontSize: 36,
    fontWeight: '800',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  actionButton: {
    flex: 1,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: '100%',
  },
});
