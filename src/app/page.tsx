"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownRight, ArrowUpRight, Bell, CalendarDays, Check, CheckCircle2, ChevronLeft,
  ChevronRight, Clock3, Coffee, Dog, Flower2, HandHeart, Heart, House, Image, ListTodo,
  MoreHorizontal, LogOut, NotebookPen, PawPrint, Pencil, Plus, Repeat, Settings,
  ShoppingBag, Sparkles, Sprout, Star, Target, Trash2, TrendingUp, Trophy, Wallet, X, Mic, MicOff,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { shopItems, Tab, useWorld } from "@/lib/store";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import { purchaseCloudItem, syncCloud } from "@/lib/sync";

const navigation: { name: Tab; icon: typeof House }[] = [
  { name: "Home", icon: House },
  { name: "Tasks", icon: ListTodo },
  { name: "My Dog", icon: Dog },
  { name: "Paw Shop", icon: ShoppingBag },
  { name: "My World", icon: Flower2 },
  { name: "Calendar", icon: CalendarDays },
  { name: "Statistics", icon: TrendingUp },
  { name: "Settings", icon: Settings },
];
const categories = ["Work", "Study", "Exercise", "Health", "Self-care", "Household", "Personal", "Shopping", "Other"];
const priorities = ["Easy", "Normal", "Difficult", "Milestone"] as const;
type DogAction = "pet" | "play" | "walk" | "water" | "feed" | "sleep" | "brush";
const rewards = { Easy: 10, Normal: 20, Difficult: 40, Milestone: 60 };
const today = new Date();
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const niceDate = today.toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" });
const dashboardTiles: { name: Tab; label: string; subtitle: string; icon: typeof House; color: string }[] = [
  { name: "Calendar", label: "Calendar", subtitle: "Your week at a glance", icon: CalendarDays, color: "#f8dde5" },
  { name: "Tasks", label: "Daily Tasks", subtitle: "Little wins, every day", icon: ListTodo, color: "#e9e1f8" },
  { name: "My Routines", label: "My Routines", subtitle: "Gentle habits to keep", icon: Repeat, color: "#dcebd9" },
  { name: "My Journal", label: "My Journal", subtitle: "A page just for you", icon: NotebookPen, color: "#faedc8" },
  { name: "Self Care", label: "Self Care", subtitle: "A softer moment", icon: HandHeart, color: "#f8dde5" },
  { name: "My Money", label: "My Money", subtitle: "A simple spending log", icon: Wallet, color: "#dcebd9" },
  { name: "My Dog", label: "My Dog", subtitle: "Visit your best friend", icon: Dog, color: "#e9e1f8" },
  { name: "Vision Board", label: "Vision Board", subtitle: "Keep dreams in view", icon: Image, color: "#faedc8" },
  { name: "Goals & Dreams", label: "Goals & Dreams", subtitle: "Grow at your own pace", icon: Target, color: "#f8dde5" },
];

function DogIllustration({ small = false, onTap, talking = false }: { small?: boolean; onTap?: () => void; talking?: boolean }) {
  return (
    <svg viewBox="0 0 220 205" role={onTap ? "button" : "img"} tabIndex={onTap ? 0 : undefined} onClick={onTap} onKeyDown={(event) => { if (onTap && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onTap(); } }} aria-label={onTap ? "Tap to pet your dog" : "Illustration of a happy little cream-coloured dog"} className={`${small ? "h-16 w-16" : "h-48 w-52"} ${onTap ? "cursor-pointer rounded-xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8b6855]" : ""}`}>
      <ellipse cx="113" cy="184" rx="66" ry="12" fill="#987962" opacity=".13" />
      <path d="M75 107c-19 10-25 34-17 55 6 16 24 22 51 21l45-4c20-2 31-17 25-35-7-22-21-35-45-39z" fill="#e9b37f" />
      <path d="M59 137c-13 6-20 1-24-9-3-8 2-17 11-21" fill="none" stroke="#e9b37f" strokeWidth="9" strokeLinecap="round" />
      <g className="dog-tail"><path d="M160 112c16-15 25-4 21 5" fill="none" stroke="#e9b37f" strokeWidth="10" strokeLinecap="round" /></g>
      <path d="M81 161h17v24H81zM137 160h17v25h-17z" fill="#dfa873" />
      <ellipse cx="105" cy="187" rx="15" ry="6" fill="#fff1df" /><ellipse cx="151" cy="187" rx="15" ry="6" fill="#fff1df" />
      <path d="M65 70c-2-29 17-49 47-49 34 0 56 23 52 59l-5 38c-3 23-22 39-48 38-27-1-44-20-45-44z" fill="#f3c995" />
      <path d="M76 45C52 26 44 49 53 73c6 16 16 20 25 12zM151 44c25-20 34 4 25 28-6 15-15 19-24 13z" fill="#bd8264" />
      <path d="M78 45c9 12 7 28-1 36-8-7-13-20-11-31zM153 44c-9 13-7 28 1 36 8-7 13-20 11-31z" fill="#d89c7d" />
      <ellipse cx="98" cy="83" rx="4" ry="5" fill="#49352c" /><ellipse cx="138" cy="83" rx="4" ry="5" fill="#49352c" />
      <ellipse cx="118" cy="100" rx="7" ry="5" fill="#49352c" />
      <path d="M118 105c-2 9-14 8-17 2m17-2c2 9 14 8 17 2" fill="none" stroke="#8e5e4d" strokeWidth="2.5" strokeLinecap="round" />
      {talking && <ellipse cx="118" cy="111" rx="5" ry="7" fill="#8e5e4d" className="talking-mouth" />}
      <circle cx="87" cy="101" r="8" fill="#e99b8a" opacity=".5" /><circle cx="148" cy="101" r="8" fill="#e99b8a" opacity=".5" />
      <path d="M76 119c23 13 54 15 79 3" fill="none" stroke="#d68478" strokeWidth="5" strokeLinecap="round" />
      <circle cx="83" cy="121" r="3" fill="#fff8f0" /><circle cx="147" cy="123" r="3" fill="#fff8f0" />
      <path d="M74 46c13-23 51-31 76-5" fill="none" stroke="#fff1df" strokeWidth="8" strokeLinecap="round" opacity=".8" />
    </svg>
  );
}

