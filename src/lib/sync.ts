"use client";

import { db, queueTask, type LocalTask, type PendingChange } from "./database";
import { useWorld, type CoinEntry } from "./store";
import type { ShopItem } from "./store";
import { getSupabaseBrowserClient } from "./supabase";

type CloudClient = NonNullable<ReturnType<typeof getSupabaseBrowserClient>>;
type CloudTask = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  recurrence_frequency: string | null;
  due_at: string | null;
  due_date: string;
  reminder_minutes: number | null;
  updated_at: string;
};

let inFlightSync: Promise<void> | null = null;

function fail(error: { message: string } | null, operation: string): void {
  if (error) throw new Error(`${operation}: ${error.message}`);
}

function toCloudTask(task: LocalTask, userId: string) {
  const dueAt = new Date(`${task.dueDate}T${task.dueTime || "09:00"}:00`);
  const recurrence = task.recurrence?.toLowerCase();
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    recurrence_frequency: recurrence && recurrence !== "none" ? recurrence : null,
    due_at: Number.isNaN(dueAt.getTime()) ? null : dueAt.toISOString(),
    due_date: task.dueDate,
    reminder_minutes: task.reminderMinutes ?? null,
    status: "active",
    updated_at: task.updatedAt,
  };
}

function fromCloudTask(row: CloudTask, userId: string, completedAt?: string): LocalTask {
  const recurrence = row.recurrence_frequency?.toLowerCase();
  const recurrenceValue: LocalTask["recurrence"] = recurrence === "daily" ? "Daily"
    : recurrence === "weekly" ? "Weekly" : recurrence === "monthly" ? "Monthly" : "None";
  const priority: LocalTask["priority"] = row.priority === "Easy" || row.priority === "Difficult" || row.priority === "Milestone"
    ? row.priority : "Normal";
  const dueTime = row.due_at
    ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(row.due_at))
    : "09:00";
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority,
    dueDate: row.due_date,
    dueTime,
    reminderMinutes: row.reminder_minutes,
    recurrence: recurrenceValue,
    done: Boolean(completedAt),
    completedAt,
    rewardGranted: Boolean(completedAt),
    updatedAt: row.updated_at,
    ownerId: userId,
  };
}

export function syncCloud(client: CloudClient) {
  const operation = (inFlightSync ?? Promise.resolve()).then(() => runSync(client));
  inFlightSync = operation.then(() => undefined, () => undefined);
  return operation;
}

