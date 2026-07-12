import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  notionKey: string;
  geminiKey: string;
  databaseId: string;

  setNotionKey: (key: string) => void;
  setGeminiKey: (key: string) => void;
  setDatabaseId: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      notionKey: "",
      geminiKey: "",
      databaseId: "",
      setNotionKey: (key) => set({ notionKey: key }),
      setGeminiKey: (key) => set({ geminiKey: key }),
      setDatabaseId: (id) => set({ databaseId: id }),
    }),
    {
      name: "notion-maker-storage",
    }
  )
);
