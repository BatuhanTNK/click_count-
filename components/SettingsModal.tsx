import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Pressable,
  Dimensions,
  Alert,
  ScrollView,
  TextInput,
} from 'react-native';
import { exportData, importData } from '../utils/backupManager';
import { exportAllCountersToCSV } from '../utils/csvExporter';
import { loadWidgetSettings, saveWidgetSettings, loadAppLockSettings, saveAppLockSettings } from '../utils/storage';
import { setWidgetSettings } from '../utils/widgetSync';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import { playClickSound } from '../utils/soundManager';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function SettingsModal({ visible, onClose }: SettingsModalProps) {
  const { colors } = useTheme();
  const { t, language, setLanguage } = useTranslation();
  const counters = useCounterStore((s) => s.counters);
  
  const soundEnabled = useCounterStore((s) => s.soundEnabled);
  const selectedSound = useCounterStore((s) => s.selectedSound);
  const setSoundEnabled = useCounterStore((s) => s.setSoundEnabled);
  const setSelectedSound = useCounterStore((s) => s.setSelectedSound);
  
  const themePreference = useCounterStore((s) => s.themePreference);
  const setThemePreference = useCounterStore((s) => s.setThemePreference);

  const hapticsEnabled = useCounterStore((s) => s.hapticsEnabled);
  const setHapticsEnabled = useCounterStore((s) => s.setHapticsEnabled);

  const weeklyReportEnabled = useCounterStore((s) => s.weeklyReportEnabled);
  const weeklyReportDay = useCounterStore((s) => s.weeklyReportDay);
  const weeklyReportHour = useCounterStore((s) => s.weeklyReportHour);
  const weeklyReportMinute = useCounterStore((s) => s.weeklyReportMinute);
  const setWeeklyReportSettings = useCounterStore((s) => s.setWeeklyReportSettings);

  // Widget settings states
  const [widgetTheme, setWidgetTheme] = React.useState<'light' | 'dark' | 'gradient'>('dark');
  const [widgetSize, setWidgetSize] = React.useState<'small' | 'medium' | 'wide'>('medium');

  // App Lock states
  const [appLockEnabled, setAppLockEnabled] = React.useState(false);
  const [savedPin, setSavedPin] = React.useState<string | null>(null);
  const [showPinSetup, setShowPinSetup] = React.useState(false);
  const [pinInput, setPinInput] = React.useState('');
  const [pinConfirm, setPinConfirm] = React.useState('');

  React.useEffect(() => {
    if (visible) {
      loadWidgetSettings().then((settings) => {
        setWidgetTheme(settings.theme);
        setWidgetSize(settings.size);
      });
      loadAppLockSettings().then((settings) => {
        setAppLockEnabled(settings.enabled);
        setSavedPin(settings.pin);
      });
    }
  }, [visible]);

  const handleToggleAppLock = async (value: boolean) => {
    if (value) {
      if (!savedPin) {
        setShowPinSetup(true);
      } else {
        setAppLockEnabled(true);
        await saveAppLockSettings(true, savedPin);
      }
    } else {
      setAppLockEnabled(false);
      await saveAppLockSettings(false, savedPin);
    }
  };

  const handleSavePin = async () => {
    if (pinInput.length !== 4) {
      Alert.alert(t('settings'), t('enterPIN') || 'PIN must be 4 digits');
      return;
    }
    if (pinInput !== pinConfirm) {
      Alert.alert(t('settings'), t('pinMismatch') || 'PINs do not match');
      return;
    }
    setSavedPin(pinInput);
    setAppLockEnabled(true);
    await saveAppLockSettings(true, pinInput);
    setShowPinSetup(false);
    setPinInput('');
    setPinConfirm('');
  };

  const handleUpdateWidgetTheme = async (theme: 'light' | 'dark' | 'gradient') => {
    setWidgetTheme(theme);
    await saveWidgetSettings(theme, widgetSize);
    await setWidgetSettings(theme, widgetSize);
  };

  const handleUpdateWidgetSize = async (size: 'small' | 'medium' | 'wide') => {
    setWidgetSize(size);
    await saveWidgetSettings(widgetTheme, size);
    await setWidgetSettings(widgetTheme, size);
  };

  const handleExportCSV = async () => {
    const success = await exportAllCountersToCSV(counters);
    if (success) {
      Alert.alert(t('settings'), t('exportCSVSuccess'));
    }
  };

  const themeOptions = [
    { id: 'system' as const, label: t('themeSystem'), icon: 'theme-light-dark' },
    { id: 'light' as const, label: t('themeLight'), icon: 'white-balance-sunny' },
    { id: 'dark' as const, label: t('themeDark'), icon: 'weather-night' },
    { id: 'sunset' as const, label: t('themeSunset'), icon: 'weather-sunset' },
    { id: 'ocean' as const, label: t('themeOcean'), icon: 'water' },
    { id: 'neon' as const, label: t('themeNeon'), icon: 'flash' },
  ];

  const soundOptions = [
    { id: 'mechanical' as const, label: t('soundMechanical'), icon: 'keyboard-outline' },
    { id: 'bubble' as const, label: t('soundBubble'), icon: 'circle-double' },
    { id: 'tink' as const, label: t('soundTink'), icon: 'bell-ring-outline' },
  ];

  const handleSelectSound = async (soundId: 'mechanical' | 'bubble' | 'tink') => {
    setSelectedSound(soundId);
    // Ses değişikliğini test edebilmesi için sesi çal
    if (soundEnabled) {
      await playClickSound(soundId);
    }
  };

  const handleToggleSound = (value: boolean) => {
    setSoundEnabled(value);
    if (value) {
      playClickSound(selectedSound);
    }
  };

  const handleExport = async () => {
    const success = await exportData();
    if (success) {
      Alert.alert(t('settings'), t('exportSuccess'));
    }
  };

  const handleImport = async () => {
    Alert.alert(
      t('importWarning'),
      '',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('importConfirm'),
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await importData();
              if (success) {
                Alert.alert(t('settings'), t('importSuccess'));
                onClose();
              }
            } catch (error: any) {
              Alert.alert('Hata', error.message || 'Veriler içe aktarılırken hata oluştu.');
            }
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        
        <View style={[styles.modalContainer, { backgroundColor: colors.background, borderColor: colors.border, maxHeight: '85%' }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{t('settings')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Dil Seçeneği */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <View style={styles.row}>
                <View style={styles.iconLabelGroup}>
                  <MaterialCommunityIcons name="translate" size={24} color="#4A90D9" />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t('languageLabel') || 'Language'}
                  </Text>
                </View>
                <View style={styles.langSelector}>
                  {([
                    { code: 'tr', label: 'TR' },
                    { code: 'en', label: 'EN' },
                    { code: 'de', label: 'DE' },
                    { code: 'es', label: 'ES' },
                    { code: 'ar', label: 'AR' },
                  ] as const).map((lang) => (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.langOption,
                        language === lang.code && { backgroundColor: '#4A90D9' },
                        language !== lang.code && { backgroundColor: colors.card },
                      ]}
                      onPress={() => setLanguage(lang.code)}
                    >
                      <Text style={[styles.langOptionText, { color: language === lang.code ? '#FFFFFF' : colors.text }]}>
                        {lang.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Uygulama Teması */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sectionSubtitle, { color: colors.subtext }]}>
                {t('theme')}
              </Text>
              <View style={styles.themeSelector}>
                {themeOptions.map((option) => {
                  const isSelected = themePreference === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[
                        styles.themeOption,
                        {
                          backgroundColor: isSelected ? '#4A90D9' : colors.card,
                          borderColor: isSelected ? '#4A90D9' : colors.border,
                        },
                      ]}
                      onPress={() => setThemePreference(option.id)}
                      activeOpacity={0.8}
                    >
                      <MaterialCommunityIcons
                        name={option.icon as any}
                        size={18}
                        color={isSelected ? '#FFFFFF' : colors.subtext}
                      />
                      <Text
                        style={[
                          styles.themeOptionText,
                          {
                            color: isSelected ? '#FFFFFF' : colors.text,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Ses Efektleri Aç/Kapat */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <View style={styles.row}>
                <View style={styles.iconLabelGroup}>
                  <MaterialCommunityIcons
                    name={soundEnabled ? "volume-high" : "volume-off"}
                    size={24}
                    color="#4A90D9"
                  />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t('soundEffects')}
                  </Text>
                </View>
                <Switch
                  value={soundEnabled}
                  onValueChange={handleToggleSound}
                  trackColor={{ false: colors.border, true: 'rgba(74, 144, 217, 0.4)' }}
                  thumbColor={soundEnabled ? '#4A90D9' : '#f4f3f4'}
                />
              </View>
            </View>

            {/* Titreşim (Haptic) Aç/Kapat */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <View style={styles.row}>
                <View style={styles.iconLabelGroup}>
                  <MaterialCommunityIcons
                    name={hapticsEnabled ? "vibrate" : "vibrate-off"}
                    size={24}
                    color="#4A90D9"
                  />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t('hapticFeedback')}
                  </Text>
                </View>
                <Switch
                  value={hapticsEnabled}
                  onValueChange={setHapticsEnabled}
                  trackColor={{ false: colors.border, true: 'rgba(74, 144, 217, 0.4)' }}
                  thumbColor={hapticsEnabled ? '#4A90D9' : '#f4f3f4'}
                />
              </View>
            </View>

            {/* Haftalık Rapor Ayarları */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <View style={styles.row}>
                <View style={styles.iconLabelGroup}>
                  <MaterialCommunityIcons
                    name="file-chart-outline"
                    size={24}
                    color="#4A90D9"
                  />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t('weeklyReportEnabled')}
                  </Text>
                </View>
                <Switch
                  value={weeklyReportEnabled}
                  onValueChange={(val) => setWeeklyReportSettings(val, weeklyReportDay, weeklyReportHour, weeklyReportMinute)}
                  trackColor={{ false: colors.border, true: 'rgba(74, 144, 217, 0.4)' }}
                  thumbColor={weeklyReportEnabled ? '#4A90D9' : '#f4f3f4'}
                />
              </View>

              {weeklyReportEnabled && (
                <View style={styles.timePickerContainer}>
                  <Text style={[styles.timePickerLabel, { color: colors.subtext }]}>
                    {t('weeklyReportDay')}
                  </Text>
                  
                  {/* Day Picker */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.daySelectorRow}
                  >
                    {([
                      { key: 2, label: language === 'tr' ? 'Pzt' : 'Mon' },
                      { key: 3, label: language === 'tr' ? 'Sal' : 'Tue' },
                      { key: 4, label: language === 'tr' ? 'Çar' : 'Wed' },
                      { key: 5, label: language === 'tr' ? 'Per' : 'Thu' },
                      { key: 6, label: language === 'tr' ? 'Cum' : 'Fri' },
                      { key: 7, label: language === 'tr' ? 'Cmt' : 'Sat' },
                      { key: 1, label: language === 'tr' ? 'Paz' : 'Sun' },
                    ]).map((dayOpt) => {
                      const isSelected = weeklyReportDay === dayOpt.key;
                      return (
                        <TouchableOpacity
                          key={dayOpt.key}
                          style={[
                            styles.dayOptionChip,
                            {
                              backgroundColor: isSelected ? '#4A90D9' : colors.card,
                              borderColor: isSelected ? '#4A90D9' : colors.border,
                            },
                          ]}
                          onPress={() => setWeeklyReportSettings(true, dayOpt.key, weeklyReportHour, weeklyReportMinute)}
                        >
                          <Text
                            style={[
                              styles.dayOptionChipText,
                              { color: isSelected ? '#FFFFFF' : colors.text },
                            ]}
                          >
                            {dayOpt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {/* Time Selector Steppers */}
                  <View style={[styles.timeSelectorRow, { marginTop: 12 }]}>
                    {/* Hour Stepper */}
                    <View style={styles.stepperContainer}>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          const nextH = (weeklyReportHour - 1 + 24) % 24;
                          setWeeklyReportSettings(true, weeklyReportDay, nextH, weeklyReportMinute);
                        }}
                      >
                        <MaterialCommunityIcons name="minus" size={18} color={colors.text} />
                      </TouchableOpacity>
                      <Text style={[styles.stepperValue, { color: colors.text }]}>
                        {String(weeklyReportHour).padStart(2, '0')}
                      </Text>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          const nextH = (weeklyReportHour + 1) % 24;
                          setWeeklyReportSettings(true, weeklyReportDay, nextH, weeklyReportMinute);
                        }}
                      >
                        <MaterialCommunityIcons name="plus" size={18} color={colors.text} />
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.timeSeparator, { color: colors.text }]}>:</Text>

                    {/* Minute Stepper */}
                    <View style={styles.stepperContainer}>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          const nextM = (weeklyReportMinute - 5 + 60) % 60;
                          setWeeklyReportSettings(true, weeklyReportDay, weeklyReportHour, nextM);
                        }}
                      >
                        <MaterialCommunityIcons name="minus" size={18} color={colors.text} />
                      </TouchableOpacity>
                      <Text style={[styles.stepperValue, { color: colors.text }]}>
                        {String(weeklyReportMinute).padStart(2, '0')}
                      </Text>
                      <TouchableOpacity
                        style={[styles.stepperButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          const nextM = (weeklyReportMinute + 5) % 60;
                          setWeeklyReportSettings(true, weeklyReportDay, weeklyReportHour, nextM);
                        }}
                      >
                        <MaterialCommunityIcons name="plus" size={18} color={colors.text} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Ses Efekt Tipleri */}
            {soundEnabled && (
              <View style={styles.section}>
                <Text style={[styles.sectionSubtitle, { color: colors.subtext }]}>
                  {t('soundType')}
                </Text>
                
                <View style={styles.soundOptionsList}>
                  {soundOptions.map((option) => {
                    const isSelected = selectedSound === option.id;
                    return (
                      <TouchableOpacity
                        key={option.id}
                        style={[
                          styles.soundCard,
                          {
                            backgroundColor: colors.card,
                            borderColor: isSelected ? '#4A90D9' : colors.border,
                          },
                        ]}
                        onPress={() => handleSelectSound(option.id)}
                        activeOpacity={0.8}
                      >
                        <MaterialCommunityIcons
                          name={option.icon as any}
                          size={22}
                          color={isSelected ? '#4A90D9' : colors.subtext}
                        />
                        <Text
                          style={[
                            styles.soundCardLabel,
                            {
                              color: colors.text,
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {option.label}
                        </Text>
                        {isSelected && (
                          <MaterialCommunityIcons name="check-circle" size={18} color="#4A90D9" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Backup & Restore Section */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sectionSubtitle, { color: colors.subtext }]}>
                {language === 'en' ? 'Backup & Restore' : 'Yedekleme ve Geri Yükleme'}
              </Text>
              <View style={styles.backupButtonsRow}>
                <TouchableOpacity
                  style={[styles.backupButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={handleExport}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name="upload" size={20} color="#4A90D9" />
                  <Text style={[styles.backupButtonText, { color: colors.text }]}>{t('exportData')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.backupButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={handleImport}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name="download" size={20} color="#2ECC71" />
                  <Text style={[styles.backupButtonText, { color: colors.text }]}>{t('importData')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* CSV Export Section */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sectionSubtitle, { color: colors.subtext }]}>
                {t('exportCSV')}
              </Text>
              <TouchableOpacity
                style={[styles.backupButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={handleExportCSV}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="file-delimited-outline" size={20} color="#E67E22" />
                <Text style={[styles.backupButtonText, { color: colors.text }]}>{t('exportCSVAll')}</Text>
              </TouchableOpacity>
            </View>

            {/* Widget Ayarları */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sectionSubtitle, { color: colors.subtext }]}>
                {language === 'tr' ? 'Widget Teması' : language === 'de' ? 'Widget-Design' : language === 'es' ? 'Tema del Widget' : language === 'ar' ? 'سمة الوجت' : 'Widget Theme'}
              </Text>
              <View style={styles.themeSelector}>
                {(['light', 'dark', 'gradient'] as const).map((t) => {
                  const isSelected = widgetTheme === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[
                        styles.themeOption,
                        {
                          width: '31%',
                          backgroundColor: isSelected ? '#4A90D9' : colors.card,
                          borderColor: isSelected ? '#4A90D9' : colors.border,
                        },
                      ]}
                      onPress={() => handleUpdateWidgetTheme(t)}
                    >
                      <Text
                        style={[
                          styles.themeOptionText,
                          { color: isSelected ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {t === 'light' ? (language === 'tr' ? 'Açık' : language === 'de' ? 'Hell' : language === 'es' ? 'Claro' : language === 'ar' ? 'فاتح' : 'Light') :
                         t === 'dark' ? (language === 'tr' ? 'Koyu' : language === 'de' ? 'Dunkel' : language === 'es' ? 'Oscuro' : language === 'ar' ? 'داكن' : 'Dark') :
                         (language === 'tr' ? 'Renkli' : language === 'de' ? 'Zählerfarbe' : language === 'es' ? 'Color Contador' : language === 'ar' ? 'لون العداد' : 'Counter Color')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.sectionSubtitle, { color: colors.subtext, marginTop: 14 }]}>
                {language === 'tr' ? 'Widget Boyutu' : language === 'de' ? 'Widget-Größe' : language === 'es' ? 'Tamaño del Widget' : language === 'ar' ? 'حجم الوجت' : 'Widget Size'}
              </Text>
              <View style={styles.themeSelector}>
                {(['small', 'medium', 'wide'] as const).map((s) => {
                  const isSelected = widgetSize === s;
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[
                        styles.themeOption,
                        {
                          width: '31%',
                          backgroundColor: isSelected ? '#4A90D9' : colors.card,
                          borderColor: isSelected ? '#4A90D9' : colors.border,
                        },
                      ]}
                      onPress={() => handleUpdateWidgetSize(s)}
                    >
                      <Text
                        style={[
                          styles.themeOptionText,
                          { color: isSelected ? '#FFFFFF' : colors.text },
                        ]}
                      >
                        {s === 'small' ? (language === 'tr' ? 'Küçük' : language === 'de' ? 'Klein' : language === 'es' ? 'Pequeño' : language === 'ar' ? 'صغير' : 'Small') :
                         s === 'medium' ? (language === 'tr' ? 'Orta' : language === 'de' ? 'Mittel' : language === 'es' ? 'Mediano' : language === 'ar' ? 'متوسط' : 'Medium') :
                         (language === 'tr' ? 'Geniş' : language === 'de' ? 'Breit' : language === 'es' ? 'Grande' : language === 'ar' ? 'عريض' : 'Wide')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Uygulama Kilidi */}
            <View style={[styles.section, { borderBottomColor: colors.border }]}>
              <View style={styles.row}>
                <View style={styles.iconLabelGroup}>
                  <MaterialCommunityIcons
                    name="shield-lock-outline"
                    size={24}
                    color="#4A90D9"
                  />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t('appLock')}
                  </Text>
                </View>
                <Switch
                  value={appLockEnabled}
                  onValueChange={handleToggleAppLock}
                  trackColor={{ false: colors.border, true: 'rgba(74, 144, 217, 0.4)' }}
                  thumbColor={appLockEnabled ? '#4A90D9' : '#f4f3f4'}
                />
              </View>

              {appLockEnabled && !showPinSetup && (
                <Text style={[styles.appLockHint, { color: colors.subtext, marginTop: 8 }]}>
                  💡 {t('unlockWithBiometric') || 'Unlock with Biometrics'}
                </Text>
              )}

              {showPinSetup && (
                <View style={[styles.pinSetupContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.pinSetupTitle, { color: colors.text }]}>
                    {t('setPIN')}
                  </Text>
                  
                  <View style={styles.pinInputRow}>
                    <View style={styles.pinInputCol}>
                      <Text style={[styles.pinInputLabel, { color: colors.subtext }]}>{t('appLock')}</Text>
                      <TextInput
                        style={[styles.pinTextInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                        value={pinInput}
                        onChangeText={setPinInput}
                        keyboardType="numeric"
                        secureTextEntry
                        maxLength={4}
                        placeholder="••••"
                        placeholderTextColor={colors.subtext}
                      />
                    </View>
                    
                    <View style={styles.pinInputCol}>
                      <Text style={[styles.pinInputLabel, { color: colors.subtext }]}>{t('confirmPIN')}</Text>
                      <TextInput
                        style={[styles.pinTextInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                        value={pinConfirm}
                        onChangeText={setPinConfirm}
                        keyboardType="numeric"
                        secureTextEntry
                        maxLength={4}
                        placeholder="••••"
                        placeholderTextColor={colors.subtext}
                      />
                    </View>
                  </View>
                  
                  <View style={styles.pinSetupButtonsRow}>
                    <TouchableOpacity
                      style={[styles.pinSetupButton, { backgroundColor: 'transparent', borderColor: colors.border }]}
                      onPress={() => {
                        setShowPinSetup(false);
                        setPinInput('');
                        setPinConfirm('');
                      }}
                    >
                      <Text style={[styles.pinSetupButtonText, { color: colors.subtext }]}>
                        {t('cancel')}
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.pinSetupButton, { backgroundColor: '#4A90D9', borderColor: '#4A90D9' }]}
                      onPress={handleSavePin}
                    >
                      <Text style={[styles.pinSetupButtonText, { color: '#FFFFFF' }]}>
                        {t('save')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Kapat Butonu */}
          <TouchableOpacity
            style={[styles.closeModalButton, { backgroundColor: '#4A90D9' }]}
            onPress={onClose}
          >
            <Text style={styles.closeModalButtonText}>{t('close')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContainer: {
    width: SCREEN_WIDTH - 40,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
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
  section: {
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  sectionSubtitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  langSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  langOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  langOptionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  soundOptionsList: {
    gap: 8,
    marginTop: 4,
  },
  soundCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  soundCardLabel: {
    flex: 1,
    fontSize: 14,
  },
  closeModalButton: {
    marginTop: 20,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeModalButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  themeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  themeOption: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  themeOptionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  backupButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  backupButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  backupButtonText: {
    fontSize: 12,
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
  daySelectorRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
    marginBottom: 8,
  },
  dayOptionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOptionChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  appLockHint: {
    fontSize: 12,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  pinSetupContainer: {
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  pinSetupTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  pinInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  pinInputCol: {
    flex: 1,
  },
  pinInputLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  pinTextInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 4,
  },
  pinSetupButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  pinSetupButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinSetupButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
