import * as React from 'react';
import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import ColorPicker from '../components/ColorPicker';
import IconPicker from '../components/IconPicker';
import { COUNTER_COLORS, COUNTER_ICONS, STEP_OPTIONS } from '../utils/constants';
import { showInterstitialAd } from '../utils/adManager';

const isExpoGo = Constants.appOwnership === 'expo';

let RewardedAd: any = null;
let RewardedAdEventType: any = null;
let AdEventType: any = null;
let TestIds: any = null;
let rewardedAdInstance: any = null;

if (!isExpoGo) {
  try {
    const lib = require('react-native-google-mobile-ads');
    RewardedAd = lib.RewardedAd;
    RewardedAdEventType = lib.RewardedAdEventType;
    AdEventType = lib.AdEventType;
    TestIds = lib.TestIds;

    const adUnitId = __DEV__ ? TestIds.REWARDED : 'ca-app-pub-3940256099942544/5224354917';
    rewardedAdInstance = RewardedAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });
  } catch (error) {
    console.warn('Google Mobile Ads could not be required in add-counter.tsx:', error);
  }
}

export default function AddCounterScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const addCounter = useCounterStore((s) => s.addCounter);
  const counters = useCounterStore((s) => s.counters);
  const unlockedSlots = useCounterStore((s) => s.unlockedSlots);
  const unlockSlot = useCounterStore((s) => s.unlockSlot);

  const [name, setName] = useState('');
  const [initialValue, setInitialValue] = useState(0);
  const [step, setStep] = useState(1);
  const [selectedColor, setSelectedColor] = useState(COUNTER_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState(COUNTER_ICONS[0]);
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [adLoaded, setAdLoaded] = useState(false);
  const [hasGoal, setHasGoal] = useState(false);
  const [targetGoal, setTargetGoal] = useState(10);

  // Reklam Olay Dinleyicileri
  useEffect(() => {
    if (isExpoGo || !rewardedAdInstance) return;

    const unsubscribeLoaded = rewardedAdInstance.addAdEventListener(
      RewardedAdEventType.LOADED,
      () => {
        setAdLoaded(true);
      }
    );

    const unsubscribeFailed = rewardedAdInstance.addAdEventListener(
      AdEventType.ERROR,
      (error: any) => {
        console.warn('Rewarded Ad failed to load:', error);
        setAdLoaded(false);
      }
    );

    const unsubscribeEarned = rewardedAdInstance.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      (reward: any) => {
        console.log('User earned reward:', reward);
        unlockSlot();
        setShowSlotModal(false);
        Alert.alert('Success! 🎉', t('successUnlock'));
      }
    );

    const unsubscribeClosed = rewardedAdInstance.addAdEventListener(
      AdEventType.CLOSED,
      () => {
        setAdLoaded(false);
        setIsUnlocking(false);
        // Bir sonraki gösterim için reklamı tekrar yükle
        rewardedAdInstance.load();
      }
    );

    // Reklamı yükle
    rewardedAdInstance.load();

    return () => {
      unsubscribeLoaded();
      unsubscribeFailed();
      unsubscribeEarned();
      unsubscribeClosed();
    };
  }, [unlockSlot, t]);

  const handleSave = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Warning', t('warningNameEmpty'));
      return;
    }

    // Slot kontrolü
    if (counters.length >= unlockedSlots) {
      setShowSlotModal(true);
      return;
    }

    addCounter({
      name: name.trim(),
      initialValue,
      step,
      color: selectedColor,
      icon: selectedIcon,
      targetGoal: hasGoal ? targetGoal : undefined,
    });

    // Geçiş reklamını tetikle (cooldown limitli)
    showInterstitialAd();

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [name, initialValue, step, selectedColor, selectedIcon, counters.length, unlockedSlots, addCounter, router, t, hasGoal, targetGoal]);

  const handleWatchAd = useCallback(() => {
    console.log('REWARDED_AD_TRIGGER: slot_unlock');

    if (isExpoGo) {
      setIsUnlocking(true);
      // Simülasyon: 2 saniye sonra unlock
      setTimeout(() => {
        unlockSlot();
        setIsUnlocking(false);
        setShowSlotModal(false);
        Alert.alert('Success! 🎉', t('successUnlockSim'));
      }, 2000);
      return;
    }

    if (adLoaded && rewardedAdInstance) {
      setIsUnlocking(true);
      rewardedAdInstance.show();
    } else {
      Alert.alert(
        t('adNotReady'),
        t('adNotReadyDesc'),
        [
          { text: 'OK' },
          {
            text: t('reload'),
            onPress: () => {
              if (rewardedAdInstance) {
                rewardedAdInstance.load();
              }
            },
          },
        ]
      );
    }
  }, [adLoaded, unlockSlot, t]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.card }]}
            onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('newCounter')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Önizleme */}
        <View style={[styles.preview, { backgroundColor: selectedColor + '15' }]}>
          <View style={[styles.previewIconCircle, { backgroundColor: selectedColor + '25' }]}>
            <MaterialCommunityIcons
              name={selectedIcon as keyof typeof MaterialCommunityIcons.glyphMap}
              size={40}
              color={selectedColor}
            />
          </View>
          <Text style={[styles.previewName, { color: colors.text }]}>
            {name || t('newCounter')}
          </Text>
          <Text style={[styles.previewValue, { color: selectedColor }]}>
            {initialValue}
          </Text>
        </View>

        {/* İsim Input */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('name')}</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={t('namePlaceholder')}
              placeholderTextColor={colors.subtext}
              value={name}
              onChangeText={(text) => setName(text.slice(0, 30))}
              maxLength={30}
            />
            <Text style={[styles.charCount, { color: colors.subtext }]}>
              {name.length}/30
            </Text>
          </View>
        </View>

        {/* Başlangıç Değeri */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('initialValue')}</Text>
          <View style={styles.valueRow}>
            <TouchableOpacity
              style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setInitialValue(Math.max(0, initialValue - 1))}
            >
              <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
            </TouchableOpacity>
            <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.valueText, { color: colors.text }]}>{initialValue}</Text>
            </View>
            <TouchableOpacity
              style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setInitialValue(initialValue + 1)}
            >
              <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Günlük Hedef */}
        <View style={styles.section}>
          <View style={styles.goalHeaderRow}>
            <Text style={[styles.sectionLabel, { color: colors.subtext, marginBottom: 0 }]}>{t('dailyGoal')}</Text>
            <TouchableOpacity
              style={[styles.switchContainer, { backgroundColor: hasGoal ? selectedColor : colors.border }]}
              onPress={() => {
                setHasGoal(!hasGoal);
                if (!hasGoal && targetGoal === 0) {
                  setTargetGoal(10);
                }
              }}
              activeOpacity={0.8}
            >
              <View style={[styles.switchKnob, { transform: [{ translateX: hasGoal ? 18 : 2 }] }, { backgroundColor: '#FFFFFF' }]} />
            </TouchableOpacity>
          </View>
          {hasGoal && (
            <View style={[styles.valueRow, { marginTop: 10 }]}>
              <TouchableOpacity
                style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setTargetGoal(Math.max(1, targetGoal - 1))}
              >
                <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
              </TouchableOpacity>
              <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.valueText, { color: colors.text }]}>{targetGoal}</Text>
              </View>
              <TouchableOpacity
                style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setTargetGoal(targetGoal + 1)}
              >
                <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Step Seçimi */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('stepAmount')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stepContainer}
          >
            {STEP_OPTIONS.map((option) => {
              const isSelected = option === step;
              return (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.stepChip,
                    {
                      backgroundColor: isSelected ? selectedColor : colors.card,
                      borderColor: isSelected ? selectedColor : colors.border,
                    },
                  ]}
                  onPress={() => setStep(option)}
                >
                  <Text
                    style={[
                      styles.stepChipText,
                      { color: isSelected ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    +{option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Renk Seçici */}
        <View style={styles.section}>
          <ColorPicker
            selectedColor={selectedColor}
            onSelectColor={setSelectedColor}
          />
        </View>

        {/* İkon Seçici */}
        <View style={styles.section}>
          <IconPicker
            selectedIcon={selectedIcon}
            selectedColor={selectedColor}
            onSelectIcon={setSelectedIcon}
          />
        </View>

        {/* Kaydet Butonu */}
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: selectedColor }]}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="check" size={22} color="#FFFFFF" />
          <Text style={styles.saveButtonText}>{t('saveCounter')}</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Slot Dolu Modal ─────────────────────────── */}
      <Modal
        visible={showSlotModal}
        transparent
        animationType="fade"
        onRequestClose={() => !isUnlocking && setShowSlotModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalIconCircle}>
              <MaterialCommunityIcons name="lock" size={40} color="#F39C12" />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t('limitReachedTitle')}
            </Text>
            <Text style={[styles.modalDescription, { color: colors.subtext }]}>
              {t('limitReachedDesc')}
            </Text>

            <TouchableOpacity
              style={[styles.modalPrimaryButton, { backgroundColor: '#4A90D9' }]}
              onPress={handleWatchAd}
              disabled={isUnlocking}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons
                name={isUnlocking ? 'loading' : 'play-circle'}
                size={20}
                color="#FFFFFF"
              />
              <Text style={styles.modalPrimaryText}>
                {isUnlocking ? t('loading') : t('watchVideo')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalSecondaryButton, { borderColor: colors.border }]}
              onPress={() => setShowSlotModal(false)}
              disabled={isUnlocking}
            >
              <Text style={[styles.modalSecondaryText, { color: colors.subtext }]}>
                {t('cancel')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  preview: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 28,
  },
  previewIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  previewName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  previewValue: {
    fontSize: 44,
    fontWeight: '800',
  },
  section: {
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  charCount: {
    fontSize: 12,
    marginLeft: 8,
  },
  goalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  switchContainer: {
    width: 36,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
  },
  switchKnob: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  valueButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  valueDisplay: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  valueText: {
    fontSize: 22,
    fontWeight: '700',
  },
  stepContainer: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
    marginBottom: 16,
  },
  stepChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  stepChipText: {
    fontSize: 15,
    fontWeight: '600',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 14,
    gap: 8,
    marginTop: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  // ── Modal Styles ──────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: 300,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F39C1215',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  modalDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: 48,
    borderRadius: 12,
    gap: 8,
    marginBottom: 10,
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  modalSecondaryButton: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSecondaryText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
