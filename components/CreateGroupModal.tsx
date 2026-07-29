import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Pressable,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCounterStore } from '../store/counterStore';
import { useGroupStore } from '../store/groupStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import { COUNTER_COLORS } from '../utils/constants';
import IconPicker from './IconPicker';

interface CreateGroupModalProps {
  visible: boolean;
  onClose: () => void;
  groupId?: string; // If provided, we are editing this group
}

export default function CreateGroupModal({ visible, onClose, groupId }: CreateGroupModalProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const counters = useCounterStore((s) => s.counters);
  const { groups, addGroup, updateGroup } = useGroupStore();

  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COUNTER_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState('folder');
  const [selectedCounterIds, setSelectedCounterIds] = useState<string[]>([]);

  const groupToEdit = groups.find((g) => g.id === groupId);

  useEffect(() => {
    if (visible) {
      if (groupToEdit) {
        setName(groupToEdit.name);
        setSelectedColor(groupToEdit.color);
        setSelectedIcon(groupToEdit.icon);
        setSelectedCounterIds(groupToEdit.counterIds);
      } else {
        setName('');
        setSelectedColor(COUNTER_COLORS[0]);
        setSelectedIcon('folder');
        setSelectedCounterIds([]);
      }
    }
  }, [visible, groupId, groupToEdit]);

  const handleSave = () => {
    if (name.trim().length === 0) return;

    if (groupToEdit) {
      updateGroup(groupToEdit.id, {
        name: name.trim(),
        color: selectedColor,
        icon: selectedIcon,
        counterIds: selectedCounterIds,
      });
    } else {
      addGroup({
        name: name.trim(),
        color: selectedColor,
        icon: selectedIcon,
        counterIds: selectedCounterIds,
      });
    }
    onClose();
  };

  const toggleCounterSelection = (id: string) => {
    setSelectedCounterIds((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.modalContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              {groupToEdit ? t('editCounter') || 'Edit Group' : t('createGroup') || 'Create Group'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollArea}>
            {/* Group Name */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('groupName') || 'Group Name'}</Text>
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
                placeholder={t('groupPlaceholder') || 'Give your group a name...'}
                placeholderTextColor={colors.subtext}
                maxLength={25}
              />
            </View>

            {/* Colors */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('selectColor')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorRow}>
                {COUNTER_COLORS.map((col) => {
                  const isSelected = col === selectedColor;
                  return (
                    <TouchableOpacity
                      key={col}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: col },
                        isSelected && { borderColor: colors.text, borderWidth: 2 },
                      ]}
                      onPress={() => setSelectedColor(col)}
                      activeOpacity={0.7}
                    />
                  );
                })}
              </ScrollView>
            </View>

            {/* Icons */}
            <View style={styles.section}>
              <IconPicker
                selectedIcon={selectedIcon}
                selectedColor={selectedColor}
                onSelectIcon={setSelectedIcon}
              />
            </View>

            {/* Counters Selection */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.subtext }]}>{t('selectCounters') || 'Select Counters'}</Text>
              {counters.length === 0 ? (
                <Text style={[styles.noCountersText, { color: colors.subtext }]}>
                  {t('noCounterTitle') || 'No counters yet'}
                </Text>
              ) : (
                <View style={styles.countersGrid}>
                  {counters.map((c) => {
                    const isSelected = selectedCounterIds.includes(c.id);
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[
                          styles.counterSelectCard,
                          {
                            backgroundColor: colors.card,
                            borderColor: isSelected ? selectedColor : colors.border,
                          },
                        ]}
                        onPress={() => toggleCounterSelection(c.id)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.counterIconCircle, { backgroundColor: c.color + '15' }]}>
                          <MaterialCommunityIcons name={c.icon as any} size={18} color={c.color} />
                        </View>
                        <Text style={[styles.counterNameText, { color: colors.text }]} numberOfLines={1}>
                          {c.name}
                        </Text>
                        <View
                          style={[
                            styles.checkbox,
                            {
                              borderColor: isSelected ? selectedColor : colors.border,
                              backgroundColor: isSelected ? selectedColor : 'transparent',
                            },
                          ]}
                        >
                          {isSelected && <MaterialCommunityIcons name="check" size={12} color="#FFFFFF" />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: selectedColor }]}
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
    maxHeight: 450,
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
  colorRow: {
    gap: 10,
    paddingVertical: 4,
  },
  colorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  noCountersText: {
    fontSize: 14,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  countersGrid: {
    gap: 8,
  },
  counterSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 10,
  },
  counterIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterNameText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    justifyContent: 'center',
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
});
