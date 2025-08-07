import { getDb } from './db.js';
import { randomUUID } from 'crypto';
export function createLaunch(input) {
    const db = getDb();
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const launch = { id, createdAt, ...input };
    db.prepare(`INSERT INTO launches (id, name, description, product_type, target_date, integrations_json, created_at)
     VALUES (@id, @name, @description, @productType, @targetDate, @integrationsJson, @createdAt)`).run({
        id,
        name: launch.name,
        description: launch.description || null,
        productType: launch.productType,
        targetDate: launch.targetDate || null,
        integrationsJson: JSON.stringify(launch.integrations || {}),
        createdAt,
    });
    return launch;
}
export function getLaunchById(id) {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM launches WHERE id = ?`).get(id);
    if (!row)
        return null;
    return {
        id: row.id,
        name: row.name,
        description: row.description ?? undefined,
        productType: row.product_type,
        targetDate: row.target_date ?? undefined,
        integrations: JSON.parse(row.integrations_json || '{}'),
        createdAt: row.created_at,
    };
}
export function listLaunches() {
    const db = getDb();
    const rows = db.prepare(`SELECT * FROM launches ORDER BY created_at DESC`).all();
    return rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description ?? undefined,
        productType: row.product_type,
        targetDate: row.target_date ?? undefined,
        integrations: JSON.parse(row.integrations_json || '{}'),
        createdAt: row.created_at,
    }));
}
