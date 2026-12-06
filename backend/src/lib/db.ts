import { promises as fs } from "fs";
import { resolve } from "path";
import { z } from "zod";
export const EnterpriseSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  status: z.enum(["active","inactive"]).default("active"),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Enterprise = z.infer<typeof EnterpriseSchema>;
const DATA_DIR = resolve(process.cwd(), "data");
const DB_PATH = resolve(DATA_DIR, "enterprises.json");
const BACKUP_DIR = resolve(process.cwd(), "backups");
async function ensureFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  try { await fs.access(DB_PATH); }
  catch { await fs.writeFile(DB_PATH, JSON.stringify({ items: [] }, null, 2), "utf8"); }
}
export async function readAll(): Promise<Enterprise[]> {
  await ensureFile();
  const raw = await fs.readFile(DB_PATH, "utf8");
  const { items = [] } = JSON.parse(raw || "{\"items\":[]}");
  return (items as any[]).map((x) => EnterpriseSchema.parse(x));
}
async function writeAll(items: Enterprise[]) {
  await fs.writeFile(DB_PATH, JSON.stringify({ items }, null, 2), "utf8");
}
function uuid(): string { return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`; }
export const EnterpriseRepo = {
  async list(): Promise<Enterprise[]> { return readAll(); },
  async getById(id: string): Promise<Enterprise | null> {
    const all = await readAll(); return all.find(e => e.id === id) ?? null;
  },
  async create(input: { name: string; status?: "active"|"inactive" }): Promise<Enterprise> {
    const now = new Date().toISOString();
    const ent: Enterprise = { id: uuid(), name: input.name, status: input.status ?? "active", createdAt: now, updatedAt: now };
    const all = await readAll(); all.push(ent); await writeAll(all); return ent;
  },
  async update(id: string, patch: Partial<Pick<Enterprise,"name"|"status">>): Promise<Enterprise | null> {
    const all = await readAll(); const idx = all.findIndex(e => e.id === id); if (idx < 0) return null;
    const now = new Date().toISOString(); all[idx] = { ...all[idx], ...patch, updatedAt: now }; await writeAll(all); return all[idx];
  },
  async remove(id: string): Promise<boolean> {
    const all = await readAll(); const next = all.filter(e => e.id !== id); const changed = next.length !== all.length; if (changed) await writeAll(next); return changed;
  },
  async backupRotate(max = 10): Promise<string> {
    await ensureFile(); const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const dest = resolve(BACKUP_DIR, `enterprises-\${stamp}.json`); await fs.copyFile(DB_PATH, dest);
    const entries = (await fs.readdir(BACKUP_DIR)).filter(f => f.startsWith("enterprises-") && f.endsWith(".json")).sort();
    while (entries.length > max) { const stale = entries.shift(); if (stale) await fs.rm(resolve(BACKUP_DIR, stale)).catch(() => undefined); }
    return dest;
  },
  async importFrom(obj: any): Promise<number> {
    const arr = Array.isArray(obj?.items) ? obj.items : Array.isArray(obj) ? obj : []; const items = arr.map((x:any)=>EnterpriseSchema.parse(x)); await writeAll(items); return items.length;
  },
  async exportAll(): Promise<Enterprise[]> { return readAll(); }
};
