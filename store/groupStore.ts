import { create } from 'zustand';
import uuid from 'react-native-uuid';
import { CounterGroup } from '../types';
import { loadGroupsFromStorage, saveGroupsToStorage } from '../utils/storage';

interface GroupStore {
  groups: CounterGroup[];
  isLoadingGroups: boolean;
  loadGroups: () => Promise<void>;
  addGroup: (data: { name: string; icon: string; color: string; counterIds: string[] }) => void;
  removeGroup: (id: string) => void;
  addCounterToGroup: (groupId: string, counterId: string) => void;
  removeCounterFromGroup: (groupId: string, counterId: string) => void;
  updateGroup: (groupId: string, data: Partial<CounterGroup>) => void;
}

export const useGroupStore = create<GroupStore>((set, get) => ({
  groups: [],
  isLoadingGroups: true,

  loadGroups: async () => {
    set({ isLoadingGroups: true });
    const loaded = await loadGroupsFromStorage();
    set({ groups: loaded, isLoadingGroups: false });
  },

  addGroup: (data) => {
    const newGroup: CounterGroup = {
      id: uuid.v4() as string,
      name: data.name,
      icon: data.icon,
      color: data.color,
      counterIds: data.counterIds,
      createdAt: Date.now(),
    };
    const updated = [...get().groups, newGroup];
    set({ groups: updated });
    saveGroupsToStorage(updated);
  },

  removeGroup: (id) => {
    const updated = get().groups.filter((g) => g.id !== id);
    set({ groups: updated });
    saveGroupsToStorage(updated);
  },

  addCounterToGroup: (groupId, counterId) => {
    const updated = get().groups.map((g) => {
      if (g.id === groupId) {
        if (!g.counterIds.includes(counterId)) {
          return { ...g, counterIds: [...g.counterIds, counterId] };
        }
      }
      return g;
    });
    set({ groups: updated });
    saveGroupsToStorage(updated);
  },

  removeCounterFromGroup: (groupId, counterId) => {
    const updated = get().groups.map((g) => {
      if (g.id === groupId) {
        return { ...g, counterIds: g.counterIds.filter((cid) => cid !== counterId) };
      }
      return g;
    });
    set({ groups: updated });
    saveGroupsToStorage(updated);
  },

  updateGroup: (groupId, data) => {
    const updated = get().groups.map((g) => {
      if (g.id === groupId) {
        return { ...g, ...data };
      }
      return g;
    });
    set({ groups: updated });
    saveGroupsToStorage(updated);
  },
}));
