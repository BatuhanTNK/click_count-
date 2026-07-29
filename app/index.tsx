import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import CounterCard from '../components/CounterCard';
import EmptyState from '../components/EmptyState';
import SettingsModal from '../components/SettingsModal';
import StatsPanel from '../components/StatsPanel';
import DailyChallengeCard from '../components/DailyChallengeCard';
import ReorderCountersModal from '../components/ReorderCountersModal';
import { Counter } from '../types';
import { loadOnboardingSeen } from '../utils/storage';
import AdBanner from '../components/AdBanner';
import { CATEGORIES } from '../utils/constants';
import { useGroupStore } from '../store/groupStore';
import GroupCard from '../components/GroupCard';
import CreateGroupModal from '../components/CreateGroupModal';

export default function HomeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const counters = useCounterStore((s) => s.counters);
  const isLoading = useCounterStore((s) => s.isLoading);
  const [settingsVisible, setSettingsVisible] = React.useState(false);
  const [reorderVisible, setReorderVisible] = React.useState(false);
  const [checkingOnboarding, setCheckingOnboarding] = React.useState(true);
  const [selectedFilterCategoryId, setSelectedFilterCategoryId] = React.useState('all');
  const [selectedTag, setSelectedTag] = React.useState<string | null>(null);
  
  // Group states
  const [selectedGroupId, setSelectedGroupId] = React.useState<string | null>(null);
  const [createGroupVisible, setCreateGroupVisible] = React.useState(false);
  const [editingGroupId, setEditingGroupId] = React.useState<string | undefined>(undefined);

  const loadGroups = useGroupStore((s) => s.loadGroups);
  const groups = useGroupStore((s) => s.groups);

  React.useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const allTags = React.useMemo(() => {
    const tagsSet = new Set<string>();
    counters.forEach((c) => {
      c.tags?.forEach((t) => tagsSet.add(t));
    });
    return Array.from(tagsSet);
  }, [counters]);

  const filteredCounters = React.useMemo(() => {
    let filtered = counters;
    if (selectedFilterCategoryId !== 'all') {
      filtered = filtered.filter(
        (c) => c.categoryId === selectedFilterCategoryId || (!c.categoryId && selectedFilterCategoryId === 'uncategorized')
      );
    }
    if (selectedTag) {
      filtered = filtered.filter((c) => c.tags?.includes(selectedTag));
    }
    if (selectedGroupId) {
      const activeGroup = groups.find((g) => g.id === selectedGroupId);
      if (activeGroup) {
        filtered = filtered.filter((c) => activeGroup.counterIds.includes(c.id));
      }
    }
    return filtered;
  }, [counters, selectedFilterCategoryId, selectedTag, selectedGroupId, groups]);

  React.useEffect(() => {
    if (!isLoading) {
      loadOnboardingSeen().then((seen) => {
        if (!seen) {
          router.replace('/onboarding');
        } else {
          setCheckingOnboarding(false);
        }
      });
    }
  }, [isLoading, router]);

  const renderItem = ({ item, index }: { item: Counter; index: number }) => (
    <CounterCard counter={item} index={index} />
  );

  if (isLoading || checkingOnboarding) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  const renderFooter = () => {
    return <AdBanner />;
  };

  const renderEmptyCategoryState = () => (
    <View style={styles.emptyCategoryContainer}>
      <MaterialCommunityIcons name="tag-remove-outline" size={48} color={colors.subtext} style={{ opacity: 0.6 }} />
      <Text style={[styles.emptyCategoryText, { color: colors.subtext }]}>
        {t('noCountersInCategory')}
      </Text>
    </View>
  );

  const renderCategoryFilter = () => {
    const allTab = { id: 'all', nameKey: 'categoryAll', icon: 'apps', color: '#4A90D9' };
    const tabs = [allTab, ...CATEGORIES];

    return (
      <View style={styles.filterSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {tabs.map((tab) => {
            const isSelected = tab.id === selectedFilterCategoryId;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.filterTab,
                  {
                    backgroundColor: isSelected ? tab.color : colors.card,
                    borderColor: isSelected ? tab.color : colors.border,
                  },
                ]}
                onPress={() => setSelectedFilterCategoryId(tab.id)}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name={tab.icon as any}
                  size={16}
                  color={isSelected ? '#FFFFFF' : tab.color}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.filterTabText,
                    { color: isSelected ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {t(tab.nameKey as any)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  const renderTagFilter = () => {
    if (allTags.length === 0) return null;

    return (
      <View style={[styles.filterSection, { marginTop: -8, marginBottom: 16 }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {allTags.map((tag) => {
            const isSelected = selectedTag === tag;
            return (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.filterTab,
                  {
                    backgroundColor: isSelected ? '#4A90D9' : colors.card,
                    borderColor: isSelected ? '#4A90D9' : colors.border,
                  },
                ]}
                onPress={() => setSelectedTag(isSelected ? null : tag)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    { color: isSelected ? '#FFFFFF' : colors.text },
                  ]}
                >
                  #{tag}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  const renderGroupsSection = () => {
    return (
      <View style={styles.groupsSection}>
        <View style={styles.groupsHeader}>
          <Text style={[styles.groupsTitle, { color: colors.text }]}>{t('groups') || 'Groups'}</Text>
          <TouchableOpacity
            style={styles.createGroupLink}
            onPress={() => {
              setEditingGroupId(undefined);
              setCreateGroupVisible(true);
            }}
          >
            <MaterialCommunityIcons name="plus" size={16} color="#4A90D9" style={{ marginRight: 2 }} />
            <Text style={styles.createGroupLinkText}>{t('createGroup') || 'Create Group'}</Text>
          </TouchableOpacity>
        </View>

        {groups.length === 0 ? (
          <TouchableOpacity
            style={[styles.emptyGroupsBox, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {
              setEditingGroupId(undefined);
              setCreateGroupVisible(true);
            }}
          >
            <MaterialCommunityIcons name="folder-plus-outline" size={20} color={colors.subtext} style={{ marginRight: 6 }} />
            <Text style={[styles.emptyGroupsText, { color: colors.subtext }]}>
              {t('noCountersInGroup') || 'Organize counters into groups'}
            </Text>
          </TouchableOpacity>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.groupsScroll}
          >
            {groups.map((group, index) => (
              <GroupCard
                key={group.id}
                group={group}
                index={index}
                isSelected={selectedGroupId === group.id}
                onPress={() => setSelectedGroupId((prev) => (prev === group.id ? null : group.id))}
                onEdit={() => {
                  setEditingGroupId(group.id);
                  setCreateGroupVisible(true);
                }}
              />
            ))}
          </ScrollView>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.text }]}>Click & Count</Text>
          <Text style={[styles.subtitle, { color: colors.subtext }]}>
            {counters.length > 0
              ? `${counters.length} ${t('activeCounters')}`
              : t('manageCounters')}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.settingsButton, { backgroundColor: colors.card }]}
            onPress={() => router.push('/achievements')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="trophy-outline" size={22} color="#F39C12" />
          </TouchableOpacity>
          {counters.length > 1 && (
            <TouchableOpacity
              style={[styles.settingsButton, { backgroundColor: colors.card }]}
              onPress={() => setReorderVisible(true)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="swap-vertical" size={22} color={colors.text} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.settingsButton, { backgroundColor: colors.card }]}
            onPress={() => setSettingsVisible(true)}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="cog-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.card }]}
            onPress={() => router.push('/add-counter')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="plus" size={24} color="#4A90D9" />
          </TouchableOpacity>
        </View>
      </View>

      {/* İçerik */}
      {counters.length === 0 ? (
        <View style={styles.emptyWrapper}>
          <EmptyState />
          {renderFooter()}
        </View>
      ) : (
        <FlatList
          data={filteredCounters}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              <StatsPanel />
              <DailyChallengeCard />
              {renderGroupsSection()}
              {renderCategoryFilter()}
              {renderTagFilter()}
            </>
          }
          ListEmptyComponent={renderEmptyCategoryState}
          ListFooterComponent={renderFooter}
        />
      )}

      {/* Ayarlar Paneli */}
      <SettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />

      {/* Sayaç Sıralama Paneli */}
      <ReorderCountersModal
        visible={reorderVisible}
        onClose={() => setReorderVisible(false)}
      />

      {/* Grup Oluşturma Paneli */}
      <CreateGroupModal
        visible={createGroupVisible}
        groupId={editingGroupId}
        onClose={() => {
          setCreateGroupVisible(false);
          setEditingGroupId(undefined);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  listContent: {
    paddingBottom: 20,
  },
  adPlaceholder: {
    height: 60,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  adPlaceholderText: {
    color: '#999',
    fontSize: 13,
    fontWeight: '500',
  },
  adContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    width: '100%',
  },
  emptyWrapper: {
    flex: 1,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCategoryContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  emptyCategoryText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  groupsSection: {
    marginBottom: 20,
  },
  groupsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  groupsTitle: {
    fontSize: 15,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  createGroupLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  createGroupLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4A90D9',
  },
  groupsScroll: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  emptyGroupsBox: {
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  emptyGroupsText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
