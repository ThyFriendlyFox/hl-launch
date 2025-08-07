import { getDb } from './db.js';
import { randomUUID } from 'crypto';

export type ChecklistItem = {
  id: string;
  launchId: string;
  title: string;
  phase: 'prelaunch' | 'launch' | 'postlaunch';
  required: boolean;
  integration?: string;
  status: 'todo' | 'in_progress' | 'done' | 'blocked';
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export function upsertChecklistItems(items: ChecklistItem[]) {
  if (items.length === 0) return;
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO checklist_items (id, launch_id, title, phase, required, integration, status, metadata_json, created_at, updated_at)
    VALUES (@id, @launchId, @title, @phase, @required, @integration, @status, @metadataJson, @createdAt, @updatedAt)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      phase = excluded.phase,
      required = excluded.required,
      integration = excluded.integration,
      status = excluded.status,
      metadata_json = excluded.metadata_json,
      updated_at = excluded.updated_at
  `);

  const now = new Date().toISOString();
  const rows = items.map((i) => ({
    id: i.id || randomUUID(),
    launchId: i.launchId,
    title: i.title,
    phase: i.phase,
    required: i.required ? 1 : 0,
    integration: i.integration || null,
    status: i.status,
    metadataJson: JSON.stringify(i.metadata || {}),
    createdAt: i.createdAt || now,
    updatedAt: now,
  }));

  const tx = db.transaction((batch: any[]) => {
    for (const row of batch) stmt.run(row);
  });
  tx(rows as any);
}

export function listChecklistForLaunch(launchId: string): ChecklistItem[] {
  const db = getDb();
  const rows = db.prepare(`SELECT * FROM checklist_items WHERE launch_id = ? ORDER BY created_at ASC`).all(launchId) as any[];
  return rows.map((row) => ({
    id: row.id,
    launchId: row.launch_id,
    title: row.title,
    phase: row.phase,
    required: !!row.required,
    integration: row.integration ?? undefined,
    status: row.status,
    metadata: JSON.parse(row.metadata_json || '{}'),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export function updateChecklistItemStatus(itemId: string, status: ChecklistItem['status']): ChecklistItem | null {
  const db = getDb();
  const existing = db.prepare(`SELECT * FROM checklist_items WHERE id = ?`).get(itemId) as any;
  if (!existing) return null;
  const updatedAt = new Date().toISOString();
  db.prepare(`UPDATE checklist_items SET status = ?, updated_at = ? WHERE id = ?`).run(status, updatedAt, itemId);
  return {
    id: existing.id,
    launchId: existing.launch_id,
    title: existing.title,
    phase: existing.phase,
    required: !!existing.required,
    integration: existing.integration ?? undefined,
    status,
    metadata: JSON.parse(existing.metadata_json || '{}'),
    createdAt: existing.created_at,
    updatedAt,
  };
}