async function runSync(client: CloudClient) {
  if (!navigator.onLine) {
    useWorld.getState().setSyncStatus("offline");
    return;
  }
  useWorld.getState().setSyncStatus("syncing");
  try {
    const { data: userData, error: userError } = await client.auth.getUser();
    fail(userError, "Could not read signed-in user");
    const user = userData.user;
    if (!user) {
      useWorld.getState().setSyncStatus("local");
      return;
    }
    const { data: currentSession, error: sessionError } = await client.auth.getUser();
    fail(sessionError, "Could not verify current account");
    if (currentSession.user?.id !== user.id) {
      useWorld.getState().setSyncStatus("local");
      return;
    }

    const previousOwner = useWorld.getState().boundUserId;
    if (previousOwner && previousOwner !== user.id) {
      await db.tasks.clear();
      useWorld.setState({
        tasks: [],
        journalEntries: [],
        moneyEntries: [],
        goals: [],
        visionCards: [],
        selfCareDate: new Date().toISOString().slice(0, 10),
        selfCareDone: [],
        dogName: "Sisimanu",
        breed: "Cavapoo",
        mood: 82,
        energy: 76,
        hunger: 72,
        thirst: 78,
        cleanliness: 88,
        bond: 4,
        coins: 0,
        xp: 0,
        inventory: [],
        transactions: [],
      });
    }
    const localTasks = useWorld.getState().tasks.map((task) => ({ ...task, ownerId: user.id }));
    useWorld.setState({ tasks: localTasks, boundUserId: user.id });
    if (localTasks.length) await db.tasks.bulkPut(localTasks);
    const queued = await db.outbox.toArray();
    const unownedChangeOwner = previousOwner ?? user.id;
    for (const change of queued) {
      if (!change.ownerId) await db.outbox.update(change.id, { ownerId: unownedChangeOwner });
    }

    const { data: remoteIds, error: taskListError } = await client.from("tasks").select("id");
    fail(taskListError, "Could not list cloud tasks");
    const remoteSet = new Set((remoteIds ?? []).map((row) => row.id as string));
    const pending = (await db.outbox.toArray()).filter((item) => item.ownerId === user.id);
    const pendingUpserts = new Set(pending.filter((item) => item.kind === "task-upsert").map((item) => item.taskId));
    for (const task of localTasks) {
      if (!remoteSet.has(task.id) && !pendingUpserts.has(task.id)) await queueTask(task);
    }

    const changes = (await db.outbox.orderBy("createdAt").toArray()).filter((item) => item.ownerId === user.id);
    const priority = { "task-upsert": 0, "task-complete": 1, "task-delete": 2 };
    changes.sort((left, right) => left.createdAt.localeCompare(right.createdAt) || priority[left.kind] - priority[right.kind]);
    for (const change of changes as PendingChange[]) {
      if (change.kind === "task-upsert") {
        if (!change.task) throw new Error(`Missing task data for ${change.taskId}`);
        const { error } = await client.from("tasks").upsert(toCloudTask(change.task, user.id), { onConflict: "id" });
        fail(error, "Could not sync task");
      } else if (change.kind === "task-delete") {
        const { error } = await client.from("tasks").delete().eq("id", change.taskId).eq("user_id", user.id);
        fail(error, "Could not sync task deletion");
      } else {
        const { error } = await client.rpc("complete_task", { p_task_id: change.taskId });
        fail(error, "Could not sync task completion");
      }
      await db.outbox.delete(change.id);
    }

    const [taskResult, completionResult, walletResult, inventoryResult, transactionResult, dogResult] = await Promise.all([
      client.from("tasks").select("id,title,description,category,priority,recurrence_frequency,due_at,due_date,reminder_minutes,updated_at").eq("user_id", user.id),
      client.from("task_completions").select("task_id,completed_at").eq("user_id", user.id),
      client.from("wallets").select("balance,experience").eq("user_id", user.id).maybeSingle(),
      client.from("user_inventory").select("item_id").eq("user_id", user.id),
      client.from("coin_transactions").select("id,amount,created_at,reason").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
      client.from("dogs").select("name,breed").eq("user_id", user.id).maybeSingle(),
    ]);
    fail(taskResult.error, "Could not download tasks");
    fail(completionResult.error, "Could not download completion history");
    fail(walletResult.error, "Could not download wallet");
    fail(inventoryResult.error, "Could not download inventory");
    fail(transactionResult.error, "Could not download transactions");
    fail(dogResult.error, "Could not download dog profile");
    const { data: finalSession, error: finalSessionError } = await client.auth.getUser();
    fail(finalSessionError, "Could not verify current account");
    if (finalSession.user?.id !== user.id) {
      useWorld.getState().setSyncStatus("local");
      return;
    }

    const completed = new Map((completionResult.data ?? []).map((row) => [row.task_id as string, row.completed_at as string]));
    const tasks = ((taskResult.data ?? []) as CloudTask[]).map((row) => fromCloudTask(row, user.id, completed.get(row.id)));
    const transactions: CoinEntry[] = (transactionResult.data ?? []).map((row) => ({
      id: row.id,
      label: row.reason === "task_reward" ? "Completed a little task" : row.reason === "shop_purchase" ? "Paw Shop purchase" : "Paw Coins",
      amount: row.amount,
      date: row.created_at,
    }));

    await db.transaction("rw", db.tasks, async () => {
      await db.tasks.clear();
      await db.tasks.bulkPut(tasks);
    });
    useWorld.getState().setCloudData({
      userId: user.id,
      tasks,
      coins: walletResult.data?.balance ?? 0,
      xp: walletResult.data?.experience ?? 0,
      inventory: (inventoryResult.data ?? []).map((row) => row.item_id),
      transactions,
      dogName: dogResult.data?.name ?? "Sisimanu",
      breed: dogResult.data?.breed ?? "Cavapoo",
    });
  } catch (error) {
    useWorld.getState().setSyncStatus("error");
    throw error;
  }
}

export async function purchaseCloudItem(client: CloudClient, item: ShopItem) {
  const { data: userData, error: userError } = await client.auth.getUser();
  fail(userError, "Could not read signed-in user");
  if (!userData.user) throw new Error("Sign in before purchasing Paw Shop items.");
  const { error } = await client.rpc("purchase_shop_item", {
    p_item_id: item.id,
    p_idempotency_key: `my-world:${userData.user.id}:shop:${item.id}`,
  });
  fail(error, "Purchase was not completed");
  await syncCloud(client);
}
