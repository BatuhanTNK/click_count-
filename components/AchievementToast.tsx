import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAchievementStore } from '../store/achievementStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import { useHaptics } from '../hooks/useHaptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function AchievementToast() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { triggerHaptic } = useHaptics();

  const newlyUnlocked = useAchievementStore((s) => s.newlyUnlocked);
  const clearNewlyUnlocked = useAchievementStore((s) => s.clearNewlyUnlocked);

  const translateY = useSharedValue(-150);

  useEffect(() => {
    if (newlyUnlocked) {
      // Trigger satisfying notification haptic
      triggerHaptic();

      // Animate: Slide down, stay, slide up, then clear
      translateY.value = withSequence(
        withSpring(insets.top + 10, { damping: 12, stiffness: 120 }),
        withDelay(
          3500,
          withSpring(-150, { damping: 12, stiffness: 120 }, (finished) => {
            if (finished) {
              runOnJS(clearNewlyUnlocked)();
            }
          })
        )
      );
    }
  }, [newlyUnlocked, insets.top, translateY, clearNewlyUnlocked, triggerHaptic]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!newlyUnlocked) return null;

  return (
    <Animated.View
      style={[
        styles.toastContainer,
        animatedStyle,
        {
          backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
          borderColor: isDark ? '#333333' : '#E0E0E0',
          shadowColor: '#000',
        },
      ]}
    >
      <View style={[styles.badge, { backgroundColor: '#F39C12' }]}>
        <MaterialCommunityIcons name={newlyUnlocked.icon as any} size={28} color="#FFFFFF" />
      </View>
      <View style={styles.content}>
        <Text style={[styles.alertTitle, { color: '#F39C12' }]}>
          {t('achievementUnlocked')}
        </Text>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {t(newlyUnlocked.titleKey as any)}
        </Text>
        <Text style={[styles.description, { color: colors.subtext }]} numberOfLines={1}>
          {t(newlyUnlocked.descKey as any)}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  content: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  description: {
    fontSize: 13,
    fontWeight: '500',
  },
});
