import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import { useHaptics } from '../hooks/useHaptics';

interface LockScreenProps {
  savedPin: string | null;
  onUnlock: () => void;
}

export default function LockScreen({ savedPin, onUnlock }: LockScreenProps) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const { triggerHaptic } = useHaptics();

  const [pin, setPin] = useState('');
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const [isBiometricEnrolled, setIsBiometricEnrolled] = useState(false);

  const shakeOffset = useSharedValue(0);

  useEffect(() => {
    checkBiometrics();
  }, []);

  const checkBiometrics = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    setHasBiometrics(hasHardware);
    setIsBiometricEnrolled(isEnrolled);

    if (hasHardware && isEnrolled) {
      triggerBiometricAuth();
    }
  };

  const triggerBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: t('unlockWithBiometric') || 'Unlock with Biometrics',
        fallbackLabel: t('enterPIN') || 'Enter PIN',
        disableDeviceFallback: true,
      });

      if (result.success) {
        triggerHaptic();
        onUnlock();
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
    }
  };

  const handleKeyPress = (num: string) => {
    triggerHaptic();
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);

      if (newPin.length === 4) {
        // PIN check
        if (savedPin) {
          if (newPin === savedPin) {
            setTimeout(() => {
              onUnlock();
            }, 100);
          } else {
            // Shake and reset
            shakeOffset.value = withSequence(
              withTiming(-10, { duration: 50 }),
              withTiming(10, { duration: 50 }),
              withTiming(-10, { duration: 50 }),
              withTiming(10, { duration: 50 }),
              withTiming(0, { duration: 50 })
            );
            triggerHaptic();
            setTimeout(() => {
              setPin('');
            }, 500);
          }
        } else {
          // If app lock is enabled but no PIN is saved, let it bypass or unlock
          onUnlock();
        }
      }
    }
  };

  const handleBackspace = () => {
    triggerHaptic();
    setPin(pin.slice(0, -1));
  };

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeOffset.value }],
  }));

  const dots = [0, 1, 2, 3];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#0A0A0E' : '#F4F5F8' }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <MaterialCommunityIcons name="lock-outline" size={48} color="#4A90D9" />
          <Text style={[styles.title, { color: colors.text }]}>
            {t('appLock') || 'App Lock'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.subtext }]}>
            {t('enterPIN') || 'Enter PIN to unlock'}
          </Text>
        </View>

        {/* DOTS PANEL */}
        <Animated.View style={[styles.dotsContainer, shakeStyle]}>
          {dots.map((index) => {
            const isFilled = index < pin.length;
            return (
              <View
                key={index}
                style={[
                  styles.dot,
                  {
                    borderColor: colors.border,
                    backgroundColor: isFilled ? '#4A90D9' : 'transparent',
                  },
                ]}
              />
            );
          })}
        </Animated.View>

        {/* KEYPAD */}
        <View style={styles.keypad}>
          <View style={styles.row}>
            {['1', '2', '3'].map((num) => (
              <TouchableOpacity
                key={num}
                style={[styles.key, { backgroundColor: colors.card }]}
                onPress={() => handleKeyPress(num)}
              >
                <Text style={[styles.keyText, { color: colors.text }]}>{num}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}>
            {['4', '5', '6'].map((num) => (
              <TouchableOpacity
                key={num}
                style={[styles.key, { backgroundColor: colors.card }]}
                onPress={() => handleKeyPress(num)}
              >
                <Text style={[styles.keyText, { color: colors.text }]}>{num}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}>
            {['7', '8', '9'].map((num) => (
              <TouchableOpacity
                key={num}
                style={[styles.key, { backgroundColor: colors.card }]}
                onPress={() => handleKeyPress(num)}
              >
                <Text style={[styles.keyText, { color: colors.text }]}>{num}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}>
            {/* Left action: Biometrics */}
            {hasBiometrics && isBiometricEnrolled ? (
              <TouchableOpacity
                style={[styles.key, styles.actionKey]}
                onPress={triggerBiometricAuth}
              >
                <MaterialCommunityIcons name="fingerprint" size={28} color="#4A90D9" />
              </TouchableOpacity>
            ) : (
              <View style={[styles.key, styles.emptyKey]} />
            )}

            {/* Zero */}
            <TouchableOpacity
              style={[styles.key, { backgroundColor: colors.card }]}
              onPress={() => handleKeyPress('0')}
            >
              <Text style={[styles.keyText, { color: colors.text }]}>0</Text>
            </TouchableOpacity>

            {/* Right action: Backspace */}
            <TouchableOpacity
              style={[styles.key, styles.actionKey]}
              onPress={handleBackspace}
              disabled={pin.length === 0}
            >
              <MaterialCommunityIcons
                name="backspace-outline"
                size={22}
                color={pin.length > 0 ? colors.text : colors.subtext}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get('window');
const KEY_SIZE = width * 0.18;

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 16,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 6,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 50,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
  },
  keypad: {
    gap: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 20,
  },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  keyText: {
    fontSize: 24,
    fontWeight: '700',
  },
  actionKey: {
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  },
  emptyKey: {
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  },
});
