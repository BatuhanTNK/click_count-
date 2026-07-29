import React, { useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Dimensions,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Counter } from '../types';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import { exportCounterToCSV } from '../utils/csvExporter';
import { goalProgressPercent, hasValidGoal } from '../utils/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  counter: Counter;
}

export default function ShareModal({ visible, onClose, counter }: ShareModalProps) {
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const viewShotRef = useRef<ViewShot>(null);

  const handleShare = async () => {
    try {
      if (viewShotRef.current && viewShotRef.current.capture) {
        const uri = await viewShotRef.current.capture();
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: `${counter.name} - Click & Count`,
            UTI: 'public.png',
          });
        }
      }
    } catch (error) {
      console.error('Failed to capture and share counter:', error);
    }
  };

  const handleExportCSV = async () => {
    const success = await exportCounterToCSV(counter);
    if (success) {
      Alert.alert(t('settings'), t('exportCSVSuccess'));
    }
  };

  const progressPercent = hasValidGoal(counter.targetGoal)
    ? goalProgressPercent(counter.value, counter.targetGoal)
    : 0;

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
            <Text style={[styles.title, { color: colors.text }]}>
              {language === 'tr' ? 'Paylaş' : 'Share'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Card Preview Container */}
          <View style={styles.previewContainer}>
            <ViewShot
              ref={viewShotRef}
              options={{ format: 'png', quality: 0.95 }}
              style={[styles.card, { backgroundColor: counter.color }]}
            >
              {/* Top Watermark */}
              <View style={styles.cardHeader}>
                <MaterialCommunityIcons name="gesture-tap" size={22} color="#FFFFFF" />
                <Text style={styles.cardBrand}>Click & Count</Text>
              </View>

              {/* Icon */}
              <View style={styles.cardIconBadge}>
                <MaterialCommunityIcons name={counter.icon as any} size={48} color={counter.color} />
              </View>

              {/* Counter Details */}
              <Text style={styles.cardCounterName} numberOfLines={1}>
                {counter.name}
              </Text>
              <Text style={styles.cardValue}>
                {counter.value}
              </Text>
              <Text style={styles.cardLabel}>{t('clicks').toUpperCase()}</Text>

              {/* Goals or Streak info inside card */}
              {counter.streak > 0 || hasValidGoal(counter.targetGoal) ? (
                <View style={styles.cardMetricsRow}>
                  {counter.streak > 0 && (
                    <View style={styles.cardMetric}>
                      <Text style={styles.cardMetricVal}>🔥 {counter.streak}</Text>
                      <Text style={styles.cardMetricLbl}>{t('streak').toUpperCase()}</Text>
                    </View>
                  )}
                  {hasValidGoal(counter.targetGoal) && (
                    <View style={styles.cardMetric}>
                      <Text style={styles.cardMetricVal}>{progressPercent}%</Text>
                      <Text style={styles.cardMetricLbl}>{t('dailyGoal').toUpperCase()}</Text>
                    </View>
                  )}
                </View>
              ) : null}

              {/* Footer text */}
              <View style={styles.cardFooter}>
                <Text style={styles.cardFooterText}>
                  {language === 'tr' ? 'Tıklayarak alışkanlıklarını takip et' : 'Tap to track your habits'}
                </Text>
              </View>
            </ViewShot>
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#4A90D9' }]}
              onPress={handleShare}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="share-variant" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>
                {language === 'tr' ? 'Görsel Olarak Paylaş' : 'Share as Image'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#E67E22', marginTop: 12 }]}
              onPress={handleExportCSV}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="file-delimited-outline" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>
                {t('csvExportSingle')}
              </Text>
            </TouchableOpacity>
          </View>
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
  previewContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  card: {
    width: SCREEN_WIDTH - 88,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    aspectRatio: 0.8, // Beautiful card ratio
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
  },
  cardBrand: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardIconBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  cardCounterName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
    width: '100%',
  },
  cardValue: {
    color: '#FFFFFF',
    fontSize: 56,
    fontWeight: '900',
    lineHeight: 62,
  },
  cardLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 20,
  },
  cardMetricsRow: {
    flexDirection: 'row',
    gap: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 16,
  },
  cardMetric: {
    alignItems: 'center',
  },
  cardMetricVal: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  cardMetricLbl: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  cardFooter: {
    position: 'absolute',
    bottom: 20,
  },
  cardFooterText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  actions: {
    width: '100%',
  },
  actionButton: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
