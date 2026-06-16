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
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Counter } from '../types';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import ColorPicker from './ColorPicker';
import IconPicker from './IconPicker';
import { STEP_OPTIONS } from '../utils/constants';
import { scheduleDailyReminder, cancelReminder } from '../utils/notificationManager';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface EditCounterModalProps {
  visible: boolean;
  onClose: () => void;
  counter: Counter;
}

export default function EditCounterModal({ visible, onClose, counter }: EditCounterModalProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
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
  }, [counter]);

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
    });

    if (reminderEnabled) {
      const title = t('reminder');
      const body = t('reminderMessage', { name: trimmedName });
      scheduleDailyReminder(counter.id, title, body, reminderHour, reminderMinute);
    } else {
      cancelReminder(counter.id);
    }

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

            {/* Renk Seçici */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('selectColor')}</Text>
              <ColorPicker selectedColor={color} onSelectColor={setColor} />
            </View>

            {/* İkon Seçici */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('selectIcon')}</Text>
              <IconPicker selectedIcon={icon} onSelectIcon={setIcon} selectedColor={color} />
            </View>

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
                  onValueChange={setReminderEnabled}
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
});
