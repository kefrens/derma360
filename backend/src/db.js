import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, "../data");
const dataFile = path.join(dataDir, "dev.json");

const defaultData = {
  clinics: [],
  users: [],
  patients: [],
  captureSessions: [],
  imageAssets: [],
  auditEvents: []
};

async function ensureStore() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(dataFile, "utf8");
  } catch {
    await writeFile(dataFile, JSON.stringify(defaultData, null, 2));
  }
}

async function readStore() {
  await ensureStore();
  const raw = await readFile(dataFile, "utf8");
  return JSON.parse(raw);
}

async function writeStore(store) {
  await ensureStore();
  await writeFile(dataFile, JSON.stringify(store, null, 2));
}

function matchesWhere(item, where) {
  if (!where) {
    return true;
  }

  return Object.entries(where).every(([key, value]) => item[key] === value);
}

function sortItems(items, orderBy) {
  if (!orderBy) {
    return items;
  }

  const [[field, direction]] = Object.entries(orderBy);
  const multiplier = direction === "desc" ? -1 : 1;

  return [...items].sort((a, b) => {
    if (a[field] < b[field]) {
      return -1 * multiplier;
    }
    if (a[field] > b[field]) {
      return 1 * multiplier;
    }
    return 0;
  });
}

function selectFields(item, select) {
  if (!select) {
    return item;
  }

  return Object.fromEntries(
    Object.entries(select)
      .filter(([, include]) => include)
      .map(([key]) => [key, item[key]])
  );
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createModel(collectionName) {
  return {
    async count() {
      const store = await readStore();
      return store[collectionName].length;
    },

    async findMany({ where, orderBy, select } = {}) {
      const store = await readStore();
      const items = store[collectionName].filter((item) => matchesWhere(item, where));
      return sortItems(items, orderBy).map((item) => selectFields(clone(item), select));
    },

    async findUnique({ where, include, select }) {
      const store = await readStore();
      const [key, value] = Object.entries(where)[0];
      const item = store[collectionName].find((entry) => entry[key] === value);
      if (!item) {
        return null;
      }

      const result = select ? selectFields(clone(item), select) : clone(item);

      if (include?.captureSessions && collectionName === "patients") {
        result.captureSessions = sortItems(
          store.captureSessions.filter((session) => session.patientId === item.id),
          include.captureSessions.orderBy
        );
      }

      if (include?.patient && collectionName === "captureSessions") {
        result.patient = store.patients.find((patient) => patient.id === item.patientId) ?? null;
      }

      if (include?.imageAssets && collectionName === "captureSessions") {
        result.imageAssets = sortItems(
          store.imageAssets.filter((asset) => asset.captureSessionId === item.id),
          include.imageAssets.orderBy
        );
      }

      return result;
    },

    async create({ data }) {
      const store = await readStore();
      const now = new Date().toISOString();
      const item = {
        id: data.id ?? randomUUID(),
        ...data,
        createdAt: data.createdAt ?? now,
        updatedAt: data.updatedAt ?? now
      };
      store[collectionName].push(item);
      await writeStore(store);
      return clone(item);
    },

    async update({ where, data }) {
      const store = await readStore();
      const [key, value] = Object.entries(where)[0];
      const index = store[collectionName].findIndex((item) => item[key] === value);
      if (index === -1) {
        throw new Error(`${collectionName} record not found`);
      }

      const updated = {
        ...store[collectionName][index],
        ...data,
        updatedAt: new Date().toISOString()
      };
      store[collectionName][index] = updated;
      await writeStore(store);
      return clone(updated);
    },

    async upsert({ where, update, create }) {
      const existing = await this.findUnique({ where });
      if (existing) {
        return this.update({ where, data: update });
      }
      return this.create({ data: create });
    }
  };
}

export const prisma = {
  clinic: createModel("clinics"),
  user: createModel("users"),
  patient: createModel("patients"),
  captureSession: createModel("captureSessions"),
  imageAsset: createModel("imageAssets"),
  auditEvent: createModel("auditEvents"),
  async $disconnect() {}
};
