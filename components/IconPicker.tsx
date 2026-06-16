import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COUNTER_ICONS } from '../utils/constants';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

interface IconPickerProps {
  selectedIcon: string;
  selectedColor: string;
  onSelectIcon: (icon: string) => void;
}

export default function IconPicker({
  selectedIcon,
  selectedColor,
  onSelectIcon,
}: IconPickerProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('selectIcon')}</Text>
      <View style={styles.grid}>
        {COUNTER_ICONS.map((icon) => {
          const isSelected = icon === selectedIcon;
          return (
            <TouchableOpacity
              key={icon}
              style={[
                styles.iconCell,
                {
                  backgroundColor: isSelected
                    ? selectedColor + '20'
                    : colors.card,
                  borderColor: isSelected ? selectedColor : colors.border,
                },
              ]}
              onPress={() => onSelectIcon(icon)}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name={icon as keyof typeof MaterialCommunityIcons.glyphMap}
                size={28}
                color={isSelected ? selectedColor : colors.subtext}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#999',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  iconCell: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
});
