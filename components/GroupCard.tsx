import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInRight,
} from 'react-native-reanimated';
import { CounterGroup } from '../types';
import { useCounterStore } from '../store/counterStore';
import { useGroupStore } from '../store/groupStore';
import { useTheme } from '../hooks/useTheme';
import { useHaptics } from '../hooks/useHaptics';
import { useTranslation } from '../hooks/useTranslation';

interface GroupCardProps {
  group: CounterGroup;
  index: number;
  isSelected: boolean;
  onPress: () => void;
  onEdit: () => void;
}

export default function GroupCard({ group, index, isSelected, onPress, onEdit }: GroupCardProps) {
  const { colors } = useTheme();
  const { triggerHaptic } = useHaptics();
  const { t } = useTranslation();
  const removeGroup = useGroupStore((s) => s.removeGroup);
  const counters = useCounterStore((s) => s.counters);

  const cardScale = useSharedValue(1);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const groupCounters = counters.filter((c) => group.counterIds.includes(c.id));
  const totalClicks = groupCounters.reduce((sum, c) => sum + c.value, 0);

  const handleLongPress = useCallback(() => {
    triggerHaptic();
    Alert.alert(group.name, t('whatToDo') || 'What would you like to do?', [
      {
        text: t('editCounter') || 'Edit',
        onPress: onEdit,
      },
      {
        text: t('delete') || 'Delete',
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            t('deleteGroup') || 'Delete Group',
            t('deleteGroupConfirm', { name: group.name }) || `Are you sure you want to delete the group "${group.name}"?`,
            [
              { text: t('cancel') || 'Cancel', style: 'cancel' },
              {
                text: t('delete') || 'Delete',
                style: 'destructive',
                onPress: () => removeGroup(group.id),
              },
            ]
          );
        },
      },
      { text: t('cancel') || 'Cancel', style: 'cancel' },
    ]);
  }, [group, removeGroup, t, onEdit, triggerHaptic]);

  const handlePressIn = useCallback(() => {
    cardScale.value = withSpring(0.95, { damping: 15, stiffness: 300 });
  }, [cardScale]);

  const handlePressOut = useCallback(() => {
    cardScale.value = withSpring(1, { damping: 15, stiffness: 300 });
  }, [cardScale]);

  const handleTap = useCallback(() => {
    triggerHaptic();
    onPress();
  }, [onPress, triggerHaptic]);

  return (
    <Animated.View
      entering={FadeInRight.delay(index * 50).duration(300)}
      style={cardAnimatedStyle}
    >
      <TouchableOpacity
        style={[
          styles.card,
          {
            backgroundColor: isSelected ? group.color : colors.card,
            borderColor: isSelected ? group.color : colors.border,
          },
        ]}
        onPress={handleTap}
        onLongPress={handleLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        delayLongPress={500}
      >
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.25)' : group.color + '15',
            },
          ]}
        >
          <MaterialCommunityIcons
            name={group.icon as keyof typeof MaterialCommunityIcons.glyphMap}
            size={18}
            color={isSelected ? '#FFFFFF' : group.color}
          />
        </View>
        <View style={styles.textContainer}>
          <Text
            style={[
              styles.name,
              { color: isSelected ? '#FFFFFF' : colors.text },
            ]}
            numberOfLines={1}
          >
            {group.name}
          </Text>
          <Text
            style={[
              styles.info,
              { color: isSelected ? 'rgba(255, 255, 255, 0.8)' : colors.subtext },
            ]}
          >
            {groupCounters.length} {t('activeCounters') || 'counters'} • {totalClicks} {t('clicks') || 'clicks'}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    marginRight: 10,
    minWidth: 160,
    maxWidth: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
  },
  info: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2,
  },
});
