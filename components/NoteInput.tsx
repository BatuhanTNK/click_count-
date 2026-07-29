import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Pressable,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface NoteInputProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (note: string) => void;
  initialValue?: string;
  themeColor?: string;
}

export default function NoteInput({
  visible,
  onClose,
  onSubmit,
  initialValue = '',
  themeColor = '#4A90D9',
}: NoteInputProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [note, setNote] = useState(initialValue);

  useEffect(() => {
    if (visible) {
      setNote(initialValue);
    }
  }, [visible, initialValue]);

  const handleSubmit = () => {
    onSubmit(note.trim());
    setNote('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.header}>
            <MaterialCommunityIcons name="note-text-outline" size={24} color={themeColor} />
            <Text style={[styles.title, { color: colors.text }]}>{t('addNote')}</Text>
          </View>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.background,
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
            placeholder={t('notePlaceholder')}
            placeholderTextColor={colors.subtext}
            value={note}
            onChangeText={(text) => setNote(text.slice(0, 100))}
            maxLength={100}
            multiline
            autoFocus
          />

          <View style={styles.footerRow}>
            <Text style={[styles.charCount, { color: colors.subtext }]}>{note.length}/100</Text>
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                style={[styles.btn, styles.cancelBtn, { borderColor: colors.border }]}
                onPress={onClose}
              >
                <Text style={[styles.btnText, { color: colors.subtext }]}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.submitBtn, { backgroundColor: themeColor }]}
                onPress={handleSubmit}
              >
                <Text style={[styles.btnText, styles.submitText]}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  card: {
    width: SCREEN_WIDTH - 40,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  input: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    height: 90,
    textAlignVertical: 'top',
    fontWeight: '500',
    marginBottom: 16,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtn: {
    borderWidth: 1.5,
  },
  submitBtn: {
    minWidth: 80,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  submitText: {
    color: '#FFFFFF',
  },
});
