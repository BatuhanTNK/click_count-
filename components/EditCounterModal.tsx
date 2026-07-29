import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Pressable,
  Dimensions,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Counter } from '../types';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import ColorPicker from './ColorPicker';
import IconPicker from './IconPicker';
import { STEP_OPTIONS, CATEGORIES } from '../utils/constants';
import { requestNotificationPermissions } from '../utils/notificationManager';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface EditCounterModalProps {
  visible: boolean;
  onClose: () => void;
  counter: Counter;
}

export default function EditCounterModal({ visible, onClose, counter }: EditCounterModalProps) {
  const { colors } = useTheme();
  const { t, language } = useTranslation();
  const updateCounter = useCounterStore((s) => s.updateCounter);

  const [name, setName] = useState(counter.name);
  const [color, setColor] = useState(counter.color);
  const [icon, setIcon] = useState(counter.icon);
  const [step, setStep] = useState(counter.step);
  const [goalEnabled, setGoalEnabled] = useState(counter.targetGoal !== undefined);
  const [goalValue, setGoalValue] = useState(
    counter.targetGoal !== undefined ? String(counter.targetGoal) : '50'
  );
  const [reminderEnabled, setReminderEnabled] = useState(counter.reminderEnabled || false);
  const [reminderHour, setReminderHour] = useState(counter.reminderTime?.hour ?? 20);
  const [reminderMinute, setReminderMinute] = useState(counter.reminderTime?.minute ?? 0);
  const [selectedCategoryId, setSelectedCategoryId] = useState(counter.categoryId || 'uncategorized');
  const [mode, setMode] = useState<'manual' | 'timer' | 'stopwatch'>(counter.mode || 'manual');
  const [timerMinutes, setTimerMinutes] = useState(Math.floor((counter.timerDuration || 1500) / 60));
  const [timerSeconds, setTimerSeconds] = useState((counter.timerDuration || 1500) % 60);
  const [backgroundType, setBackgroundType] = useState<'color' | 'gradient'>(counter.backgroundType || 'color');
  const [selectedGradientColors, setSelectedGradientColors] = useState<string[] | undefined>(counter.gradientColors);

  // Faz 1 states
  const [autoResetInterval, setAutoResetInterval] = useState<'none' | 'daily' | 'weekly' | 'monthly'>(counter.autoResetInterval || 'none');
  const [breakMinutes, setBreakMinutes] = useState(Math.floor((counter.breakDuration || 300) / 60));
  const [sessionsPerSet, setSessionsPerSet] = useState(counter.sessionsPerSet || 4);

  // Tags state
  const [tags, setTags] = useState<string[]>(counter.tags || []);
  const [tagInput, setTagInput] = useState('');

  // Sync state when counter changes
  useEffect(() => {
    setName(counter.name);
    setColor(counter.color);
    setIcon(counter.icon);
    setStep(counter.step);
    setGoalEnabled(counter.targetGoal !== undefined);
    setGoalValue(counter.targetGoal !== undefined ? String(counter.targetGoal) : '50');
    setReminderEnabled(counter.reminderEnabled || false);
    setReminderHour(counter.reminderTime?.hour ?? 20);
    setReminderMinute(counter.reminderTime?.minute ?? 0);
    setSelectedCategoryId(counter.categoryId || 'uncategorized');
    setMode(counter.mode || 'manual');
    setTimerMinutes(Math.floor((counter.timerDuration || 1500) / 60));
    setTimerSeconds((counter.timerDuration || 1500) % 60);
    setBackgroundType(counter.backgroundType || 'color');
    setSelectedGradientColors(counter.gradientColors);
    setAutoResetInterval(counter.autoResetInterval || 'none');
    setBreakMinutes(Math.floor((counter.breakDuration || 300) / 60));
    setSessionsPerSet(counter.sessionsPerSet || 4);
    setTags(counter.tags || []);
    setTagInput('');
  }, [counter]);

  const handleReminderToggle = async (value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermissions();
      if (!granted) {
        Alert.alert(
          t('reminder') || 'Permission Denied',
          t('adNotReadyDesc') || 'Notification permissions are required to enable reminders.'
        );
        setReminderEnabled(false);
        return;
      }
    }
    setReminderEnabled(value);
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSave = () => {
    if (name.trim().length === 0) return;

    const trimmedName = name.trim();
    updateCounter(counter.id, {
      name: trimmedName,
      color,
      icon,
      step,
      targetGoal: goalEnabled ? parseInt(goalValue, 10) || 50 : undefined,
      reminderEnabled,
      reminderTime: reminderEnabled ? { hour: reminderHour, minute: reminderMinute } : undefined,
      categoryId: selectedCategoryId,
      mode,
      timerDuration: mode === 'timer' ? timerMinutes * 60 + timerSeconds : undefined,
      backgroundType,
      gradientColors: backgroundType === 'gradient' ? selectedGradientColors : undefined,
      autoResetInterval,
      breakDuration: mode === 'timer' ? breakMinutes * 60 : undefined,
      sessionsPerSet: mode === 'timer' ? sessionsPerSet : undefined,
      tags,
    });

    onClose();
  };

  const accentColor = '#4A90D9';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.modalContainer,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{t('editCounter')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollArea}>
            {/* İsim */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('editName')}</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    color: colors.text,
                    borderColor: colors.border,
                  },
                ]}
                value={name}
                onChangeText={setName}
                placeholder={t('namePlaceholder')}
                placeholderTextColor={colors.subtext}
                maxLength={30}
              />
            </View>

            {/* Kategori Seçici */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('categoryLabel')}</Text>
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
              <Text style={[styles.label, { color: colors.subtext }]}>{t('selectColor')}</Text>
              <ColorPicker
                backgroundType={backgroundType}
                selectedColor={color}
                selectedGradientColors={selectedGradientColors}
                onSelectBackground={(type, val) => {
                  setBackgroundType(type);
                  if (type === 'color') {
                    setColor(val as string);
                    setSelectedGradientColors(undefined);
                  } else {
                    setSelectedGradientColors(val as string[]);
                    setColor((val as string[])[0]); // fallback color is first color
                  }
                }}
              />
            </View>

            {/* İkon Seçici */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('selectIcon')}</Text>
              <IconPicker selectedIcon={icon} onSelectIcon={setIcon} selectedColor={color} />
            </View>

            {/* Takip Modu Seçimi */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('modeLabel')}</Text>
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
                          backgroundColor: isSelected ? color : colors.card,
                          borderColor: isSelected ? color : colors.border,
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
                <Text style={[styles.label, { color: colors.subtext }]}>{t('timerDurationLabel')}</Text>
                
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
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stepRow}>
                  {[1, 5, 10, 15, 25, 30, 45, 60].map((mins) => {
                    const isSelected = timerMinutes === mins && timerSeconds === 0;
                    return (
                      <TouchableOpacity
                        key={mins}
                        style={[
                          styles.stepOption,
                          {
                            backgroundColor: isSelected ? color : colors.card,
                            borderColor: isSelected ? color : colors.border,
                          },
                        ]}
                        onPress={() => {
                          setTimerMinutes(mins);
                          setTimerSeconds(0);
                        }}
                      >
                        <Text
                          style={[
                            styles.stepOptionText,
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
                <Text style={[styles.label, { color: colors.subtext, marginTop: 16 }]}>{t('breakDurationLabel')}</Text>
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
                <Text style={[styles.label, { color: colors.subtext, marginTop: 16 }]}>{t('sessionsPerSetLabel')}</Text>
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

            {/* Step */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('editStep')}</Text>
              <View style={styles.stepRow}>
                {STEP_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.stepOption,
                      {
                        backgroundColor: step === opt ? accentColor : colors.card,
                        borderColor: step === opt ? accentColor : colors.border,
                      },
                    ]}
                    onPress={() => setStep(opt)}
                  >
                    <Text
                      style={[
                        styles.stepOptionText,
                        { color: step === opt ? '#FFF' : colors.text },
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Günlük Hedef */}
            <View style={styles.section}>
              <View style={styles.goalRow}>
                <Text style={[styles.label, { color: colors.subtext, marginBottom: 0 }]}>
                  {t('editGoal')}
                </Text>
                <Switch
                  value={goalEnabled}
                  onValueChange={setGoalEnabled}
                  trackColor={{ false: colors.border, true: 'rgba(74, 144, 217, 0.4)' }}
                  thumbColor={goalEnabled ? accentColor : '#f4f3f4'}
                />
              </View>
              {goalEnabled && (
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.card,
                      color: colors.text,
                      borderColor: colors.border,
                      marginTop: 10,
                    },
                  ]}
                  value={goalValue}
                  onChangeText={setGoalValue}
                  keyboardType="number-pad"
                  placeholder="50"
                  placeholderTextColor={colors.subtext}
                />
              )}
            </View>

            {/* Günlük Hatırlatıcı */}
            <View style={styles.section}>
              <View style={styles.goalRow}>
                <Text style={[styles.label, { color: colors.subtext, marginBottom: 0 }]}>
                  {t('reminderEnabled')}
                </Text>
                <Switch
                  value={reminderEnabled}
                  onValueChange={handleReminderToggle}
                  trackColor={{ false: colors.border, true: 'rgba(74, 144, 217, 0.4)' }}
                  thumbColor={reminderEnabled ? accentColor : '#f4f3f4'}
                />
              </View>
              {reminderEnabled && (
                <View style={styles.timePickerContainer}>
                  <Text style={[styles.timePickerLabel, { color: colors.subtext }]}>
                    {t('reminderTime')}
                  </Text>
                  <View style={styles.timeSelectorRow}>
                    {/* Hour Stepper */}
                    <View style={styles.stepperContainer}>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => setReminderHour((h) => (h === 0 ? 23 : h - 1))}
                      >
                        <MaterialCommunityIcons name="minus" size={18} color={colors.text} />
                      </TouchableOpacity>
                      <Text style={[styles.stepperValue, { color: colors.text }]}>
                        {String(reminderHour).padStart(2, '0')}
                      </Text>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => setReminderHour((h) => (h === 23 ? 0 : h + 1))}
                      >
                        <MaterialCommunityIcons name="plus" size={18} color={colors.text} />
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.timeSeparator, { color: colors.text }]}>:</Text>

                    {/* Minute Stepper */}
                    <View style={styles.stepperContainer}>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => setReminderMinute((m) => (m === 0 ? 55 : m - 5))}
                      >
                        <MaterialCommunityIcons name="minus" size={18} color={colors.text} />
                      </TouchableOpacity>
                      <Text style={[styles.stepperValue, { color: colors.text }]}>
                        {String(reminderMinute).padStart(2, '0')}
                      </Text>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => setReminderMinute((m) => (m === 55 ? 0 : m + 5))}
                      >
                        <MaterialCommunityIcons name="plus" size={18} color={colors.text} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Otomatik Sıfırlama */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('autoResetLabel')}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.stepRow}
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
                        styles.stepOption,
                        {
                          backgroundColor: isSelected ? color : colors.card,
                          borderColor: isSelected ? color : colors.border,
                        },
                      ]}
                      onPress={() => setAutoResetInterval(option.key)}
                    >
                      <Text
                        style={[
                          styles.stepOptionText,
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
              <Text style={[styles.label, { color: colors.subtext }]}>{t('tags')}</Text>
              <View style={[styles.tagInputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <TextInput
                  style={[styles.tagInput, { color: colors.text }]}
                  placeholder={t('tagPlaceholder')}
                  placeholderTextColor={colors.subtext}
                  value={tagInput}
                  onChangeText={setTagInput}
                  onSubmitEditing={handleAddTag}
                />
                <TouchableOpacity
                  style={[styles.addTagButton, { backgroundColor: color }]}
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
                      style={[styles.tagChip, { backgroundColor: color + '20', borderColor: color }]}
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
          </ScrollView>

          {/* Kaydet Butonu */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: color }]}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="check" size={20} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>{t('save')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 24,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  closeButton: {
    padding: 4,
  },
  scrollArea: {
    maxHeight: 400,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  input: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    fontSize: 15,
    fontWeight: '500',
  },
  stepRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stepOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    minWidth: 48,
    alignItems: 'center',
  },
  stepOptionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  goalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  saveButton: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  timePickerContainer: {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
  },
  timePickerLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  timeSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperValue: {
    fontSize: 20,
    fontWeight: '800',
    minWidth: 28,
    textAlign: 'center',
  },
  timeSeparator: {
    fontSize: 20,
    fontWeight: '800',
    marginHorizontal: 4,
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
    borderWidth: 1.5,
  },
  valueDisplay: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  valueText: {
    fontSize: 22,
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
  tagInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    height: 48,
  },
  tagInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 16,
    fontSize: 15,
    fontWeight: '500',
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
