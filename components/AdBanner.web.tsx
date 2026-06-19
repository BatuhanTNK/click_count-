import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

export default function AdBanner() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.adPlaceholder, { backgroundColor: colors.border }]}>
      <Text style={[styles.adPlaceholderText, { color: colors.subtext }]}>
        {t('adPlaceholder')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  adPlaceholder: {
    height: 60,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adPlaceholderText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
