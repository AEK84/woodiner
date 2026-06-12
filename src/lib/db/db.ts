import Dexie, { type EntityTable } from "dexie";
import type { GlobalSettings, Project, UnitTemplate } from "../types";

// فقط از کامپوننت‌های کلاینت import شود (IndexedDB در SSR وجود ندارد)
export class WoodinerDB extends Dexie {
  projects!: EntityTable<Project, "id">;
  templates!: EntityTable<UnitTemplate, "id">;
  settings!: EntityTable<GlobalSettings, "id">;

  constructor() {
    super("woodiner");
    this.version(1).stores({
      projects: "id, name, updatedAt",
      templates: "id, name, category",
      settings: "id",
    });
  }
}

export const db = new WoodinerDB();
