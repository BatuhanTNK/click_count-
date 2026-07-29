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
import { LinearGradient } from 'expo-linear-gradient';
import ColorPicker from '../components/ColorPicker';
import IconPicker from '../components/IconPicker';
import { COUNTER_COLORS, COUNTER_ICONS, STEP_OPTIONS, CATEGORIES, TEMPLATES } from '../utils/constants';
import { CounterTemplate } from '../types';
import { requestNotificationPermissions } from '../utils/notificationManager';
import { showInterstitialAd } from '../utils/adManager';
import { useRewardedAd } from '../hooks/useRewardedAd';

export default function AddCounterScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, language } = useTranslation();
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
  const [hasGoal, setHasGoal] = useState(false);
  const [targetGoal, setTargetGoal] = useState(10);
  const [selectedCategoryId, setSelectedCategoryId] = useState('uncategorized');
  const [mode, setMode] = useState<'manual' | 'timer' | 'stopwatch'>('manual');
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [backgroundType, setBackgroundType] = useState<'color' | 'gradient'>('color');
  const [selectedGradientColors, setSelectedGradientColors] = useState<string[] | undefined>(undefined);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [pendingSave, setPendingSave] = useState(false);

  // Faz 1 states
  const [autoResetInterval, setAutoResetInterval] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none');
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [sessionsPerSet, setSessionsPerSet] = useState(4);

  // Notes & Tags
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  const handleSelectTemplate = useCallback((template: CounterTemplate) => {
    setSelectedTemplateId(template.id);
    setName(t(template.nameKey as any));
    setSelectedColor(template.color);
    setSelectedIcon(template.icon);
    setStep(template.step);
    setSelectedCategoryId(template.categoryId);
    setMode(template.mode);
    setBackgroundType('color');
    setSelectedGradientColors(undefined);
    
    if (template.targetGoal !== undefined) {
      setHasGoal(true);
      setTargetGoal(template.targetGoal);
    } else {
      setHasGoal(false);
    }

    if (template.mode === 'timer' && template.timerDuration !== undefined) {
      setTimerMinutes(Math.floor(template.timerDuration / 60));
      setTimerSeconds(template.timerDuration % 60);
      setBreakMinutes(5);
      setSessionsPerSet(4);
    }
    setAutoResetInterval('none');
    setTags([]);
  }, [t]);

  const handleAddTag = useCallback(() => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
      setTagInput('');
    }
  }, [tagInput, tags]);

  const handleRemoveTag = useCallback((tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }, []);

  const { adLoaded, isUnlocking, showAd } = useRewardedAd(() => {
    unlockSlot();
    setShowSlotModal(false);
    setPendingSave(true);
  });

  // Slot açıldıktan sonra sayacı otomatik kaydet
  useEffect(() => {
    if (pendingSave && name.trim()) {
      setPendingSave(false);
      addCounter({
        name: name.trim(),
        initialValue,
        step,
        color: selectedColor,
        icon: selectedIcon,
        targetGoal: hasGoal ? targetGoal : undefined,
        categoryId: selectedCategoryId,
        mode,
        timerDuration: mode === 'timer' ? timerMinutes * 60 + timerSeconds : undefined,
        reminderEnabled,
        reminderTime: reminderEnabled ? { hour: reminderHour, minute: reminderMinute } : undefined,
        backgroundType,
        gradientColors: backgroundType === 'gradient' ? selectedGradientColors : undefined,
        autoResetInterval,
        breakDuration: mode === 'timer' ? breakMinutes * 60 : undefined,
        sessionsPerSet: mode === 'timer' ? sessionsPerSet : undefined,
        tags,
      });
      showInterstitialAd();
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    }
  }, [pendingSave, name, initialValue, step, selectedColor, selectedIcon, hasGoal, targetGoal, selectedCategoryId, mode, timerMinutes, timerSeconds, reminderEnabled, reminderHour, reminderMinute, backgroundType, selectedGradientColors, addCounter, router, autoResetInterval, breakMinutes, sessionsPerSet, tags]);

  const handleReminderToggle = useCallback(async () => {
    if (!reminderEnabled) {
      const granted = await requestNotificationPermissions();
      if (!granted) {
        Alert.alert(
          language === 'tr' ? 'Bildirim İzni Gerekli' : 'Notification Permission Required',
          language === 'tr' 
            ? 'Hatırlatıcı kurabilmek için bildirim izinlerini etkinleştirmeniz gerekir.' 
            : 'You must enable notification permissions to set reminders.'
        );
        return;
      }
    }
    setReminderEnabled(!reminderEnabled);
  }, [reminderEnabled, language]);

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
      categoryId: selectedCategoryId,
      mode,
      timerDuration: mode === 'timer' ? timerMinutes * 60 + timerSeconds : undefined,
      reminderEnabled,
      reminderTime: reminderEnabled ? { hour: reminderHour, minute: reminderMinute } : undefined,
      backgroundType,
      gradientColors: backgroundType === 'gradient' ? selectedGradientColors : undefined,
      autoResetInterval,
      breakDuration: mode === 'timer' ? breakMinutes * 60 : undefined,
      sessionsPerSet: mode === 'timer' ? sessionsPerSet : undefined,
      tags,
    });

    // Geçiş reklamını tetikle (cooldown limitli)
    showInterstitialAd();

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [name, initialValue, step, selectedColor, selectedIcon, counters.length, unlockedSlots, addCounter, router, t, hasGoal, targetGoal, selectedCategoryId, mode, timerMinutes, timerSeconds, reminderEnabled, reminderHour, reminderMinute, backgroundType, selectedGradientColors, autoResetInterval, breakMinutes, sessionsPerSet, tags]);

  const handleWatchAd = useCallback(() => {
    showAd();
  }, [showAd]);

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

        {/* Hızlı Şablonlar */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('templatesTitle')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.templatesContainer}
          >
            {TEMPLATES.map((tmpl) => {
              const isSelected = tmpl.id === selectedTemplateId;
              return (
                <TouchableOpacity
                  key={tmpl.id}
                  style={[
                    styles.templateCard,
                    {
                      backgroundColor: isSelected ? tmpl.color : colors.card,
                      borderColor: isSelected ? tmpl.color : colors.border,
                    },
                  ]}
                  onPress={() => handleSelectTemplate(tmpl)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.templateIconCircle,
                      {
                        backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.25)' : tmpl.color + '15',
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={tmpl.icon as any}
                      size={20}
                      color={isSelected ? '#FFFFFF' : tmpl.color}
                    />
                  </View>
                  <Text
                    style={[
                      styles.templateText,
                      { color: isSelected ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    {t(tmpl.nameKey as any)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Önizleme */}
        {backgroundType === 'gradient' && selectedGradientColors ? (
          <LinearGradient
            colors={selectedGradientColors.map((c) => c + '15') as [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.preview}
          >
            <LinearGradient
              colors={selectedGradientColors.map((c) => c + '25') as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.previewIconCircle}
            >
              <MaterialCommunityIcons
                name={selectedIcon as keyof typeof MaterialCommunityIcons.glyphMap}
                size={40}
                color={selectedGradientColors[0]}
              />
            </LinearGradient>
            <Text style={[styles.previewName, { color: colors.text }]}>
              {name || t('newCounter')}
            </Text>
            <Text style={[styles.previewValue, { color: selectedGradientColors[0] }]}>
              {initialValue}
            </Text>
          </LinearGradient>
        ) : (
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
        )}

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

        {/* Günlük Hatırlatıcı */}
        <View style={styles.section}>
          <View style={styles.goalHeaderRow}>
            <Text style={[styles.sectionLabel, { color: colors.subtext, marginBottom: 0 }]}>{t('reminderEnabled')}</Text>
            <TouchableOpacity
              style={[styles.switchContainer, { backgroundColor: reminderEnabled ? selectedColor : colors.border }]}
              onPress={handleReminderToggle}
              activeOpacity={0.8}
            >
              <View style={[styles.switchKnob, { transform: [{ translateX: reminderEnabled ? 18 : 2 }] }, { backgroundColor: '#FFFFFF' }]} />
            </TouchableOpacity>
          </View>
          {reminderEnabled && (
            <View style={[styles.valueRow, { marginTop: 10 }]}>
              {/* Saat */}
              <View style={styles.timeStepperGroup}>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setReminderHour((prev) => (prev - 1 + 24) % 24)}
                >
                  <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
                </TouchableOpacity>
                <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border, minWidth: 50 }]}>
                  <Text style={[styles.valueText, { color: colors.text }]}>{String(reminderHour).padStart(2, '0')}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setReminderHour((prev) => (prev + 1) % 24)}
                >
                  <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.timeUnitLabel, { color: colors.subtext }]}>{language === 'tr' ? 'sa' : 'hr'}</Text>
              </View>

              <Text style={[styles.timeSeparator, { color: colors.text, marginHorizontal: 2 }]}>:</Text>

              {/* Dakika */}
              <View style={styles.timeStepperGroup}>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setReminderMinute((prev) => (prev - 5 + 60) % 60)}
                >
                  <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
                </TouchableOpacity>
                <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border, minWidth: 50 }]}>
                  <Text style={[styles.valueText, { color: colors.text }]}>{String(reminderMinute).padStart(2, '0')}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setReminderMinute((prev) => (prev + 5) % 60)}
                >
                  <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.timeUnitLabel, { color: colors.subtext }]}>{language === 'tr' ? 'dk' : 'min'}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Otomatik Sıfırlama */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('autoResetLabel')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stepContainer}
          >
            {([
              { key: 'none', label: t('autoResetNone') },
              { key: 'daily', label: t('autoResetDaily') },
              { key: 'weekly', label: t('autoResetWeekly') },
              { key: 'monthly', label: t('autoResetMonthly') },
            ] as const).map((option) => {
              const isSelected = option.key === autoResetInterval;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.stepChip,
                    {
                      backgroundColor: isSelected ? selectedColor : colors.card,
                      borderColor: isSelected ? selectedColor : colors.border,
                    },
                  ]}
                  onPress={() => setAutoResetInterval(option.key)}
                >
                  <Text
                    style={[
                      styles.stepChipText,
                      { color: isSelected ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Etiketler (Tags) */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('tags')}</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingRight: 8 }]}>
            <TextInput
              style={[styles.input, { color: colors.text, flex: 1, height: 44, borderWidth: 0 }]}
              placeholder={t('tagPlaceholder')}
              placeholderTextColor={colors.subtext}
              value={tagInput}
              onChangeText={setTagInput}
              onSubmitEditing={handleAddTag}
            />
            <TouchableOpacity
              style={[styles.addTagButton, { backgroundColor: selectedColor }]}
              onPress={handleAddTag}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Tag Chips List */}
          {tags.length > 0 && (
            <View style={[styles.tagChipsRow, { marginTop: 10 }]}>
              {tags.map((tag) => (
                <View
                  key={tag}
                  style={[styles.tagChip, { backgroundColor: selectedColor + '20', borderColor: selectedColor }]}
                >
                  <Text style={[styles.tagChipText, { color: colors.text }]}>#{tag}</Text>
                  <TouchableOpacity
                    onPress={() => handleRemoveTag(tag)}
                    style={styles.tagChipRemove}
                  >
                    <MaterialCommunityIcons name="close-circle" size={14} color={colors.subtext} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Takip Modu Seçimi */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('modeLabel')}</Text>
          <View style={styles.modeSelectorContainer}>
            {(['manual', 'timer', 'stopwatch'] as const).map((m) => {
              const isSelected = mode === m;
              const modeIcon = m === 'manual' ? 'gesture-tap' : m === 'timer' ? 'clock-outline' : 'timer-outline';
              const modeLabel = m === 'manual' ? t('modeManual') : m === 'timer' ? t('modeTimer') : t('modeStopwatch');
              return (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.modeOptionButton,
                    {
                      backgroundColor: isSelected ? selectedColor : colors.card,
                      borderColor: isSelected ? selectedColor : colors.border,
                    },
                  ]}
                  onPress={() => setMode(m)}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name={modeIcon}
                    size={18}
                    color={isSelected ? '#FFFFFF' : colors.text}
                  />
                  <Text
                    style={[
                      styles.modeOptionText,
                      { color: isSelected ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    {modeLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Geri Sayım Süresi Ayarı */}
        {mode === 'timer' && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('timerDurationLabel')}</Text>
            
            {/* Süre Stepper'ları */}
            <View style={styles.valueRow}>
              {/* Dakika */}
              <View style={styles.timeStepperGroup}>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setTimerMinutes(Math.max(0, timerMinutes - 1))}
                >
                  <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
                </TouchableOpacity>
                <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border, minWidth: 50 }]}>
                  <Text style={[styles.valueText, { color: colors.text }]}>{timerMinutes}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setTimerMinutes(timerMinutes + 1)}
                >
                  <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.timeUnitLabel, { color: colors.subtext }]}>dk</Text>
              </View>

              <Text style={[styles.timeSeparator, { color: colors.text, marginHorizontal: 2 }]}>:</Text>

              {/* Saniye */}
              <View style={styles.timeStepperGroup}>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setTimerSeconds(Math.max(0, timerSeconds - 5))}
                >
                  <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
                </TouchableOpacity>
                <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border, minWidth: 50 }]}>
                  <Text style={[styles.valueText, { color: colors.text }]}>{String(timerSeconds).padStart(2, '0')}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setTimerSeconds((timerSeconds + 5) % 60)}
                >
                  <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.timeUnitLabel, { color: colors.subtext }]}>sn</Text>
              </View>
            </View>

            {/* Süre Hazır Presetleri */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stepContainer}>
              {[1, 5, 10, 15, 25, 30, 45, 60].map((mins) => {
                const isSelected = timerMinutes === mins && timerSeconds === 0;
                return (
                  <TouchableOpacity
                    key={mins}
                    style={[
                      styles.stepChip,
                      {
                        backgroundColor: isSelected ? selectedColor : colors.card,
                        borderColor: isSelected ? selectedColor : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setTimerMinutes(mins);
                      setTimerSeconds(0);
                    }}
                  >
                    <Text
                      style={[
                        styles.stepChipText,
                        { color: isSelected ? '#FFFFFF' : colors.text },
                      ]}
                    >
                      {mins} dk
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Mola Süresi Ayarı */}
            <Text style={[styles.sectionLabel, { color: colors.subtext, marginTop: 16 }]}>{t('breakDurationLabel')}</Text>
            <View style={styles.valueRow}>
              <View style={styles.timeStepperGroup}>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setBreakMinutes(Math.max(1, breakMinutes - 1))}
                >
                  <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
                </TouchableOpacity>
                <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border, minWidth: 50 }]}>
                  <Text style={[styles.valueText, { color: colors.text }]}>{breakMinutes}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setBreakMinutes(breakMinutes + 1)}
                >
                  <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.timeUnitLabel, { color: colors.subtext }]}>{language === 'tr' ? 'dk' : 'min'}</Text>
              </View>
            </View>

            {/* Set Başına Oturum Ayarı */}
            <Text style={[styles.sectionLabel, { color: colors.subtext, marginTop: 16 }]}>{t('sessionsPerSetLabel')}</Text>
            <View style={styles.valueRow}>
              <View style={styles.timeStepperGroup}>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setSessionsPerSet(Math.max(1, sessionsPerSet - 1))}
                >
                  <MaterialCommunityIcons name="minus" size={20} color={colors.text} />
                </TouchableOpacity>
                <View style={[styles.valueDisplay, { backgroundColor: colors.card, borderColor: colors.border, minWidth: 50 }]}>
                  <Text style={[styles.valueText, { color: colors.text }]}>{sessionsPerSet}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.valueButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setSessionsPerSet(sessionsPerSet + 1)}
                >
                  <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.timeUnitLabel, { color: colors.subtext }]}>{language === 'tr' ? 'oturum' : 'sessions'}</Text>
              </View>
            </View>
          </View>
        )}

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

        {/* Kategori Seçici */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.subtext }]}>{t('categoryLabel')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryPickerList}
          >
            {CATEGORIES.map((cat) => {
              const isSelected = cat.id === selectedCategoryId;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: isSelected ? cat.color : colors.card,
                      borderColor: isSelected ? cat.color : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedCategoryId(cat.id)}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name={cat.icon as any}
                    size={16}
                    color={isSelected ? '#FFFFFF' : cat.color}
                    style={styles.categoryChipIcon}
                  />
                  <Text
                    style={[
                      styles.categoryChipText,
                      { color: isSelected ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    {t(cat.nameKey as any)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Renk Seçici */}
        <View style={styles.section}>
          <ColorPicker
            backgroundType={backgroundType}
            selectedColor={selectedColor}
            selectedGradientColors={selectedGradientColors}
            onSelectBackground={(type, val) => {
              setBackgroundType(type);
              if (type === 'color') {
                setSelectedColor(val as string);
                setSelectedGradientColors(undefined);
              } else {
                setSelectedGradientColors(val as string[]);
                setSelectedColor((val as string[])[0]); // fallback color is first color
              }
            }}
          />
        </View>

        {/* İkon Seçici */}
        <View style={styles.section}>
          <IconPicker
            selectedIcon={selectedIcon}
            selectedColor={backgroundType === 'gradient' && selectedGradientColors ? selectedGradientColors[0] : selectedColor}
            onSelectIcon={setSelectedIcon}
          />
        </View>

        {/* Kaydet Butonu */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            { backgroundColor: backgroundType === 'gradient' && selectedGradientColors ? selectedGradientColors[0] : selectedColor }
          ]}
          onPress={handleSave}
          activeOpacity={0.855}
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
    width: 44,
    height: 44,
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
  categoryPickerList: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
    marginBottom: 16,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  categoryChipIcon: {
    marginRight: 6,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modeSelectorContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  modeOptionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  modeOptionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  timeStepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeUnitLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 4,
  },
  timeSeparator: {
    fontSize: 22,
    fontWeight: '800',
    alignSelf: 'center',
    marginBottom: 16,
  },
  templatesContainer: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
    marginBottom: 16,
  },
  templateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 8,
    minWidth: 120,
  },
  templateIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  templateText: {
    fontSize: 14,
    fontWeight: '700',
  },
  addTagButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  tagChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tagChipRemove: {
    padding: 2,
  },
});
