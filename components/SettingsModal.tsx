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
} from 'react-native';
import { exportData, importData } from '../utils/backupManager';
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
  
  const soundEnabled = useCounterStore((s) => s.soundEnabled);
  const selectedSound = useCounterStore((s) => s.selectedSound);
  const setSoundEnabled = useCounterStore((s) => s.setSoundEnabled);
  const setSelectedSound = useCounterStore((s) => s.setSelectedSound);
  
  const themePreference = useCounterStore((s) => s.themePreference);
  const setThemePreference = useCounterStore((s) => s.setThemePreference);

  const hapticsEnabled = useCounterStore((s) => s.hapticsEnabled);
  const setHapticsEnabled = useCounterStore((s) => s.setHapticsEnabled);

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
        
        <View style={[styles.modalContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{t('settings')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Dil Seçeneği */}
          <View style={[styles.section, { borderBottomColor: colors.border }]}>
            <View style={styles.row}>
              <View style={styles.iconLabelGroup}>
                <MaterialCommunityIcons name="translate" size={24} color="#4A90D9" />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {language === 'en' ? 'Language' : 'Dil'}
                </Text>
              </View>
              <View style={styles.langSelector}>
                <TouchableOpacity
                  style={[
                    styles.langOption,
                    language === 'tr' && { backgroundColor: '#4A90D9' },
                    language !== 'tr' && { backgroundColor: colors.card },
                  ]}
                  onPress={() => setLanguage('tr')}
                >
                  <Text style={[styles.langOptionText, { color: language === 'tr' ? '#FFFFFF' : colors.text }]}>TR</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.langOption,
                    language === 'en' && { backgroundColor: '#4A90D9' },
                    language !== 'en' && { backgroundColor: colors.card },
                  ]}
                  onPress={() => setLanguage('en')}
                >
                  <Text style={[styles.langOptionText, { color: language === 'en' ? '#FFFFFF' : colors.text }]}>EN</Text>
                </TouchableOpacity>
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
});
