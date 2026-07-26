import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  notionKey: string;
  geminiKey: string;
  databaseId: string;
  enableNotifications: boolean;

  setNotionKey: (key: string) => void;
  setGeminiKey: (key: string) => void;
  setDatabaseId: (id: string) => void;
  setEnableNotifications: (enable: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      notionKey: "",
      geminiKey: "",
      databaseId: "",
      enableNotifications: true,
      setNotionKey: (key) => set({ notionKey: key }),
      setGeminiKey: (key) => set({ geminiKey: key }),
      setDatabaseId: (id) => set({ databaseId: id }),
      setEnableNotifications: (enable) => set({ enableNotifications: enable }),
    }),
    {
      name: "notion-maker-storage",
    }
  )
);