function AppFrame() {
  const state = useWorld();
  const { activeTab, setTab, setHydrated, hydrated, tasks, toggleTask, coins, dogName, mood, energy, inventory } = state;
  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [dialog, setDialog] = useState<"task" | "dog" | "">("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);
  const [notificationTaskId, setNotificationTaskId] = useState<string | null>(null);

  useEffect(() => { setHydrated(true); }, [setHydrated]);
  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js");
  }, []);
  useEffect(() => {
    if (!supabase || !hydrated) return;
    let active = true;
    const runSync = () => {
      void syncCloud(supabase).catch((error: unknown) => console.error("Could not sync My Little World", error));
    };
    void supabase.auth.getUser().then(({ data, error }) => {
      if (error) console.error("Could not check Supabase session", error.message);
      if (!active) return;
      setCloudUserId(data.user?.id ?? null);
      if (data.user) runSync();
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setCloudUserId(session?.user.id ?? null);
      if (session?.user) window.setTimeout(runSync, 100);
    });
    window.addEventListener("online", runSync);
    return () => {
      active = false;
      listener.subscription.unsubscribe();
      window.removeEventListener("online", runSync);
    };
  }, [supabase, hydrated]);

  const todayTasks = useMemo(() => tasks.filter((task) => task.dueDate === dateKey(today)), [tasks]);
  const doneToday = todayTasks.filter((task) => task.done).length;
  const doneCount = tasks.filter((task) => task.done).length;
  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  };
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "Tasks") setTab("Tasks");
    const taskId = params.get("task");
    if (taskId) setNotificationTaskId(taskId);
    if (taskId || params.has("tab")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [setTab]);
  useEffect(() => {
    if (!notificationTaskId || activeTab !== "Tasks") return;
    const taskElement = document.getElementById(`task-${notificationTaskId}`);
    if (!taskElement) return;
    taskElement.scrollIntoView({ behavior: "smooth", block: "center" });
    setNotificationTaskId(null);
  }, [notificationTaskId, activeTab, tasks]);
  const openTask = (id?: string) => {
    setEditingId(id ?? null);
    setDialog("task");
  };
  const requestSync = () => {
    if (supabase && cloudUserId) window.setTimeout(() => {
      void syncCloud(supabase).catch((error: unknown) => console.error("Could not sync My Little World", error));
    }, 100);
  };
  const completeTask = (id: string) => { toggleTask(id); requestSync(); };

  if (!state.hydrated) return <div className="grid min-h-screen place-items-center text-[#8b6855]"><PawPrint className="animate-pulse" /></div>;

  return (
    <div className="min-h-screen bg-[#fff8f0]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[238px] border-r border-[#eee5dc] bg-[#fffdfa] px-5 py-7 lg:flex lg:flex-col">
        <button onClick={() => setTab("Home")} className="mb-9 flex items-center gap-3 text-left">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f8dde5] text-[#8b6855]"><PawPrint size={22} /></span>
          <span><span className="serif block text-[18px] font-semibold">My Little World</span><span className="text-[11px] text-[#a28d7e]">a little world full of love</span></span>
        </button>
        <p className="mb-2 ml-3 text-[10px] font-bold uppercase tracking-[.18em] text-[#b3a297]">Your little world</p>
        <nav className="space-y-1">
          {navigation.map(({ name, icon: Icon }) => (
            <button key={name} onClick={() => setTab(name)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition ${activeTab === name ? "bg-[#f8dde5] font-semibold text-[#805b50]" : "text-[#756960] hover:bg-[#fbf4ed]"}`}>
              <Icon size={17} strokeWidth={1.8} />{name}
            </button>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-[#f7f0e7] p-4">
          <div className="mb-2 flex items-center gap-2 text-[#8b6855]"><Heart size={15} fill="currentColor" /><span className="text-xs font-semibold">A gentle reminder</span></div>
          <p className="text-xs leading-relaxed text-[#82766d]">Small steps count. You&apos;re doing lovely.</p>
        </div>
      </aside>

      <main className="min-h-screen pb-[88px] lg:ml-[238px] lg:pb-8">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[#eee5dc] bg-[#fff8f0]/95 px-5 backdrop-blur-md md:px-8">
          <button className="flex items-center gap-2 whitespace-nowrap lg:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open navigation"><PawPrint size={20} className="shrink-0 text-[#8b6855]" /><span className="serif text-[14px] font-semibold">My Little World</span></button>
          <div className="hidden text-[13px] text-[#928278] lg:block">{niceDate}</div>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => setTab("Settings")} className="relative grid h-10 w-10 place-items-center rounded-full bg-white text-[#806d62] hover:bg-[#f8ede7]" aria-label="Notifications and settings"><Bell size={18} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#dd9da9]" /></button>
            <button onClick={() => setTab("Settings")} className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e9e1f8] text-sm">🌷</span><span className="hidden text-xs font-medium sm:block">My profile</span>
            </button>
          </div>
        </header>

        <AnimatePresence>
          {menuOpen && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute left-3 right-3 top-[66px] z-40 rounded-2xl border border-[#eee5dc] bg-white p-2 shadow-xl lg:hidden">
            {navigation.map(({ name, icon: Icon }) => <button key={name} onClick={() => { setTab(name); setMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#fff6f0]"><Icon size={17} />{name}</button>)}
          </motion.div>}
        </AnimatePresence>

        <div className="mx-auto max-w-[1250px] px-4 py-6 sm:px-7 lg:px-9 lg:py-8">
          {activeTab === "Home" && <HomeView tasks={todayTasks} done={doneToday} onTask={completeTask} onAdd={() => openTask()} onNavigate={setTab} onInteract={(kind) => { state.interact(kind); showToast(kind === "pet" ? `${dogName} loves your cuddles!` : `${dogName} had a lovely ${kind}!`); }} dogName={dogName} mood={mood} energy={energy} coins={coins} />}
          {activeTab === "Tasks" && <TasksView tasks={tasks} onTask={completeTask} onAdd={() => openTask()} onEdit={openTask} onDelete={(id) => { state.deleteTask(id); requestSync(); showToast("Task tucked away."); }} />}
          {activeTab === "My Dog" && <DogView dogName={dogName} breed={state.breed} mood={mood} energy={energy} hunger={state.hunger} thirst={state.thirst} cleanliness={state.cleanliness} bond={state.bond} onInteract={(kind) => { state.interact(kind); showToast(kind === "pet" ? `${dogName} leans into your hand.` : `${dogName} loved that!`); }} onEdit={() => setDialog("dog")} />}
          {activeTab === "Paw Shop" && <ShopView coins={coins} inventory={inventory} onBuy={(item) => {
            if (cloudUserId && supabase) {
              void purchaseCloudItem(supabase, item).then(() => showToast(`${item.name} is all yours!`))
                .catch((error: unknown) => { console.error("Could not complete Paw Shop purchase", error); showToast(error instanceof Error ? error.message : "Purchase could not be completed."); });
            } else showToast(state.buy(item) ? `${item.name} is all yours!` : inventory.includes(item.id) ? "You already have this one!" : "Not quite enough Paw Coins yet.");
          }} />}
          {activeTab === "My World" && <WorldView inventory={inventory} />}
          {activeTab === "Calendar" && <CalendarView tasks={tasks} onAdd={openTask} offset={weekOffset} setOffset={setWeekOffset} />}
          {activeTab === "Statistics" && <StatsView tasks={tasks} done={doneCount} coins={coins} xp={state.xp} level={state.level} transactions={state.transactions} />}
          {activeTab === "My Routines" && <RoutinesView tasks={tasks} onTask={completeTask} onEdit={openTask} onAdd={() => openTask()} />}
          {activeTab === "My Journal" && <JournalView entries={state.journalEntries} onAdd={state.addJournalEntry} />}
          {activeTab === "Self Care" && <SelfCareView done={state.selfCareDate === dateKey(today) ? state.selfCareDone : []} onToggle={state.toggleSelfCare} />}
          {activeTab === "My Money" && <MoneyView entries={state.moneyEntries} onAdd={state.addMoneyEntry} />}
          {activeTab === "Vision Board" && <VisionBoardView cards={state.visionCards} onAdd={state.addVisionCard} onDelete={state.deleteVisionCard} />}
          {activeTab === "Goals & Dreams" && <GoalsView goals={state.goals} onAdd={state.addGoal} onAdvance={state.advanceGoal} />}
          {activeTab === "Settings" && <SettingsView onToast={showToast} />}
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#eee5dc] bg-[#fffdfa]/95 px-1 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-lg lg:hidden">
        {navigation.slice(0, 5).map(({ name, icon: Icon }) => <button key={name} onClick={() => setTab(name)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-1 text-[9px] whitespace-nowrap ${activeTab === name ? "font-semibold text-[#8b6855]" : "text-[#a6988c]"}`}><Icon size={20} strokeWidth={activeTab === name ? 2.3 : 1.8} />{name === "Paw Shop" ? "Shop" : name === "My World" ? "World" : name === "My Dog" ? "My Dog" : name}</button>)}
        <button onClick={() => setMenuOpen(!menuOpen)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-1 text-[9px] whitespace-nowrap ${["Calendar", "Statistics", "Settings"].includes(activeTab) ? "text-[#8b6855]" : "text-[#a6988c]"}`}><MoreHorizontal size={20} />More</button>
      </nav>

      <AnimatePresence>{toast && <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#493b35] px-5 py-3 text-sm text-white shadow-xl lg:bottom-8">{toast}</motion.div>}</AnimatePresence>
      {dialog === "task" && <TaskDialog task={tasks.find((task) => task.id === editingId)} onClose={() => setDialog("")} onSave={(task) => { if (editingId) { const current = tasks.find((item) => item.id === editingId); if (current) state.updateTask({ ...current, ...task }); } else state.addTask(task); requestSync(); setDialog(""); showToast(editingId ? "Your task was updated." : "A little step added!"); }} />}
      {dialog === "dog" && <DogDialog onClose={() => setDialog("")} onSave={(name, breed) => {
        state.setDog(name, breed);
        if (cloudUserId && supabase) void (async () => {
          try {
            const { error } = await supabase.from("dogs").update({ name, breed }).eq("user_id", cloudUserId);
            if (error) throw error;
          } catch (error) {
            console.error("Could not save dog profile", error);
            showToast("Saved here, but cloud profile did not update.");
          }
        })();
        setDialog("");
        showToast(`Hello, ${name}!`);
      }} dogName={dogName} breed={state.breed} />}
    </div>
  );
}

function SectionTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: React.ReactNode }) {
  return <div className="mb-5 flex items-end justify-between"><div>{eyebrow && <p className="mb-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#ad9483]">{eyebrow}</p>}<h2 className="serif text-[23px] font-semibold sm:text-[27px]">{title}</h2></div>{action}</div>;
}

function HomeView({ tasks, done, onTask, onAdd, onNavigate, onInteract, dogName, mood, energy, coins }: {
  tasks: ReturnType<typeof useWorld.getState>["tasks"]; done: number; onTask: (id: string) => void; onAdd: () => void; onNavigate: (tab: Tab) => void;
  onInteract: (kind: DogAction) => void; dogName: string; mood: number; energy: number; coins: number;
}) {
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  return <div className="float-in">
    <div className="mb-6 flex items-end justify-between"><div><p className="mb-1 text-sm text-[#9b897c]">A fresh little start ☀️</p><h1 className="serif text-[29px] font-semibold leading-tight sm:text-[36px]">Good morning, lovely</h1><p className="mt-2 text-sm text-[#8d8077]">Today is yours to shape, one kind thing at a time.</p></div><div className="hidden rounded-full bg-white px-4 py-2 text-xs text-[#8b6855] sm:block"><CalendarDays size={14} className="mr-2 inline" />{niceDate}</div></div>
    <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <div className="relative overflow-hidden rounded-[26px] bg-[#f8e6e9] px-5 py-6 sm:px-8 sm:py-7">
        <div className="absolute -right-10 -top-14 h-52 w-52 rounded-full bg-white/35" /><div className="absolute bottom-[-80px] right-[22%] h-52 w-52 rounded-full bg-[#e7d8f1]/45" />
        <div className="relative z-10 flex min-h-[220px] items-center justify-between">
          <div className="max-w-[280px]">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-[#936e67]"><Heart size={13} fill="currentColor" /> Your little companion</span>
            <h2 className="serif text-[27px] font-semibold">Meet {dogName}</h2>
            <p className="mt-1 text-sm text-[#826d66]">A tiny wag makes every day brighter.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={() => onInteract("pet")} className="rounded-full bg-[#8b6855] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#705343]">Give a cuddle <Heart size={13} className="ml-1 inline" /></button>
              <button onClick={() => onNavigate("My Dog")} className="rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#735b50] hover:bg-white">Visit {dogName}</button>
            </div>
          </div>
          <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="relative mr-[-8px] mt-5 sm:mr-2"><DogIllustration onTap={() => onInteract("pet")} /></motion.div>
        </div>
        <div className="relative z-10 mt-3 flex max-w-[270px] gap-3">
          <PetMeter label="Happiness" value={mood} tint="#d2838c" /><PetMeter label="Energy" value={energy} tint="#8eac7e" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <div className="card soft-shadow flex items-center justify-between p-5"><div><p className="text-xs text-[#93857b]">Paw Coins</p><p className="mt-1 text-[26px] font-semibold">{coins} <span className="text-base">🐾</span></p><button onClick={() => onNavigate("Paw Shop")} className="mt-2 text-xs font-semibold text-[#9a7563]">A treat is waiting <ArrowUpRight size={13} className="ml-1 inline" /></button></div><div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#faedc8] text-2xl"><Wallet /></div></div>
        <div className="card soft-shadow p-5"><div className="mb-3 flex items-center justify-between"><div><p className="text-xs text-[#93857b]">Today&apos;s little wins</p><p className="mt-1 font-semibold">{done} of {tasks.length} tasks</p></div><span className="text-sm font-bold text-[#88a27d]">{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#f1ece5]"><div className="h-full rounded-full bg-[#abc39a] transition-all" style={{ width: `${progress}%` }} /></div><button onClick={() => onNavigate("Tasks")} className="mt-3 text-xs font-semibold text-[#9a7563]">Keep the lovely momentum <ArrowUpRight size={13} className="ml-1 inline" /></button></div>
      </div>
    </div>
    <section className="mt-8">
      <SectionTitle eyebrow="The little things that make up your day" title="Your little world" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {dashboardTiles.map(({ name, label, subtitle, icon: Icon, color }) => <button key={name} onClick={() => onNavigate(name)} className="card soft-shadow flex min-h-[112px] flex-col items-start justify-between p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
          <span className="grid h-9 w-9 place-items-center rounded-xl text-[#966d7a]" style={{ backgroundColor: color }}><Icon size={18} strokeWidth={1.9} /></span>
          <span className="mt-3"><span className="block text-[13px] font-semibold">{label}</span><span className="mt-0.5 block text-[10px] text-[#9b8b80]">{subtitle}</span></span>
        </button>)}
      </div>
    </section>
    <div className="mt-8 grid gap-7 xl:grid-cols-[1.4fr_.8fr]">
      <section><SectionTitle eyebrow="A little at a time" title="Today&apos;s plan" action={<button onClick={onAdd} className="rounded-full bg-[#8b6855] px-4 py-2 text-xs font-semibold text-white hover:bg-[#715344]"><Plus size={14} className="mr-1 inline" />Add a task</button>} />
        {tasks.length === 0 ? <div className="card flex flex-col items-center px-6 py-9 text-center"><span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#f8dde5] text-[#a8767b]"><Sparkles size={21} /></span><p className="font-semibold">Your day is a blank little page</p><p className="mt-1 text-sm text-[#93857b]">Add a task to start collecting small wins.</p><button onClick={onAdd} className="mt-4 rounded-full bg-[#8b6855] px-4 py-2 text-xs font-semibold text-white">Create your first task</button></div>
          : <div className="card divide-y divide-[#f1ece6] px-4">{tasks.slice(0, 5).map((task) => <TaskRow key={task.id} task={task} onToggle={() => onTask(task.id)} />)}</div>}
      </section>
      <section><SectionTitle eyebrow="Little love notes" title="A softer moment" /><div className="card overflow-hidden bg-[#f0eaf8] p-5"><div className="mb-4 flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/80 text-[#8b79a9]"><Coffee size={18} /></span><span className="rounded-full bg-white/70 px-3 py-1 text-[10px] font-semibold text-[#8d7ba1]">JUST FOR YOU</span></div><p className="serif text-xl leading-relaxed text-[#574d5b]">You don&apos;t have to do it all. Just the next kind thing.</p><p className="mt-3 text-xs text-[#8f8396]">Take a breath. You&apos;re right where you need to be.</p><div className="mt-5 flex justify-end"><span className="text-2xl">🌸</span></div></div>
        <button onClick={() => onNavigate("Statistics")} className="card mt-4 flex w-full items-center gap-3 p-4 text-left hover:bg-[#fffaf6]"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e4efdf] text-[#7d9876]"><TrendingUp size={18} /></span><span className="flex-1"><span className="block text-sm font-semibold">Your lovely progress</span><span className="mt-1 block text-xs text-[#96877b]">Look how far you&apos;ve come</span></span><ChevronRight size={17} className="text-[#aa9a8d]" /></button>
      </section>
    </div>
  </div>;
}

function PetMeter({ label, value, tint }: { label: string; value: number; tint: string }) {
  return <div className="flex-1 rounded-xl bg-white/60 px-3 py-2"><div className="mb-1 flex justify-between text-[10px] text-[#816d63]"><span>{label}</span><span>{value}%</span></div><div className="h-1.5 rounded-full bg-white/80"><div className="h-1.5 rounded-full transition-all" style={{ width: `${value}%`, background: tint }} /></div></div>;
}

function TaskRow({ task, onToggle, trailing }: { task: ReturnType<typeof useWorld.getState>["tasks"][number]; onToggle: () => void; trailing?: React.ReactNode }) {
  return <div id={`task-${task.id}`} className="flex items-center gap-3 py-3.5">
    <button onClick={onToggle} disabled={task.done && task.rewardGranted} aria-label={task.done ? "Task completed" : "Complete task"} className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border transition ${task.done ? "border-[#97b68b] bg-[#97b68b] text-white" : "border-[#ddd2c8] text-transparent hover:border-[#9bb391]"}`}>{task.done && <Check size={13} />}</button>
    <div className="min-w-0 flex-1"><p className={`truncate text-[13px] font-medium ${task.done ? "text-[#aaa098] line-through" : ""}`}>{task.title}</p><p className="mt-1 flex items-center gap-2 text-[10px] text-[#a0958b]"><span>{task.category}</span><span>·</span><span className={task.priority === "Difficult" ? "text-[#b78286]" : ""}>{task.priority}</span><span>·</span><span>+{rewards[task.priority]} 🐾</span></p></div>
    {trailing ?? <span className="rounded-full bg-[#f7f2eb] px-2.5 py-1 text-[10px] text-[#968477]">{task.dueDate === dateKey(today) ? "Today" : task.dueDate}</span>}
  </div>;
}

function TasksView({ tasks, onTask, onAdd, onEdit, onDelete }: { tasks: ReturnType<typeof useWorld.getState>["tasks"]; onTask: (id: string) => void; onAdd: () => void; onEdit: (id: string) => void; onDelete: (id: string) => void }) {
  const syncStatus = useWorld((state) => state.syncStatus);
  const [filter, setFilter] = useState("All tasks");
  const filtered = tasks.filter((task) => filter === "All tasks" || (filter === "To do" ? !task.done : task.done));
  return <div className="float-in"><SectionTitle eyebrow="Make room for what matters" title="Your tasks" action={<button onClick={onAdd} className="rounded-full bg-[#8b6855] px-4 py-2.5 text-xs font-semibold text-white"><Plus size={14} className="mr-1 inline" />New task</button>} />
    <div className="mb-5 flex gap-2">{["All tasks", "To do", "Done"].map((item) => <button key={item} onClick={() => setFilter(item)} className={`rounded-full px-4 py-2 text-xs ${filter === item ? "bg-[#8b6855] font-semibold text-white" : "bg-white text-[#8c7c70]"}`}>{item}{item === "To do" ? ` · ${tasks.filter((task) => !task.done).length}` : ""}</button>)}</div>
    <div className="card divide-y divide-[#f1ece6] px-4 sm:px-6">{filtered.map((task) => <TaskRow key={task.id} task={task} onToggle={() => onTask(task.id)} trailing={<div className="flex gap-1"><button onClick={() => onEdit(task.id)} className="grid h-8 w-8 place-items-center rounded-lg text-[#9a8b7f] hover:bg-[#f7f0e9]" aria-label={`Edit ${task.title}`}><Pencil size={14} /></button><button onClick={() => onDelete(task.id)} className="grid h-8 w-8 place-items-center rounded-lg text-[#bb888a] hover:bg-[#fbefef]" aria-label={`Delete ${task.title}`}><Trash2 size={14} /></button></div>} />)}
      {filtered.length === 0 && <div className="py-16 text-center"><CheckCircle2 className="mx-auto mb-3 text-[#a8ba9c]" /><p className="font-medium">Nothing on this list right now.</p><p className="mt-1 text-sm text-[#96877b]">A little breathing room is lovely, too.</p></div>}
    </div><p className="mt-4 text-xs text-[#a1948a]"><PawPrint size={13} className="mr-1 inline" />{syncStatus === "synced" ? "Synced with your private account." : syncStatus === "syncing" ? "Saving your changes securely…" : syncStatus === "offline" ? "Offline — changes are queued for sync." : syncStatus === "error" ? "Sync needs attention; local changes are safe on this device." : "Saved on this device. Sign in to sync across devices."}</p>
  </div>;
}

function DogView({ dogName, breed, mood, energy, hunger, thirst, cleanliness, bond, onInteract, onEdit }: {
  dogName: string; breed: string; mood: number; energy: number; hunger: number; thirst: number; cleanliness: number; bond: number;
  onInteract: (kind: DogAction) => void; onEdit: () => void;
}) {
  const [bubble, setBubble] = useState(`Hi, ${dogName}! I saved my best tail wags for you.`);
  const [words, setWords] = useState("");
  const [talking, setTalking] = useState(false);
  const [voiceState, setVoiceState] = useState<"idle" | "requesting" | "recording">("idle");
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const mediaStream = useRef<MediaStream | null>(null);
  const voiceAudio = useRef<HTMLAudioElement | null>(null);
  const voiceAudioUrl = useRef<string | null>(null);
  const actions: { label: string; kind: DogAction; icon: string; note: string }[] = [
    { label: "Give a cuddle", kind: "pet", icon: "💗", note: "A little affection" },
    { label: "Play together", kind: "play", icon: "🎾", note: "Burn some energy" },
    { label: "Go for a walk", kind: "walk", icon: "🌳", note: "Explore the world" },
    { label: "Fresh water", kind: "water", icon: "💧", note: "A refreshing sip" },
    { label: "Give a treat", kind: "feed", icon: "🦴", note: "A tasty little snack" },
    { label: "Brush my coat", kind: "brush", icon: "🪮", note: "A soft, shiny coat" },
    { label: "Nap together", kind: "sleep", icon: "🌙", note: "A cosy little rest" },
  ];
  const say = (message: string) => {
    voiceAudio.current?.pause();
    voiceAudio.current = null;
    if (voiceAudioUrl.current) URL.revokeObjectURL(voiceAudioUrl.current);
    voiceAudioUrl.current = null;
    setTalking(false);
    setBubble(message);
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.pitch = 1.35;
    utterance.rate = 1.05;
    utterance.onstart = () => setTalking(true);
    utterance.onend = () => setTalking(false);
    utterance.onerror = () => setTalking(false);
    window.speechSynthesis.speak(utterance);
  };
  useEffect(() => () => {
    const recorder = mediaRecorder.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }
    mediaStream.current?.getTracks().forEach((track) => track.stop());
    voiceAudio.current?.pause();
    if (voiceAudioUrl.current) URL.revokeObjectURL(voiceAudioUrl.current);
  }, []);
  const echoVoice = async () => {
    if (voiceState === "recording") {
      mediaRecorder.current?.stop();
      return;
    }
    if (voiceState !== "idle") return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setBubble("Voice echo isn't supported here, but you can still type me a message.");
      return;
    }
    const playbackProbe = new Audio();
    const mimeType = ["audio/mp4", "audio/webm", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"]
      .find((type) => MediaRecorder.isTypeSupported(type) && playbackProbe.canPlayType(type) !== "");
    if (!mimeType) {
      setBubble("Voice echo isn't supported in this browser, but you can still type me a message.");
      return;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setTalking(false);
    setVoiceState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStream.current = stream;
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStream.current = null;
        mediaRecorder.current = null;
        setVoiceState("idle");
        setBubble("I couldn't record that. Check your microphone permission and try again.");
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStream.current = null;
        mediaRecorder.current = null;
        setVoiceState("idle");
        const recording = new Blob(chunks, { type: recorder.mimeType });
        if (!recording.size) {
          setBubble("I didn't hear anything that time. Try again when you're ready.");
          return;
        }
        if (!new Audio().canPlayType(recording.type)) {
          setBubble("This browser can't play that recording format. You can still type me a message.");
          return;
        }
        const url = URL.createObjectURL(recording);
        voiceAudioUrl.current = url;
        const audio = new Audio(url);
        voiceAudio.current = audio;
        audio.playbackRate = 1.25;
        audio.onplay = () => {
          setBubble(`${dogName} is repeating you!`);
          setTalking(true);
        };
        audio.onended = () => {
          setTalking(false);
          setBubble("Hehe, was that my voice?");
          audio.onended = null;
          audio.onerror = null;
          voiceAudio.current = null;
          URL.revokeObjectURL(url);
          voiceAudioUrl.current = null;
        };
        audio.onerror = () => {
          setTalking(false);
          setBubble("I couldn't play that recording. Please try again.");
          voiceAudio.current = null;
          URL.revokeObjectURL(url);
          if (voiceAudioUrl.current === url) voiceAudioUrl.current = null;
        };
        void audio.play().catch((error: unknown) => {
          console.error("Could not play the dog voice echo", error);
          setTalking(false);
          setBubble("I couldn't play that recording. Please try again.");
          if (voiceAudio.current === audio) voiceAudio.current = null;
          URL.revokeObjectURL(url);
          if (voiceAudioUrl.current === url) voiceAudioUrl.current = null;
        });
      };
      mediaRecorder.current = recorder;
      recorder.start();
      setVoiceState("recording");
      setBubble("I'm listening! Tap the microphone when you're done.");
    } catch (error) {
      console.error("Could not start dog voice recording", error);
      mediaStream.current?.getTracks().forEach((track) => track.stop());
      mediaStream.current = null;
      setVoiceState("idle");
      setBubble("Microphone access is needed for voice echo. You can still type me a message.");
    }
  };
  const pet = () => {
    onInteract("pet");
    say(["That tickles!", "You came back! I missed you.", "Best friends, right?", "More cuddles, please!"][Math.floor(Math.random() * 4)]);
  };
  const echoWords = (event: FormEvent) => {
    event.preventDefault();
    if (!words.trim()) return;
    say(words.trim().slice(0, 140));
    setWords("");
  };
  return <div className="float-in">
    <SectionTitle eyebrow="Your best little friend" title={`A day with ${dogName}`} action={<button onClick={onEdit} className="rounded-full bg-white px-4 py-2 text-xs font-medium text-[#806d62]"><Pencil size={13} className="mr-1 inline" />Edit pup</button>} />
    <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
      <div className="relative overflow-hidden rounded-[26px] bg-[#f2e9fa] p-5 sm:p-8">
        <div className="absolute -right-5 -top-8 h-48 w-48 rounded-full bg-white/45" />
        <div className="relative flex min-h-[270px] flex-col items-center justify-center">
          <div aria-live="polite" className="mb-2 max-w-[280px] rounded-2xl rounded-bl-sm bg-white/85 px-4 py-2.5 text-center text-sm text-[#75677f] shadow-sm">{bubble}</div>
          <motion.div animate={{ y: talking ? [0, -6, 0] : [0, -3, 0], rotate: talking ? [-1, 1, -1] : 0 }} transition={{ duration: talking ? .4 : 2.8, repeat: talking ? 5 : Infinity, ease: "easeInOut" }}>
            <DogIllustration onTap={pet} talking={talking} />
          </motion.div>
          <h3 className="serif mt-1 text-2xl font-semibold">{dogName}</h3>
          <p className="mt-1 text-sm text-[#867894]">Your fluffy little {breed} · best friend level {bond}</p>
        </div>
        <div className="relative mt-3 grid grid-cols-2 gap-3">
          <PetMeter label="Happiness" value={mood} tint="#d2838c" />
          <PetMeter label="Energy" value={energy} tint="#8eac7e" />
          <PetMeter label="Full tummy" value={hunger} tint="#d9a876" />
          <PetMeter label="Fresh water" value={thirst} tint="#83a9bf" />
          <PetMeter label="Freshly brushed" value={cleanliness} tint="#a497c1" />
        </div>
      </div>
      <div className="space-y-4">
        <form onSubmit={echoWords} className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f8dde5] text-lg">🗨️</span><div><h3 className="text-sm font-semibold">Say something to {dogName}</h3><p className="text-[10px] text-[#9a8b80]">Your pup will say it back out loud</p></div></div>
          <div className="flex gap-2"><input value={words} onChange={(event) => setWords(event.target.value)} maxLength={140} placeholder="Type a little message..." aria-label="Message for your dog" className="min-w-0 flex-1 rounded-xl border border-[#eee5dc] bg-[#fffdfa] px-3 py-2.5 text-xs outline-none focus:border-[#c9a6a1]" /><button aria-label="Speak message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#8b6855] text-white hover:bg-[#705343]"><Sparkles size={16} /></button><button type="button" onClick={() => void echoVoice()} disabled={voiceState === "requesting"} aria-label={voiceState === "recording" ? "Stop voice recording" : voiceState === "requesting" ? "Requesting microphone" : "Record voice for your dog"} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e9e1f8] text-[#75677f] disabled:opacity-60">{voiceState === "recording" ? <MicOff size={16} /> : <Mic size={16} />}</button></div>
          <p className="mt-2 text-[10px] text-[#9a8b80]">{voiceState === "recording" ? "Tap the microphone to stop. Audio stays on this device." : "Try a voice echo — your recording is never uploaded or saved."}</p>
        </form>
        <div className="card p-4 sm:p-5"><h3 className="mb-3 text-sm font-semibold">Spend a little time together</h3><div className="grid grid-cols-2 gap-2">
          {actions.map((action) => <button onClick={() => { onInteract(action.kind); if (action.kind === "pet") say("I love being close to you."); else if (action.kind === "play") say("Catch me if you can!"); else if (action.kind === "walk") say("Adventure time!"); else if (action.kind === "feed") say("Yum! My favourite."); else if (action.kind === "water") say("That was refreshing."); else if (action.kind === "brush") say("Look at my shiny coat!"); else say("A tiny nap sounds perfect."); }} key={action.kind} className="flex items-center gap-2 rounded-xl bg-[#fffaf6] p-2.5 text-left transition hover:bg-[#f8eee9]"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-lg">{action.icon}</span><span className="min-w-0"><span className="block truncate text-[11px] font-medium">{action.label}</span><span className="block truncate text-[9px] text-[#9a8b80]">{action.note}</span></span></button>)}
        </div></div>
        <div className="rounded-2xl bg-[#e6efdf] p-4"><div className="flex items-center gap-2 text-[#718a69]"><Sprout size={16} /><span className="text-sm font-semibold">Always happy to see you</span></div><p className="mt-1.5 text-xs leading-relaxed text-[#71806a]">Needs stay gentle and never run down. There&apos;s no penalty for taking time away.</p></div>
      </div>
    </div>
  </div>;
}

function ShopView({ coins, inventory, onBuy }: { coins: number; inventory: string[]; onBuy: (item: (typeof shopItems)[number]) => void }) {
  const [category, setCategory] = useState("All");
  const choices = ["All", ...new Set(shopItems.map((item) => item.kind))];
  const items = category === "All" ? shopItems : shopItems.filter((item) => item.kind === category);
  return <div className="float-in"><SectionTitle eyebrow="A little something for your pal" title="The Paw Shop" action={<span className="rounded-full bg-[#faedc8] px-4 py-2 text-xs font-semibold text-[#927740]"><Wallet size={14} className="mr-1 inline" />{coins} coins</span>} />
    <p className="mb-5 max-w-xl text-sm text-[#8e8075]">Small treats, cosy things and thoughtful touches for your little world.</p><div className="mb-5 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">{choices.map((item) => <button onClick={() => setCategory(item)} key={item} className={`shrink-0 rounded-full px-4 py-2 text-xs ${category === item ? "bg-[#8b6855] text-white" : "bg-white text-[#8b7c70]"}`}>{item}</button>)}</div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{items.map((item) => { const owned = inventory.includes(item.id); return <div key={item.id} className="card overflow-hidden p-3"><div className="grid aspect-square place-items-center rounded-2xl text-5xl" style={{ backgroundColor: item.color }}>{item.icon}</div><div className="px-1 pt-3"><p className="text-[10px] text-[#a09389]">{item.kind}</p><p className="mt-0.5 truncate text-sm font-semibold">{item.name}</p><button disabled={owned} onClick={() => onBuy(item)} className={`mt-3 flex w-full items-center justify-center gap-1 rounded-full py-2 text-xs font-semibold ${owned ? "bg-[#eaf0e5] text-[#7c9574]" : "bg-[#fff2d6] text-[#806a39] hover:bg-[#f8e6ba]"}`}>{owned ? <><Check size={13} /> In your bag</> : <>{item.price} <span>🐾</span></>}</button></div></div>; })}</div>
  </div>;
}

function WorldView({ inventory }: { inventory: string[] }) {
  const owned = shopItems.filter((item) => inventory.includes(item.id));
  return <div className="float-in"><SectionTitle eyebrow="A place to call yours" title="Our little corner" />
    <div className="relative min-h-[410px] overflow-hidden rounded-[28px] border border-[#ece5d9] bg-[#e9eff1] p-6 sm:p-10"><div className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-[#e7f0f3] to-[#f7e9e5]" /><div className="absolute inset-x-0 bottom-0 h-[48%] bg-[#d8e5d1]" /><div className="absolute bottom-[38%] left-0 right-0 h-[4px] bg-[#f9f1e7]" /><div className="absolute left-[12%] top-[15%] h-14 w-14 rounded-full bg-[#fff1c9] shadow-[0_0_45px_#fff1c9]" /><div className="absolute bottom-[8%] right-[13%] rounded-3xl bg-[#fffdfa]/90 px-5 py-3 text-center shadow-lg"><span className="block text-3xl">{owned.find((i) => i.id === "cloud-bed")?.icon ?? "🧺"}</span><span className="text-[10px] text-[#8a786d]">{owned.find((i) => i.id === "cloud-bed")?.name ?? "A cosy little bed"}</span></div><div className="absolute bottom-[7%] left-[12%]"><DogIllustration small /></div><div className="absolute bottom-[8%] left-[42%] text-4xl">🌼</div><div className="absolute right-[18%] top-[21%] text-3xl">☁️</div><div className="absolute left-[12%] top-[8%] rounded-full bg-white/75 px-4 py-2 text-xs text-[#7a8379]">A quiet morning at home</div></div>
    <div className="mt-5 flex items-start gap-3 rounded-2xl bg-white p-4"><span className="text-xl">🪴</span><div><p className="text-sm font-semibold">Your world grows with you</p><p className="mt-1 text-xs text-[#97897f]">{owned.length ? `${owned.length} lovely item${owned.length === 1 ? "" : "s"} tucked into your inventory.` : "Visit the Paw Shop to find the first little thing for your space."}</p></div></div>
  </div>;
}

function CalendarView({ tasks, onAdd, offset, setOffset }: { tasks: ReturnType<typeof useWorld.getState>["tasks"]; onAdd: () => void; offset: number; setOffset: (offset: number) => void }) {
  const start = new Date(today);
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7) + offset * 7);
  const days = Array.from({ length: 7 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); return date; });
  return <div className="float-in"><SectionTitle eyebrow="Make a little space for everything" title="Your week" action={<button onClick={onAdd} className="rounded-full bg-[#8b6855] px-4 py-2 text-xs font-semibold text-white"><Plus size={14} className="mr-1 inline" />Add task</button>} />
    <div className="mb-4 flex items-center justify-between"><button onClick={() => setOffset(offset - 1)} className="grid h-9 w-9 place-items-center rounded-full bg-white"><ChevronLeft size={17} /></button><span className="text-sm font-medium">{days[0].toLocaleDateString("en-AU", { month: "long", day: "numeric" })} – {days[6].toLocaleDateString("en-AU", { month: "long", day: "numeric" })}</span><button onClick={() => setOffset(offset + 1)} className="grid h-9 w-9 place-items-center rounded-full bg-white"><ChevronRight size={17} /></button></div>
    <div className="grid gap-2 md:grid-cols-7">{days.map((date) => { const dateStr = dateKey(date); const dayTasks = tasks.filter((task) => task.dueDate === dateStr); const isToday = dateStr === dateKey(today); return <div key={dateStr} className={`min-h-[185px] rounded-2xl border p-3 ${isToday ? "border-[#e8bac7] bg-[#fff6f7]" : "border-[#eee5dc] bg-white"}`}><p className="text-[10px] text-[#96877c]">{date.toLocaleDateString("en-AU", { weekday: "short" })}</p><p className={`mt-1 mb-3 text-lg font-semibold ${isToday ? "text-[#b07883]" : ""}`}>{date.getDate()}</p><div className="space-y-2">{dayTasks.map((task) => <div key={task.id} className={`rounded-lg px-2 py-1.5 text-[10px] leading-snug ${task.done ? "bg-[#edf2e8] text-[#829277] line-through" : "bg-[#f3eef9] text-[#827194]"}`}>{task.title}</div>)}</div></div>; })}</div>
    <p className="mt-4 flex items-center gap-2 text-xs text-[#988b80]"><Clock3 size={14} />Tasks stay on this device. Dates use your local calendar day.</p>
  </div>;
}

function RoutinesView({ tasks, onTask, onEdit, onAdd }: { tasks: ReturnType<typeof useWorld.getState>["tasks"]; onTask: (id: string) => void; onEdit: (id: string) => void; onAdd: () => void }) {
  const routines = tasks.filter((task) => task.recurrence && task.recurrence !== "None").sort((left, right) => left.dueDate.localeCompare(right.dueDate));
  return <div className="float-in"><SectionTitle eyebrow="Gentle rhythms, not rigid rules" title="My routines" action={<button onClick={onAdd} className="rounded-full bg-[#8b6855] px-4 py-2 text-xs font-semibold text-white"><Plus size={14} className="mr-1 inline" />New routine</button>} />
    <p className="mb-5 max-w-xl text-sm text-[#8e8075]">Choose a repeat schedule when you create a task. Completing a routine makes the next one for you.</p>
    <div className="card divide-y divide-[#f1ece6] px-4 sm:px-6">{routines.map((task) => <TaskRow key={task.id} task={task} onToggle={() => onTask(task.id)} trailing={<button onClick={() => onEdit(task.id)} className="rounded-full bg-[#f7f2eb] px-3 py-2 text-[10px] text-[#8c7c70]"><Pencil size={12} className="mr-1 inline" />Edit</button>} />)}
      {!routines.length && <div className="py-14 text-center"><Repeat className="mx-auto mb-3 text-[#9a87af]" /><p className="font-medium">No routines yet</p><p className="mt-1 text-sm text-[#96877b]">Create a task and choose daily, weekly or monthly.</p><button onClick={onAdd} className="mt-4 rounded-full bg-[#8b6855] px-4 py-2 text-xs font-semibold text-white">Create a routine</button></div>}
    </div>
  </div>;
}

function JournalView({ entries, onAdd }: { entries: ReturnType<typeof useWorld.getState>["journalEntries"]; onAdd: (text: string) => void }) {
  const [text, setText] = useState("");
  const submit = (event: FormEvent) => { event.preventDefault(); if (!text.trim()) return; onAdd(text); setText(""); };
  return <div className="float-in"><SectionTitle eyebrow="A quiet page, just for you" title="My journal" />
    <form onSubmit={submit} className="card p-5 sm:p-6"><label className="block text-sm font-medium">What&apos;s on your mind today?<textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={1200} rows={5} placeholder="A thought, a small win, or something you want to remember..." className="mt-3 w-full resize-y rounded-2xl border border-[#eee5dc] bg-[#fffdfa] p-4 text-sm leading-relaxed outline-none focus:border-[#c9a6a1]" /></label><div className="mt-3 flex items-center justify-between"><span className="text-[10px] text-[#a19489]">Private on this device · {text.length}/1200</span><button className="rounded-full bg-[#8b6855] px-5 py-2.5 text-xs font-semibold text-white">Save this note</button></div></form>
    <div className="mt-5 space-y-3">{entries.map((entry) => <article key={entry.id} className="card p-5"><p className="mb-2 text-[10px] text-[#aa9382]">{new Date(entry.date).toLocaleString("en-AU", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}</p><p className="whitespace-pre-wrap text-sm leading-relaxed">{entry.text}</p></article>)}
      {!entries.length && <div className="rounded-2xl bg-[#faedc8]/60 p-5 text-sm text-[#887b68]"><NotebookPen size={17} className="mr-2 inline" />Your first page can be just one sentence.</div>}
    </div>
  </div>;
}

const selfCareChoices = [
  { id: "water", label: "Drink a glass of water", icon: "💧", note: "A small kindness for your body" },
  { id: "stretch", label: "Stretch for a moment", icon: "🌿", note: "Let your shoulders soften" },
  { id: "fresh-air", label: "Step outside for fresh air", icon: "☀️", note: "Even one deep breath counts" },
  { id: "breathe", label: "Take five slow breaths", icon: "🫧", note: "There is no rush" },
  { id: "rest", label: "Make time to rest", icon: "🌙", note: "Rest is part of the plan" },
];

function SelfCareView({ done, onToggle }: { done: string[]; onToggle: (id: string) => void }) {
  const percentage = Math.round(done.length / selfCareChoices.length * 100);
  return <div className="float-in"><SectionTitle eyebrow="You deserve gentleness, too" title="A little self care" />
    <div className="mb-5 rounded-2xl bg-[#f8e6e9] p-5"><p className="serif text-xl">You don&apos;t need to earn a pause.</p><div className="mt-3 flex items-center gap-3"><div className="h-2 flex-1 rounded-full bg-white/80"><div className="h-2 rounded-full bg-[#d68c9a] transition-all" style={{ width: `${percentage}%` }} /></div><span className="text-xs text-[#8c6b6e]">{done.length} of {selfCareChoices.length} little kindnesses</span></div></div>
    <div className="card divide-y divide-[#f1ece6] px-4">{selfCareChoices.map((choice) => { const checked = done.includes(choice.id); return <button key={choice.id} onClick={() => onToggle(choice.id)} className="flex w-full items-center gap-3 py-4 text-left"><span className={`grid h-6 w-6 place-items-center rounded-full border ${checked ? "border-[#91aa83] bg-[#91aa83] text-white" : "border-[#ded3c9]"}`}>{checked && <Check size={14} />}</span><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#faf6f0] text-xl">{choice.icon}</span><span className="flex-1"><span className={`block text-sm font-medium ${checked ? "text-[#9b9189] line-through" : ""}`}>{choice.label}</span><span className="text-xs text-[#9a8b80]">{choice.note}</span></span></button>; })}</div>
    <p className="mt-4 text-xs text-[#9a8b80]">This list gently resets each day. There&apos;s no streak and no pressure.</p>
  </div>;
}

function MoneyView({ entries, onAdd }: { entries: ReturnType<typeof useWorld.getState>["moneyEntries"]; onAdd: (label: string, amount: number, kind: "income" | "expense") => void }) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const currency = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
  const income = entries.filter((entry) => entry.kind === "income").reduce((sum, entry) => sum + entry.amount, 0);
  const expense = entries.filter((entry) => entry.kind === "expense").reduce((sum, entry) => sum + entry.amount, 0);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!label.trim() || !Number.isFinite(value) || value <= 0) return;
    onAdd(label, value, kind);
    setLabel("");
    setAmount("");
  };
  return <div className="float-in"><SectionTitle eyebrow="A little clarity, without judgement" title="My money" />
    <div className="grid gap-3 sm:grid-cols-3"><div className="card p-4"><p className="text-xs text-[#94867c]">Income logged</p><p className="mt-1 text-xl font-semibold text-[#77906e]">{currency.format(income)}</p></div><div className="card p-4"><p className="text-xs text-[#94867c]">Spending logged</p><p className="mt-1 text-xl font-semibold text-[#b47b7c]">{currency.format(expense)}</p></div><div className="card p-4"><p className="text-xs text-[#94867c]">Difference</p><p className="mt-1 text-xl font-semibold">{currency.format(income - expense)}</p></div></div>
    <form onSubmit={submit} className="card mt-5 grid gap-3 p-4 sm:grid-cols-[1fr_150px_150px_auto]"><label className="text-xs font-medium">What was it?<input value={label} onChange={(event) => setLabel(event.target.value)} maxLength={80} required placeholder="Groceries, coffee..." className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm" /></label><label className="text-xs font-medium">Amount<input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required placeholder="$0.00" className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm" /></label><label className="text-xs font-medium">Type<select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm"><option value="expense">Expense</option><option value="income">Income</option></select></label><button className="self-end rounded-full bg-[#8b6855] px-4 py-2.5 text-xs font-semibold text-white"><Plus size={13} className="mr-1 inline" />Add entry</button></form>
    <div className="card mt-5 divide-y divide-[#f1ece6] px-4">{entries.map((entry) => <div key={entry.id} className="flex items-center gap-3 py-3"><span className={`grid h-9 w-9 place-items-center rounded-xl ${entry.kind === "income" ? "bg-[#eaf0e5] text-[#7d9673]" : "bg-[#fbefee] text-[#b47b7c]"}`}>{entry.kind === "income" ? <ArrowDownRight size={17} /> : <ArrowUpRight size={17} />}</span><div className="flex-1"><p className="text-sm font-medium">{entry.label}</p><p className="text-[10px] text-[#a19489]">{new Date(entry.date).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}</p></div><b className="text-sm">{entry.kind === "income" ? "+" : "−"}{currency.format(entry.amount)}</b></div>)}
      {!entries.length && <p className="py-8 text-center text-sm text-[#96877b]">Add a manual entry to start your private, on-device log.</p>}
    </div><p className="mt-3 text-[10px] text-[#a19489]">This is a simple personal tracker, not a bank connection or financial advice.</p>
  </div>;
}

function VisionBoardView({ cards, onAdd, onDelete }: { cards: ReturnType<typeof useWorld.getState>["visionCards"]; onAdd: (title: string, note: string) => void; onDelete: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const submit = (event: FormEvent) => { event.preventDefault(); if (!title.trim()) return; onAdd(title, note); setTitle(""); setNote(""); };
  return <div className="float-in"><SectionTitle eyebrow="Little hopes can grow into lovely things" title="Vision board" />
    <form onSubmit={submit} className="card mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_1.5fr_auto]"><label className="text-xs font-medium">A dream or intention<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={70} required placeholder="A weekend by the sea" className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm" /></label><label className="text-xs font-medium">Why it matters<textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={160} rows={1} placeholder="The feeling you want to hold onto" className="mt-2 w-full resize-none rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm" /></label><button className="self-end rounded-full bg-[#8b6855] px-4 py-2.5 text-xs font-semibold text-white"><Plus size={13} className="mr-1 inline" />Pin it</button></form>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map((card) => <article key={card.id} className="relative min-h-[165px] rounded-[22px] p-5" style={{ backgroundColor: card.color }}><button onClick={() => onDelete(card.id)} aria-label={`Remove ${card.title}`} className="absolute right-3 top-3 rounded-full bg-white/60 p-1.5 text-[#8c7d72]"><X size={14} /></button><span className="text-2xl">🌷</span><h3 className="serif mt-3 pr-7 text-xl font-semibold">{card.title}</h3>{card.note && <p className="mt-2 text-xs leading-relaxed text-[#766c68]">{card.note}</p>}</article>)}
      {!cards.length && <div className="col-span-full rounded-2xl bg-white p-8 text-center text-sm text-[#96877b]">Pin a hope, a place, or a feeling you want to make room for.</div>}
    </div>
  </div>;
}

function GoalsView({ goals, onAdd, onAdvance }: { goals: ReturnType<typeof useWorld.getState>["goals"]; onAdd: (title: string, target: number) => void; onAdvance: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("5");
  const submit = (event: FormEvent) => { event.preventDefault(); const count = Number(target); if (!title.trim() || !Number.isInteger(count) || count < 1 || count > 10000) return; onAdd(title, count); setTitle(""); };
  return <div className="float-in"><SectionTitle eyebrow="Dreams, one gentle step at a time" title="Goals & dreams" />
    <form onSubmit={submit} className="card mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_170px_auto]"><label className="text-xs font-medium">A goal you care about<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} required placeholder="Read more, save for a trip..." className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm" /></label><label className="text-xs font-medium">Steps to celebrate<input type="number" min="1" max="10000" value={target} onChange={(event) => setTarget(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm" /></label><button className="self-end rounded-full bg-[#8b6855] px-4 py-2.5 text-xs font-semibold text-white"><Plus size={13} className="mr-1 inline" />Add a goal</button></form>
    <div className="grid gap-3 sm:grid-cols-2">{goals.map((goal) => { const percent = Math.round(goal.progress / goal.target * 100); return <article key={goal.id} className="card p-5"><div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f8dde5] text-[#a6727b]"><Target size={18} /></span><div className="flex-1"><h3 className="font-semibold">{goal.title}</h3><p className="mt-1 text-xs text-[#95877d]">{goal.progress} of {goal.target} little steps</p></div>{percent === 100 && <span className="text-xl">🌟</span>}</div><div className="mt-4 h-2 rounded-full bg-[#f1ece6]"><div className="h-2 rounded-full bg-[#c4d5b8] transition-all" style={{ width: `${percent}%` }} /></div>{percent < 100 && <button onClick={() => onAdvance(goal.id)} className="mt-4 rounded-full bg-[#f7f0e9] px-4 py-2 text-xs font-semibold text-[#816d61]"><Plus size={13} className="mr-1 inline" />Celebrate a step</button>}</article>; })}
      {!goals.length && <p className="col-span-full rounded-2xl bg-white p-8 text-center text-sm text-[#96877b]">You can start with something tiny. Little steps are real progress.</p>}
    </div>
  </div>;
}

function StatsView({ tasks, done, coins, xp, level, transactions }: { tasks: ReturnType<typeof useWorld.getState>["tasks"]; done: number; coins: number; xp: number; level: number; transactions: ReturnType<typeof useWorld.getState>["transactions"] }) {
  const weekStart = new Date(today); weekStart.setDate(today.getDate() - 6);
  const recent = tasks.filter((task) => task.done && task.completedAt && new Date(task.completedAt) >= weekStart);
  const weekCount = recent.length;
  const values = Array.from({ length: 7 }, (_, index) => { const date = new Date(today); date.setDate(today.getDate() - (6 - index)); const key = dateKey(date); return recent.filter((task) => task.completedAt?.slice(0, 10) === key).length; });
  const max = Math.max(1, ...values);
  const spent = transactions.filter((entry) => entry.amount < 0).reduce((sum, entry) => sum + Math.abs(entry.amount), 0);
  return <div className="float-in"><SectionTitle eyebrow="Every little step adds up" title="Your progress" />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{ label: "Tasks completed", value: done, icon: CheckCircle2, color: "#e4efdf" }, { label: "This week", value: weekCount, icon: CalendarDays, color: "#e9e1f8" }, { label: "Paw Coins", value: coins, icon: Wallet, color: "#faedc8" }, { label: "Your level", value: level, icon: Star, color: "#f8dde5" }].map(({ label, value, icon: Icon, color }) => <div key={label} className="card flex items-center gap-3 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: color }}><Icon size={19} /></span><div><p className="text-xs text-[#96877c]">{label}</p><p className="mt-0.5 text-xl font-semibold">{value}</p></div></div>)}</div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_.85fr]"><div className="card p-5 sm:p-6"><h3 className="font-semibold">A week of little wins</h3><p className="mt-1 text-xs text-[#998c82]">Tasks completed each day</p><div className="mt-7 flex h-40 items-end justify-around gap-3 border-b border-[#eee5dc] px-2">{values.map((value, index) => <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] text-[#9d8e83]">{value || ""}</span><div className="w-full max-w-[36px] rounded-t-lg bg-[#c4d5b8] transition-all" style={{ height: `${Math.max(4, value / max * 95)}%` }} /><span className="mb-[-22px] text-[10px] text-[#a5988d]">{new Date(today.getTime() - (6 - index) * 86400000).toLocaleDateString("en-AU", { weekday: "short" })}</span></div>)}</div><div className="mt-8 flex justify-between rounded-xl bg-[#f7f2eb] p-3 text-xs"><span className="text-[#897b70]">Lifetime task wins</span><b>{done}</b></div></div>
      <div className="card p-5 sm:p-6"><div className="flex items-center gap-2"><Trophy size={18} className="text-[#c29b55]" /><h3 className="font-semibold">Little milestones</h3></div><p className="mt-1 text-xs text-[#998c82]">Celebrate how far you&apos;ve come</p><div className="mt-5 space-y-3">{[{ name: "First little step", detail: "Complete your first task", reached: done >= 1, icon: "🌱" }, { name: "A lovely handful", detail: "Complete 5 tasks", reached: done >= 5, icon: "🌷" }, { name: "Paw-some planner", detail: "Complete 20 tasks", reached: done >= 20, icon: "🐾" }].map((item) => <div key={item.name} className={`flex items-center gap-3 rounded-xl p-3 ${item.reached ? "bg-[#eff4e9]" : "bg-[#faf7f3] opacity-70"}`}><span className="text-xl">{item.icon}</span><div className="flex-1"><p className="text-xs font-semibold">{item.name}</p><p className="mt-0.5 text-[10px] text-[#988a80]">{item.detail}</p></div>{item.reached && <Check size={15} className="text-[#839a77]" />}</div>)}</div><div className="mt-4 rounded-xl bg-[#f8f2ea] p-3 text-xs text-[#887b70]">Experience <b>{xp % 100}/100 XP</b> to level up <span className="ml-1">✨</span><div className="mt-2 h-1.5 rounded-full bg-white"><div className="h-1.5 rounded-full bg-[#d6b77c]" style={{ width: `${xp % 100}%` }} /></div></div></div>
    </div>
    <div className="card mt-5 p-5"><h3 className="mb-3 font-semibold">Paw Coin history</h3>{transactions.length ? transactions.slice(0, 8).map((entry) => <div key={entry.id} className="flex items-center gap-3 border-t border-[#f1ece6] py-3"><span className={`grid h-8 w-8 place-items-center rounded-full ${entry.amount > 0 ? "bg-[#edf3e8] text-[#849a77]" : "bg-[#fbefee] text-[#bb888a]"}`}>{entry.amount > 0 ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}</span><span className="flex-1 text-xs">{entry.label}</span><span className={`text-xs font-semibold ${entry.amount > 0 ? "text-[#7e9774]" : "text-[#b47b7c]"}`}>{entry.amount > 0 ? "+" : ""}{entry.amount}</span></div>) : <p className="py-4 text-sm text-[#988a80]">Complete a task to start your coin history.</p>}<p className="mt-2 border-t border-[#f1ece6] pt-3 text-xs text-[#92847a]">Coins spent in this session: {spent}</p></div>
  </div>;
}

function SettingsView({ onToast }: { onToast: (message: string) => void }) {
  const [installable, setInstallable] = useState(false);
  const [permission, setPermission] = useState("default");
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null);
  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [reminderMinutes, setReminderMinutes] = useState(15);
  const [quietStart, setQuietStart] = useState("22:00");
  const [quietEnd, setQuietEnd] = useState("08:00");
  const [morningSummary, setMorningSummary] = useState(false);
  const [eveningSummary, setEveningSummary] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  useEffect(() => {
    setPermission("Notification" in window ? Notification.permission : "unsupported");
    setAuthConfigured(Boolean(supabase));
    const handler = (event: Event) => { event.preventDefault(); setDeferredPrompt(event); setInstallable(true); };
    window.addEventListener("beforeinstallprompt", handler);
    if (supabase) {
      void supabase.auth.getUser().then(({ data, error }) => {
        if (error) console.error("Could not load Supabase session", error.message);
        setUser(data.user);
      });
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
      return () => {
        listener.subscription.unsubscribe();
        window.removeEventListener("beforeinstallprompt", handler);
      };
    }
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [supabase]);
  useEffect(() => {
    if (!user || !supabase) return;
    void supabase.from("notification_preferences").select("enabled,reminder_minutes,quiet_start,quiet_end,morning_summary,evening_summary").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
      if (error) { console.error("Could not load notification preferences", error.message); return; }
      if (data) {
        setPushEnabled(data.enabled);
        setReminderMinutes(data.reminder_minutes);
        setQuietStart(data.quiet_start?.slice(0, 5) ?? "22:00");
        setQuietEnd(data.quiet_end?.slice(0, 5) ?? "08:00");
        setMorningSummary(data.morning_summary);
        setEveningSummary(data.evening_summary);
      }
    });
    void supabase.from("profiles").select("timezone").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
      if (error) { console.error("Could not load profile timezone", error.message); return; }
      if (data?.timezone) setTimezone(data.timezone);
    });
  }, [user, supabase]);
  const enableNotifications = async () => {
    if (!("Notification" in window)) { onToast("This browser does not support notifications."); return; }
    if (!user || !supabase) { onToast("Sign in first to save a private push subscription."); return; }
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) { onToast("Set NEXT_PUBLIC_VAPID_PUBLIC_KEY to enable push."); return; }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") { onToast("Notification permission was not granted."); return; }
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(vapidKey) });
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) throw new Error("Browser returned an incomplete push subscription.");
      const { error } = await supabase.from("push_subscriptions").upsert({
        user_id: user.id,
        endpoint: json.endpoint,
        p256dh: json.keys?.p256dh,
        auth: json.keys?.auth,
        expiration_time: json.expirationTime ? new Date(json.expirationTime).toISOString() : null,
        last_seen_at: new Date().toISOString(),
      }, { onConflict: "user_id,endpoint" });
      if (error) throw error;
      const preference = await supabase.from("notification_preferences").upsert({ user_id: user.id, enabled: true }, { onConflict: "user_id" });
      if (preference.error) throw preference.error;
      setPushEnabled(true);
      onToast("Push subscription saved. Reminders need the server scheduler too.");
    } catch (error) {
      console.error("Could not save push subscription", error);
      onToast("Could not save push subscription. Check sign-in and Supabase setup.");
    }
  };
  const disableNotifications = async () => {
    if (!user || !supabase) return;
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const { error } = await supabase.from("push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", subscription.endpoint);
        if (error) throw error;
        await subscription.unsubscribe();
      }
      const { error } = await supabase.from("notification_preferences").update({ enabled: false }).eq("user_id", user.id);
      if (error) throw error;
      setPushEnabled(false);
      onToast("Push reminders are off.");
    } catch (error) {
      console.error("Could not disable push notifications", error);
      onToast("Could not disable push notifications.");
    }
  };
  const savePreferences = async () => {
    if (!user || !supabase) { onToast("Sign in to save notification preferences."); return; }
    const preferenceResult = await supabase.from("notification_preferences").upsert({
      user_id: user.id, reminder_minutes: reminderMinutes, quiet_start: quietStart, quiet_end: quietEnd,
      morning_summary: morningSummary, evening_summary: eveningSummary,
    }, { onConflict: "user_id" });
    if (preferenceResult.error) { console.error("Could not save notification preferences", preferenceResult.error.message); onToast("Could not save preferences."); return; }
    const profileResult = await supabase.from("profiles").update({ timezone }).eq("user_id", user.id);
    if (profileResult.error) { console.error("Could not save timezone", profileResult.error.message); onToast("Preferences saved, but timezone did not update."); return; }
    onToast("Notification preferences saved.");
  };
  const sendSignInCode = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!supabase) { setAuthError("Supabase sign-in is not configured on this site."); return; }
    const address = email.trim();
    if (!address) { setAuthError("Enter your email address first."); return; }
    setAuthBusy(true);
    setAuthError("");
    setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: address, options: { emailRedirectTo: window.location.origin } });
      if (error) {
        console.error("Could not send sign-in code", error.message);
        setAuthError("Could not send a sign-in code. Check your email and Supabase Auth settings.");
        return;
      }
      setEmail(address);
      setVerificationCode("");
      setCodeSent(true);
      setAuthMessage(`A six-digit sign-in code was sent to ${address}.`);
    } catch (error) {
      console.error("Could not send sign-in code", error);
      setAuthError("Could not send a sign-in code. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  };
  const verifySignInCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) { setAuthError("Supabase sign-in is not configured on this site."); return; }
    const token = verificationCode.trim();
    if (!/^\d{6}$/.test(token)) { setAuthError("Enter the six-digit code from your email."); return; }
    setAuthBusy(true);
    setAuthError("");
    setAuthMessage("");
    try {
      const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "email" });
      if (error) {
        console.error("Could not verify sign-in code", error.message);
        setAuthError("That code is invalid or expired. Request a new one and try again.");
        return;
      }
      setUser(data.user);
      setVerificationCode("");
      setCodeSent(false);
      onToast("You're signed in to your private account.");
    } catch (error) {
      console.error("Could not verify sign-in code", error);
      setAuthError("Could not verify that code. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  };
  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) { console.error("Could not sign out", error.message); onToast("Could not sign out."); return; }
    onToast("You have signed out.");
  };
  const install = async () => {
    const prompt = deferredPrompt as (Event & { prompt?: () => Promise<void>; userChoice?: Promise<{ outcome: string }> }) | null;
    if (!prompt?.prompt) { onToast("Use your browser menu to install this app."); return; }
    await prompt.prompt();
    setInstallable(false);
  };
  return <div className="float-in"><SectionTitle eyebrow="Make this little world yours" title="Settings" />
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <div className="card divide-y divide-[#f1ece6]">
        <div className="p-5"><p className="font-semibold">Your profile</p><p className="mt-1 text-xs text-[#97897f]">Your personal little corner.</p><div className="mt-4 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-[#f8dde5] text-xl">🌷</span><div><p className="text-sm font-medium">{user?.email ?? "My Little World"}</p><p className="text-xs text-[#a19489]">{user ? "Supabase account" : "Local profile · this device"}</p></div>{user && <button onClick={signOut} className="ml-auto rounded-full bg-[#f7f2eb] px-3 py-2 text-xs text-[#806d62]"><LogOut size={13} className="mr-1 inline" />Sign out</button>}</div>
          {!user && !codeSent && <form onSubmit={sendSignInCode} className="mt-4 flex gap-2"><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Your email address" aria-label="Your email address" className="min-w-0 flex-1 rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-xs" /><button disabled={!authConfigured || authBusy} className="rounded-full bg-[#8b6855] px-4 text-xs font-semibold text-white disabled:bg-[#c7b8ac]">{authBusy ? "Sending…" : "Email me a sign-in code"}</button></form>}
          {!user && codeSent && <div className="mt-4">
            <p className="text-xs text-[#8e8075]">{authMessage} Enter it here to finish signing in on this device.</p>
            <form onSubmit={verifySignInCode} className="mt-3 flex gap-2">
              <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit code" aria-label="Six-digit email code" className="min-w-0 flex-1 rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-sm tracking-[0.3em]" />
              <button disabled={authBusy} className="rounded-full bg-[#8b6855] px-4 text-xs font-semibold text-white disabled:bg-[#c7b8ac]">{authBusy ? "Checking…" : "Verify code"}</button>
            </form>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
              <button type="button" onClick={() => void sendSignInCode()} disabled={authBusy} className="font-medium text-[#806d62] underline underline-offset-2 disabled:opacity-50">Resend code</button>
              <button type="button" onClick={() => { setCodeSent(false); setVerificationCode(""); setAuthError(""); setAuthMessage(""); }} disabled={authBusy} className="text-[#9a8b80] underline underline-offset-2 disabled:opacity-50">Use a different email</button>
            </div>
          </div>}
          {authError && !user && <p role="alert" className="mt-2 text-xs text-[#ad6268]">{authError}</p>}
          {!authConfigured && <p className="mt-2 text-[10px] text-[#a19489]">Add Supabase credentials in .env.local to sign in.</p>}</div>
        <div className="p-5"><p className="font-semibold">Notifications</p><p className="mt-1 text-xs text-[#97897f]">Background push requires the deployed scheduler and VAPID secrets.</p><div className="mt-4 flex items-center justify-between rounded-xl bg-[#faf7f3] p-3"><div><p className="text-sm font-medium">Browser permission</p><p className="text-[11px] text-[#a19489]">Current: {permission}</p></div><button onClick={pushEnabled ? disableNotifications : enableNotifications} disabled={!user} className="rounded-full bg-white px-3 py-2 text-xs font-medium text-[#816c5f] disabled:opacity-50">{user ? pushEnabled ? "Disable push" : "Enable push" : "Sign in first"}</button></div>
          <label className="mt-4 block text-xs font-medium">Remind me before tasks<select value={reminderMinutes} onChange={(event) => setReminderMinutes(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-xs"><option value={5}>5 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={60}>1 hour</option><option value={1440}>1 day</option></select></label>
          <div className="mt-3 grid grid-cols-2 gap-3"><label className="text-xs font-medium">Quiet from<input type="time" value={quietStart} onChange={(event) => setQuietStart(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2 text-xs" /></label><label className="text-xs font-medium">Quiet until<input type="time" value={quietEnd} onChange={(event) => setQuietEnd(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2 text-xs" /></label></div>
          <label className="mt-3 block text-xs font-medium">Timezone<select value={timezone} onChange={(event) => setTimezone(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-2.5 text-xs">{[...new Set([timezone, Intl.DateTimeFormat().resolvedOptions().timeZone, "UTC", "Australia/Melbourne", "Australia/Sydney", "America/New_York", "America/Los_Angeles", "Europe/London", "Asia/Kathmandu", "Asia/Kolkata"])].map((zone) => <option key={zone}>{zone}</option>)}</select></label>
          <div className="mt-3 flex gap-4 text-xs"><label className="flex items-center gap-2"><input type="checkbox" checked={morningSummary} onChange={(event) => setMorningSummary(event.target.checked)} />Morning note</label><label className="flex items-center gap-2"><input type="checkbox" checked={eveningSummary} onChange={(event) => setEveningSummary(event.target.checked)} />Evening note</label></div>
          <button onClick={savePreferences} disabled={!user} className="mt-3 rounded-full bg-[#8b6855] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">Save preferences</button><p className="mt-3 text-[11px] leading-relaxed text-[#a19489]">Permission alone does not schedule reminders. Configure task due times and deploy the server scheduler for background delivery.</p></div>
        <div className="p-5"><p className="font-semibold">Install the app</p><p className="mt-1 text-xs text-[#97897f]">Keep your little world close at hand.</p><button onClick={install} disabled={!installable} className={`mt-3 rounded-full px-4 py-2 text-xs font-semibold ${installable ? "bg-[#8b6855] text-white" : "bg-[#f5f0e9] text-[#8c7d72]"}`}>{installable ? "Install My Little World" : "Install from browser menu"}</button></div>
      </div>
      <div className="space-y-5"><div className="card p-5"><p className="font-semibold">Your little dog</p><p className="mt-1 text-xs text-[#97897f]">Give your friend a name and a breed.</p><button onClick={() => onToast("Open My Dog to update your companion's details.")} className="mt-4 rounded-full bg-[#f8dde5] px-4 py-2 text-xs font-semibold text-[#895f5c]">Visit My Dog</button></div>
        <div className="rounded-2xl bg-[#f0eaf8] p-5"><div className="flex items-center gap-2 text-[#806f98]"><Sparkles size={17} /><p className="text-sm font-semibold">A note on your data</p></div><p className="mt-2 text-xs leading-relaxed text-[#867b91]">Your tasks and progress are currently saved privately on this device. Add Supabase credentials to connect an account and enable cloud features.</p><p className="mt-3 text-[10px] text-[#998ea2]">My Little World · made with love 🐾</p></div>
      </div>
    </div>
  </div>;
}

function base64UrlToBytes(value: string) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

function TaskDialog({ task, onClose, onSave }: { task?: ReturnType<typeof useWorld.getState>["tasks"][number]; onClose: () => void; onSave: (task: { title: string; description: string; category: string; priority: (typeof priorities)[number]; dueDate: string; dueTime: string; reminderMinutes: number | null; recurrence: "None" | "Daily" | "Weekly" | "Monthly" }) => void }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [category, setCategory] = useState(task?.category ?? "Personal");
  const [priority, setPriority] = useState<(typeof priorities)[number]>(task?.priority ?? "Normal");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? dateKey(today));
  const [dueTime, setDueTime] = useState(task?.dueTime ?? "09:00");
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(task?.reminderMinutes ?? 15);
  const [recurrence, setRecurrence] = useState<"None" | "Daily" | "Weekly" | "Monthly">(task?.recurrence ?? "None");
  const submit = (event: FormEvent) => { event.preventDefault(); if (!title.trim()) return; onSave({ title: title.trim(), description: description.trim(), category, priority, dueDate, dueTime, reminderMinutes, recurrence }); };
  return <Modal onClose={onClose}><form onSubmit={submit}><div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#ad9483]">A little intention</p><h3 className="serif mt-1 text-2xl font-semibold">{task ? "Edit your task" : "Add a task"}</h3></div><button type="button" onClick={onClose} aria-label="Close"><X size={19} className="text-[#97877c]" /></button></div>
    <label className="mb-4 block text-xs font-medium">What would you like to do?<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required placeholder="e.g. Take a gentle evening walk" className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-[#fffdfa] px-3 py-3 text-sm outline-none focus:border-[#c9a6a1]" /></label>
    <label className="mb-4 block text-xs font-medium">A little detail <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2} placeholder="Anything you want to remember..." className="mt-2 w-full resize-none rounded-xl border border-[#eee5dc] bg-[#fffdfa] px-3 py-3 text-sm outline-none focus:border-[#c9a6a1]" /></label>
    <div className="mb-4 grid grid-cols-2 gap-3"><label className="text-xs font-medium">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-3 text-sm">{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-xs font-medium">Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-3 text-sm" /></label></div>
    <div className="mb-4 grid grid-cols-2 gap-3"><label className="text-xs font-medium">Time<input type="time" value={dueTime} onChange={(event) => setDueTime(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-3 text-sm" /></label><label className="text-xs font-medium">Reminder<select value={reminderMinutes ?? 0} onChange={(event) => setReminderMinutes(Number(event.target.value) || null)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-3 text-sm"><option value={0}>No reminder</option><option value={5}>5 minutes before</option><option value={15}>15 minutes before</option><option value={30}>30 minutes before</option><option value={60}>1 hour before</option><option value={1440}>1 day before</option></select></label></div>
    <label className="mb-4 block text-xs font-medium">Repeat<select value={recurrence} onChange={(event) => setRecurrence(event.target.value as typeof recurrence)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-3 text-sm">{["None", "Daily", "Weekly", "Monthly"].map((item) => <option key={item}>{item}</option>)}</select><span className="mt-1 block text-[10px] text-[#a19489]">Repeating tasks create the next one after you complete this one.</span></label>
    <label className="mb-2 block text-xs font-medium">Effort &amp; reward</label><div className="mb-5 grid grid-cols-2 gap-2">{priorities.map((item) => <button type="button" key={item} onClick={() => setPriority(item)} className={`rounded-xl border px-3 py-2.5 text-left ${priority === item ? "border-[#d7b3b0] bg-[#fff3f2]" : "border-[#eee5dc] bg-white"}`}><span className="block text-xs font-medium">{item}</span><span className="mt-1 block text-[10px] text-[#9c8b7f]">+{rewards[item]} Paw Coins</span></button>)}</div>
    <button className="w-full rounded-full bg-[#8b6855] py-3 text-sm font-semibold text-white hover:bg-[#705343]">{task ? "Save changes" : "Add to my day"}</button>
  </form></Modal>;
}

function DogDialog({ dogName, breed, onClose, onSave }: { dogName: string; breed: string; onClose: () => void; onSave: (name: string, breed: string) => void }) {
  const [name, setName] = useState(dogName); const [selected, setSelected] = useState(breed);
  return <Modal onClose={onClose}><div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#ad9483]">Meet your companion</p><h3 className="serif mt-1 text-2xl font-semibold">A pup of your own</h3></div><button onClick={onClose} aria-label="Close"><X size={19} className="text-[#97877c]" /></button></div><div className="mb-5 grid place-items-center rounded-2xl bg-[#f7eaf0] py-2"><DogIllustration small /></div><label className="block text-xs font-medium">Your dog&apos;s name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={24} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-3 text-sm" /></label><label className="mt-4 block text-xs font-medium">Breed<select value={selected} onChange={(event) => setSelected(event.target.value)} className="mt-2 w-full rounded-xl border border-[#eee5dc] bg-white px-3 py-3 text-sm">{["Cavapoo", "Golden Retriever", "Corgi", "Shiba Inu", "Dachshund", "Mixed breed"].map((item) => <option key={item}>{item}</option>)}</select></label><button onClick={() => onSave(name.trim() || "Pup", selected)} className="mt-5 w-full rounded-full bg-[#8b6855] py-3 text-sm font-semibold text-white">This is my little friend</button></Modal>;
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  useEffect(() => { const handle = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; window.addEventListener("keydown", handle); return () => window.removeEventListener("keydown", handle); }, [onClose]);
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-[#39312e]/35 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><motion.div initial={{ scale: .97, y: 8 }} animate={{ scale: 1, y: 0 }} className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-[24px] bg-[#fffdfa] p-5 shadow-2xl sm:p-7">{children}</motion.div></motion.div>;
}

export default function Page() { return <AppFrame />; }
