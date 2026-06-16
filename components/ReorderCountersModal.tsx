import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Dimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Counter } from '../types';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

interface ReorderCountersModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function ReorderCountersModal({ visible, onClose }: ReorderCountersModalProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const counters = useCounterStore((s) => s.counters);
  const reorderCounters = useCounterStore((s) => s.reorderCounters);

  const [localCounters, setLocalCounters] = useState<Counter[]>([]);

  // Sync state when counters change or modal becomes visible
  useEffect(() => {
    if (visible) {
      setLocalCounters([...counters]);
    }
  }, [visible, counters]);

  const moveUp = (index: number) => {
    if (index === 0) return;
    const newList = [...localCounters];
    const temp = newList[index];
    newList[index] = newList[index - 1];
    newList[index - 1] = temp;
    setLocalCounters(newList);
  };

  const moveDown = (index: number) => {
    if (index === localCounters.length - 1) return;
    const newList = [...localCounters];
    const temp = newList[index];
    newList[index] = newList[index + 1];
    newList[index + 1] = temp;
    setLocalCounters(newList);
  };

  const handleSave = () => {
    reorderCounters(localCounters);
    onClose();
  };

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
            <Text style={[styles.title, { color: colors.text }]}>{t('reorderCounters')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* List Area */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
          >
            {localCounters.map((item, index) => (
              <Animated.View
                key={item.id}
                layout={LinearTransition.springify().damping(20).stiffness(150)}
                style={[
                  styles.itemRow,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                {/* Left: Color & Icon & Name */}
                <View style={styles.itemLeft}>
                  <View style={[styles.colorBadge, { backgroundColor: item.color }]}>
                    <MaterialCommunityIcons name={item.icon as any} size={18} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.itemText, { color: colors.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                </View>

                {/* Right: Up & Down Arrows */}
                <View style={styles.controls}>
                  <TouchableOpacity
                    style={[
                      styles.controlButton,
                      index === 0 && styles.disabledButton,
                    ]}
                    onPress={() => moveUp(index)}
                    disabled={index === 0}
                  >
                    <MaterialCommunityIcons
                      name="arrow-up"
                      size={20}
                      color={index === 0 ? colors.border : colors.text}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.controlButton,
                      index === localCounters.length - 1 && styles.disabledButton,
                    ]}
                    onPress={() => moveDown(index)}
                    disabled={index === localCounters.length - 1}
                  >
                    <MaterialCommunityIcons
                      name="arrow-down"
                      size={20}
                      color={index === localCounters.length - 1 ? colors.border : colors.text}
                    />
                  </TouchableOpacity>
                </View>
              </Animated.View>
            ))}
          </ScrollView>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: '#4A90D9' }]}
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
    maxHeight: '75%',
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
    maxHeight: 320,
    marginBottom: 16,
  },
  scrollContent: {
    gap: 8,
    paddingBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  colorBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemText: {
    fontSize: 16,
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    gap: 6,
  },
  controlButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
  },
  disabledButton: {
    opacity: 0.4,
  },
  saveButton: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
