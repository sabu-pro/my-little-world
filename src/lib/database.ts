import Dexie, { type EntityTable } from "dexie";

export type LocalTask = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: "Easy" | "Normal" | "Difficult" | "Milestone";
  dueDate: string;
  dueTime?: string;
  reminderMinutes?: number | null;
  recurrence?: "None" | "Daily" | "Weekly" | "Monthly";
  seriesId?: string;
  ownerId?: string | null;
  done: boolean;
  completedAt?: string;
  rewardGranted: boolean;
  updatedAt: string;
};

export type PendingChange = {
  id: string;
  kind: "task-upsert" | "task-delete" | "task-complete";
  taskId: string;
  task?: LocalTask;
  ownerId?: string | null;
  createdAt: string;
};

class LittleWorldDatabase extends Dexie {
  tasks!: EntityTable<LocalTask, "id">;
  outbox!: EntityTable<PendingChange, "id">;
  constructor() {
    super("my-little-world");
    this.version(1).stores({ tasks: "id, dueDate, done, updatedAt" });
    this.version(2).stores({
      tasks: "id, dueDate, done, updatedAt",
      outbox: "id, kind, taskId, createdAt",
    });
  }
}

export const db = new LittleWorldDatabase();

export async function queueTask(task: LocalTask) {
  await db.transaction("rw", db.tasks, db.outbox, async () => {
    await db.tasks.put(task);
    await db.outbox.put({ id: `task:${task.id}`, kind: "task-upsert", taskId: task.id, ownerId: task.ownerId ?? null, task, createdAt: task.updatedAt });
  });
}

export async function queueTaskDelete(taskId: string, ownerId?: string | null) {
  await db.transaction("rw", db.tasks, db.outbox, async () => {
    await db.tasks.delete(taskId);
    await db.outbox.delete(`task:${taskId}`);
    await db.outbox.put({ id: `delete:${taskId}`, kind: "task-delete", taskId, ownerId: ownerId ?? null, createdAt: new Date().toISOString() });
  });
}

export async function queueTaskCompletion(task: LocalTask) {
  await db.transaction("rw", db.tasks, db.outbox, async () => {
    await db.tasks.put(task);
    await db.outbox.put({ id: `complete:${task.id}`, kind: "task-complete", taskId: task.id, ownerId: task.ownerId ?? null, createdAt: task.completedAt ?? new Date().toISOString() });
  });
}
