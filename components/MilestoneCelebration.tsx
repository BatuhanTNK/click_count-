import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Modal, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Confetti from './Confetti';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

export default function MilestoneCelebration() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const celebration = useCounterStore((s) => s.milestoneCelebration);
  const setCelebration = useCounterStore((s) => s.setMilestoneCelebration);
  const counters = useCounterStore((s) => s.counters);

  const scaleValue = React.useRef(new Animated.Value(0)).current;
  const opacityValue = React.useRef(new Animated.Value(0)).current;

  const activeCounter = celebration
    ? counters.find((c) => c.id === celebration.counterId)
    : null;

  useEffect(() => {
    if (celebration) {
      // Animate in
      Animated.parallel([
        Animated.spring(scaleValue, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: true,
        }),
        Animated.timing(opacityValue, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto close after 3.5 seconds
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(scaleValue, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.timing(opacityValue, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setCelebration(null);
        });
      }, 3500);

      return () => clearTimeout(timer);
    }
  }, [celebration, scaleValue, opacityValue, setCelebration]);

  if (!celebration || !activeCounter) return null;

  const targetGoal = activeCounter.targetGoal || 100;
  const text = t('milestoneCelebrationText', {
    current: String(celebration.milestone),
    target: String(targetGoal),
    percentage: String(celebration.percentage),
  });

  return (
    <Modal visible={true} transparent animationType="none">
      <View style={styles.overlay}>
        <Confetti />
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: activeCounter.color,
              opacity: opacityValue,
              transform: [{ scale: scaleValue }],
            },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: activeCounter.color + '20' }]}>
            <MaterialCommunityIcons name="trophy" size={48} color={activeCounter.color} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('milestoneReached')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.subtext }]}>
            {activeCounter.name}
          </Text>
          <Text style={[styles.desc, { color: colors.text }]}>
            {text}
          </Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '85%',
    maxWidth: 320,
    borderRadius: 24,
    borderWidth: 2,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  desc: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
  },
});
