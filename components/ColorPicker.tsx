import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COUNTER_COLORS, GRADIENT_PRESETS } from '../utils/constants';
import { useTranslation } from '../hooks/useTranslation';
import { useTheme } from '../hooks/useTheme';

interface ColorPickerProps {
  backgroundType: 'color' | 'gradient';
  selectedColor: string;
  selectedGradientColors?: string[];
  onSelectBackground: (type: 'color' | 'gradient', value: string | string[]) => void;
}

export default function ColorPicker({
  backgroundType,
  selectedColor,
  selectedGradientColors,
  onSelectBackground,
}: ColorPickerProps) {
  const { t, language } = useTranslation();
  const { colors, isDark } = useTheme();

  const tabFlatLabel = language === 'tr' ? 'Düz Renk' : 'Solid Color';
  const tabGradientLabel = language === 'tr' ? 'Gradyan' : 'Gradient';

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.subtext }]}>{t('selectColor')}</Text>

      {/* Sekme Seçici (Tab Selector) */}
      <View style={[styles.tabContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }]}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            backgroundType === 'color' && [styles.activeTabButton, { backgroundColor: colors.card }],
          ]}
          onPress={() => onSelectBackground('color', selectedColor)}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, { color: backgroundType === 'color' ? colors.text : colors.subtext }]}>
            {tabFlatLabel}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            backgroundType === 'gradient' && [styles.activeTabButton, { backgroundColor: colors.card }],
          ]}
          onPress={() => onSelectBackground('gradient', selectedGradientColors || GRADIENT_PRESETS[0].colors)}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, { color: backgroundType === 'gradient' ? colors.text : colors.subtext }]}>
            {tabGradientLabel}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {backgroundType === 'color' ? (
          // Düz Renkler Listesi
          COUNTER_COLORS.map((color) => {
            const isSelected = color === selectedColor;
            return (
              <TouchableOpacity
                key={color}
                style={[
                  styles.colorCircle,
                  { backgroundColor: color },
                  isSelected && styles.selectedCircle,
                  isSelected && { borderColor: '#FFFFFF' },
                ]}
                onPress={() => onSelectBackground('color', color)}
                activeOpacity={0.7}
              >
                {isSelected && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            );
          })
        ) : (
          // Gradyanlar Listesi
          GRADIENT_PRESETS.map((preset) => {
            const isSelected = selectedGradientColors && 
              selectedGradientColors[0] === preset.colors[0] && 
              selectedGradientColors[1] === preset.colors[1];
            return (
              <TouchableOpacity
                key={preset.id}
                style={[
                  styles.colorCircle,
                  isSelected && styles.selectedCircle,
                  isSelected && { borderColor: '#FFFFFF' },
                ]}
                onPress={() => onSelectBackground('gradient', preset.colors)}
                activeOpacity={0.7}
              >
                <LinearGradient
                  colors={preset.colors as [string, string]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.gradientFill}
                />
                {isSelected && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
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
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    marginBottom: 16,
    width: '100%',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTabButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 4,
  },
  colorCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  selectedCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    transform: [{ scale: 1.05 }],
  },
  gradientFill: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
