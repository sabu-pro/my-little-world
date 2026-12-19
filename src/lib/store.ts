"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { db, queueTask, queueTaskCompletion, queueTaskDelete, type LocalTask } from "./database";

export type Tab = "Home" | "Tasks" | "My Dog" | "Paw Shop" | "My World" | "Calendar" | "Statistics" | "Settings" | "My Routines" | "My Journal" | "Self Care" | "My Money" | "Vision Board" | "Goals & Dreams";
export type CoinEntry = { id: string; label: string; amount: number; date: string };
export type ShopItem = { id: string; name: string; kind: string; price: number; icon: string; color: string };
export type JournalEntry = { id: string; date: string; text: string };
export type MoneyEntry = { id: string; label: string; amount: number; kind: "income" | "expense"; date: string };
export type Goal = { id: string; title: string; progress: number; target: number };
export type VisionCard = { id: string; title: string; note: string; color: string };

export const shopItems: ShopItem[] = [
  { id: "salmon-bites", name: "Salmon bites", kind: "Treats", price: 18, icon: "🐟", color: "#F8DDE5" },
  { id: "cozy-sweater", name: "Cozy sweater", kind: "Outfits", price: 90, icon: "🧶", color: "#E9E1F8" },
  { id: "sunny-ball", name: "Sunny ball", kind: "Toys", price: 45, icon: "🎾", color: "#DCEBD9" },
  { id: "cloud-bed", name: "Cloud bed", kind: "Home", price: 120, icon: "🛏️", color: "#F5E9D7" },
  { id: "flower-collar", name: "Daisy collar", kind: "Accessories", price: 65, icon: "🌼", color: "#F8DDE5" },
  { id: "tiny-plant", name: "Little plant", kind: "Decor", price: 35, icon: "🪴", color: "#DCEBD9" },
];

type WorldState = {
  hydrated: boolean;
  tasks: LocalTask[];
  coins: number;
  xp: number;
  level: number;
  dogName: string;
  breed: string;
  mood: number;
  energy: number;
  hunger: number;
  thirst: number;
  cleanliness: number;
  bond: number;
  inventory: string[];
  transactions: CoinEntry[];
  journalEntries: JournalEntry[];
  moneyEntries: MoneyEntry[];
  goals: Goal[];
  visionCards: VisionCard[];
  selfCareDate: string;
  selfCareDone: string[];
  boundUserId: string | null;
  syncStatus: "local" | "syncing" | "synced" | "offline" | "error";
  activeTab: Tab;
  setHydrated: (value: boolean) => void;
  setTab: (tab: Tab) => void;
  addTask: (task: Omit<LocalTask, "id" | "done" | "rewardGranted" | "updatedAt" | "seriesId">) => void;
  updateTask: (task: LocalTask) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  interact: (kind: "pet" | "play" | "walk" | "water" | "feed" | "sleep" | "brush") => void;
  toggleSelfCare: (id: string) => void;
  addJournalEntry: (text: string) => void;
  addMoneyEntry: (label: string, amount: number, kind: MoneyEntry["kind"]) => void;
  addGoal: (title: string, target: number) => void;
  advanceGoal: (id: string) => void;
  addVisionCard: (title: string, note: string) => void;
  deleteVisionCard: (id: string) => void;
  buy: (item: ShopItem) => boolean;
  setDog: (name: string, breed: string) => void;
  setSyncStatus: (status: WorldState["syncStatus"]) => void;
  setCloudData: (data: { userId: string; tasks: LocalTask[]; coins: number; xp: number; inventory: string[]; transactions: CoinEntry[]; dogName: string; breed: string }) => void;
};

