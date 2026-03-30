import { create } from 'zustand';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  gender: string;
  height_cm: number;
  weight_kg: number;
  target_weight_kg?: number;
  goal: string;
  activity_level: string;
  dietary_preferences: string[];
  allergies: string[];
  daily_calorie_goal?: number;
  daily_protein_goal?: number;
  daily_carbs_goal?: number;
  daily_fat_goal?: number;
}

interface UserState {
  user: UserProfile | null;
  setUser: (user: UserProfile) => void;
  clearUser: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
}));
