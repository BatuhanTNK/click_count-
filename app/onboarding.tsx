import * as React from 'react';
import { useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import { saveOnboardingSeen } from '../utils/storage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SlideItem {
  id: string;
  titleKey: 'onboardingTitle1' | 'onboardingTitle2' | 'onboardingTitle3';
  descKey: 'onboardingDesc1' | 'onboardingDesc2' | 'onboardingDesc3';
  icon: string;
  iconColor: string;
  bgColor: string;
}

export default function OnboardingScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList<SlideItem>>(null);

  const slides: SlideItem[] = [
    {
      id: '1',
      titleKey: 'onboardingTitle1',
      descKey: 'onboardingDesc1',
      icon: 'plus-box-multiple-outline',
      iconColor: '#4A90D9',
      bgColor: 'rgba(74, 144, 217, 0.1)',
    },
    {
      id: '2',
      titleKey: 'onboardingTitle2',
      descKey: 'onboardingDesc2',
      icon: 'gesture-tap',
      iconColor: '#2ECC71',
      bgColor: 'rgba(46, 204, 113, 0.1)',
    },
    {
      id: '3',
      titleKey: 'onboardingTitle3',
      descKey: 'onboardingDesc3',
      icon: 'trophy-outline',
      iconColor: '#F39C12',
      bgColor: 'rgba(243, 156, 18, 0.1)',
    },
  ];

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffset / SCREEN_WIDTH);
    setCurrentIndex(index);
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = async () => {
    await saveOnboardingSeen(true);
    router.replace('/');
  };

  const renderSlide = ({ item }: { item: SlideItem }) => {
    return (
      <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
        <View style={[styles.iconContainer, { backgroundColor: item.bgColor }]}>
          <MaterialCommunityIcons name={item.icon as any} size={100} color={item.iconColor} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{t(item.titleKey)}</Text>
        <Text style={[styles.description, { color: colors.subtext }]}>{t(item.descKey)}</Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Skip Button */}
      {currentIndex < slides.length - 1 && (
        <TouchableOpacity
          style={[styles.skipButton, { top: insets.top + 16 }]}
          onPress={handleSkip}
          activeOpacity={0.7}
        >
          <Text style={[styles.skipText, { color: colors.subtext }]}>{t('skip')}</Text>
        </TouchableOpacity>
      )}

      {/* Slide List */}
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        bounces={false}
      />

      {/* Footer Area */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
        {/* Pagination Dots */}
        <View style={styles.indicatorContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor: index === currentIndex ? colors.text : colors.border,
                  width: index === currentIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={[
            styles.actionButton,
            {
              backgroundColor: currentIndex === slides.length - 1 ? '#4A90D9' : colors.card,
              borderColor: colors.border,
              borderWidth: currentIndex === slides.length - 1 ? 0 : 1.5,
            },
          ]}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.actionButtonText,
              {
                color: currentIndex === slides.length - 1 ? '#FFFFFF' : colors.text,
              },
            ]}
          >
            {currentIndex === slides.length - 1 ? t('getStarted') : t('next')}
          </Text>
          {currentIndex < slides.length - 1 && (
            <MaterialCommunityIcons name="arrow-right" size={20} color={colors.text} style={styles.arrowIcon} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skipButton: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
    padding: 8,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    width: 200,
    height: 200,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  indicatorContainer: {
    flexDirection: 'row',
    height: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  actionButton: {
    width: '100%',
    height: 56,
    borderRadius: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  arrowIcon: {
    marginLeft: 6,
  },
});