const reward: Record<LocalTask["priority"], number> = { Easy: 10, Normal: 20, Difficult: 40, Milestone: 60 };
export const useWorld = create<WorldState>()(persist((set, get) => ({
  hydrated: false,
  tasks: [],
  coins: 120,
  xp: 0,
  level: 1,
  dogName: "Sisimanu",
  breed: "Cavapoo",
  mood: 82,
  energy: 76,
  hunger: 72,
  thirst: 78,
  cleanliness: 88,
  bond: 4,
  inventory: [],
  transactions: [],
  journalEntries: [],
  moneyEntries: [],
  goals: [],
  visionCards: [],
  selfCareDate: new Date().toISOString().slice(0, 10),
  selfCareDone: [],
  boundUserId: null,
  syncStatus: "local",
  activeTab: "Home",
  setHydrated: (value) => set({ hydrated: value }),
  setTab: (activeTab) => set({ activeTab }),
  setSyncStatus: (syncStatus) => set({ syncStatus }),
  setCloudData: (data) => set({
    boundUserId: data.userId,
    tasks: data.tasks,
    coins: data.coins,
    xp: data.xp,
    level: Math.floor(data.xp / 100) + 1,
    inventory: data.inventory,
    transactions: data.transactions,
    dogName: data.dogName,
    breed: data.breed,
    syncStatus: "synced",
  }),
  addTask: (input) => {
    const id = crypto.randomUUID();
    const task: LocalTask = { ...input, id, ownerId: get().boundUserId, seriesId: input.recurrence && input.recurrence !== "None" ? id : undefined, done: false, rewardGranted: false, updatedAt: new Date().toISOString() };
    set((state) => ({ tasks: [task, ...state.tasks] }));
    void queueTask(task).catch((error: unknown) => console.error("Could not save task in IndexedDB", error));
  },
  updateTask: (task) => {
    const updated = { ...task, updatedAt: new Date().toISOString() };
    set((state) => ({ tasks: state.tasks.map((item) => item.id === task.id ? updated : item) }));
    void queueTask(updated).catch((error: unknown) => console.error("Could not save task in IndexedDB", error));
  },
  deleteTask: (id) => {
    const ownerId = get().tasks.find((task) => task.id === id)?.ownerId ?? get().boundUserId;
    set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) }));
    void queueTaskDelete(id, ownerId).catch((error: unknown) => console.error("Could not delete task from IndexedDB", error));
  },
  toggleTask: (id) => {
    const task = get().tasks.find((item) => item.id === id);
    if (!task) return;
    if (task.done && task.rewardGranted) return;
    if (!task.done) {
      if (task.rewardGranted) {
        const updated: LocalTask = { ...task, done: true, completedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        set((state) => ({ tasks: state.tasks.map((item) => item.id === id ? updated : item) }));
        void queueTask(updated).catch((error: unknown) => console.error("Could not save task in IndexedDB", error));
        return;
      }
      const amount = reward[task.priority];
      const updated: LocalTask = { ...task, done: true, completedAt: new Date().toISOString(), rewardGranted: true, updatedAt: new Date().toISOString() };
      const next = task.recurrence && task.recurrence !== "None" ? makeNextTask(task) : null;
      set((state) => ({
        tasks: next ? [next, ...state.tasks.map((item) => item.id === id ? updated : item)] : state.tasks.map((item) => item.id === id ? updated : item),
        coins: state.coins + amount,
        xp: state.xp + amount,
        level: Math.floor((state.xp + amount) / 100) + 1,
        transactions: [{ id: crypto.randomUUID(), label: task.title, amount, date: new Date().toISOString() }, ...state.transactions],
      }));
      void queueTaskCompletion(updated).then(() => next ? queueTask(next) : undefined).catch((error: unknown) => console.error("Could not save task in IndexedDB", error));
    } else {
      const updated: LocalTask = { ...task, done: false, completedAt: undefined, updatedAt: new Date().toISOString() };
      set((state) => ({ tasks: state.tasks.map((item) => item.id === id ? updated : item) }));
      void queueTask(updated).catch((error: unknown) => console.error("Could not save task in IndexedDB", error));
    }
  },
  interact: (kind) => set((state) => ({
    mood: Math.min(100, state.mood + (kind === "pet" ? 7 : kind === "play" ? 12 : kind === "walk" ? 10 : 4)),
    energy: kind === "sleep" ? 100 : Math.max(0, Math.min(100, state.energy + (kind === "play" || kind === "walk" ? -9 : kind === "water" || kind === "feed" ? 5 : 2))),
    hunger: kind === "feed" ? 100 : state.hunger,
    thirst: kind === "water" ? 100 : state.thirst,
    cleanliness: kind === "brush" ? 100 : state.cleanliness,
    bond: kind === "pet" || kind === "play" || kind === "walk" ? state.bond + 1 : state.bond,
  })),
  toggleSelfCare: (id) => set((state) => {
    const date = new Date().toISOString().slice(0, 10);
    const done = state.selfCareDate === date ? state.selfCareDone : [];
    return {
      selfCareDate: date,
      selfCareDone: done.includes(id) ? done.filter((item) => item !== id) : [...done, id],
    };
  }),
  addJournalEntry: (text) => set((state) => ({
    journalEntries: [{ id: crypto.randomUUID(), date: new Date().toISOString(), text: text.trim() }, ...state.journalEntries],
  })),
  addMoneyEntry: (label, amount, kind) => set((state) => ({
    moneyEntries: [{ id: crypto.randomUUID(), label: label.trim(), amount, kind, date: new Date().toISOString() }, ...state.moneyEntries],
  })),
  addGoal: (title, target) => set((state) => ({
    goals: [{ id: crypto.randomUUID(), title: title.trim(), progress: 0, target }, ...state.goals],
  })),
  advanceGoal: (id) => set((state) => ({
    goals: state.goals.map((goal) => goal.id === id ? { ...goal, progress: Math.min(goal.target, goal.progress + 1) } : goal),
  })),
  addVisionCard: (title, note) => set((state) => ({
    visionCards: [{ id: crypto.randomUUID(), title: title.trim(), note: note.trim(), color: ["#f8e6e9", "#e9e1f8", "#e5efdf", "#faedc8"][state.visionCards.length % 4] }, ...state.visionCards],
  })),
  deleteVisionCard: (id) => set((state) => ({ visionCards: state.visionCards.filter((card) => card.id !== id) })),
  buy: (item) => {
    const state = get();
    if (state.coins < item.price || state.inventory.includes(item.id)) return false;
    set({
      coins: state.coins - item.price,
      inventory: [...state.inventory, item.id],
      transactions: [{ id: crypto.randomUUID(), label: `Bought ${item.name}`, amount: -item.price, date: new Date().toISOString() }, ...state.transactions],
    });
    return true;
  },
  setDog: (dogName, breed) => set({ dogName, breed }),
}), {
  name: "my-little-world-state",
  storage: createJSONStorage(() => localStorage),
  partialize: (state) => ({
    tasks: state.tasks, coins: state.coins, xp: state.xp, level: state.level,
    dogName: state.dogName, breed: state.breed, mood: state.mood, energy: state.energy,
    hunger: state.hunger, thirst: state.thirst, cleanliness: state.cleanliness, bond: state.bond,
    inventory: state.inventory, transactions: state.transactions, boundUserId: state.boundUserId,
    journalEntries: state.journalEntries, moneyEntries: state.moneyEntries, goals: state.goals,
    visionCards: state.visionCards, selfCareDate: state.selfCareDate, selfCareDone: state.selfCareDone,
  }),
  onRehydrateStorage: () => (state) => {
    if (state?.dogName === "Mochi") state.setDog("Sisimanu", state.breed);
    state?.setHydrated(true);
    void db.tasks.toArray().then((stored) => {
      const merged = new Map(stored.map((task) => [task.id, task]));
      for (const task of state?.tasks ?? []) {
        const existing = merged.get(task.id);
        if (!existing || task.updatedAt > existing.updatedAt) merged.set(task.id, task);
      }
      const tasks = [...merged.values()];
      useWorld.setState({ tasks });
      void db.tasks.bulkPut(tasks).catch((error: unknown) => console.error("Could not restore tasks in IndexedDB", error));
    }).catch((error: unknown) => console.error("Could not read tasks from IndexedDB", error));
  },
}));

function makeNextTask(task: LocalTask): LocalTask {
  const date = new Date(`${task.dueDate}T12:00:00`);
  if (task.recurrence === "Daily") date.setDate(date.getDate() + 1);
  if (task.recurrence === "Weekly") date.setDate(date.getDate() + 7);
  if (task.recurrence === "Monthly") date.setMonth(date.getMonth() + 1);
  const dueDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return {
    ...task,
    id: crypto.randomUUID(),
    dueDate,
    done: false,
    completedAt: undefined,
    rewardGranted: false,
    updatedAt: new Date().toISOString(),
  };
}
