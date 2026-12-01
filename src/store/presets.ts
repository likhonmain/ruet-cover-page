import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import type { SyncStorage } from 'jotai/vanilla/utils/atomWithStorage';
import { SimpleStorage } from '@/lib/simple-storage';
import {
  applyPresetDataAtom,
  type CoverType,
  currentPresetDataAtom,
  type Department,
  type PresetFields,
  studentDepartments,
  types,
} from '@/store/editor';

export const PRESETS_STORAGE_KEY = 'ruet-cover-page-presets';
const ACTIVE_PRESET_STORAGE_KEY = 'ruet-cover-page-active-preset';

export interface CoverPreset {
  id: string;
  name: string;
  updatedAt: number;
  data: PresetFields;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function sanitizeCoverType(value: unknown): CoverType {
  return typeof value === 'string' &&
    (types as readonly string[]).includes(value)
    ? (value as CoverType)
    : 'Lab Report';
}

function sanitizeStudentDepartment(value: unknown): Department | '' {
  return typeof value === 'string' &&
    (studentDepartments as readonly string[]).includes(value)
    ? (value as Department)
    : '';
}

function sanitizePresetFields(raw: unknown): PresetFields {
  const obj =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const teacherName = asString(obj.teacherName);

  return {
    studentName: asString(obj.studentName),
    studentID: asString(obj.studentID),
    studentSection: asString(obj.studentSection),
    studentDepartment: sanitizeStudentDepartment(obj.studentDepartment),
    studentGroup: asString(obj.studentGroup),
    manualSubmittedBy: Boolean(obj.manualSubmittedBy),
    manualSubmittedByText: asString(obj.manualSubmittedByText),
    courseNo: asString(obj.courseNo),
    courseTitle: asString(obj.courseTitle),
    type: sanitizeCoverType(obj.type),
    teacherName,
    teacherDesignation: asString(obj.teacherDesignation),
    teacherDepartment: teacherName ? asString(obj.teacherDepartment) : '',
    secondTeacherName: asString(obj.secondTeacherName),
    secondTeacherDesignation: asString(obj.secondTeacherDesignation),
    secondTeacherDepartment: asString(obj.secondTeacherDepartment),
  };
}

function sanitizePresets(raw: unknown): CoverPreset[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const result: CoverPreset[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = asString(obj.id).trim();
    const name = asString(obj.name).trim();
    if (!id || !name || seenIds.has(id)) continue;
    seenIds.add(id);

    const updatedAt =
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : Date.now();

    result.push({
      id,
      name,
      updatedAt,
      data: sanitizePresetFields(obj.data),
    });
  }

  return result;
}

function createPresetId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const presetsStorage: SyncStorage<CoverPreset[]> = {
  getItem(key, initialValue) {
    try {
      const saved = localStorage.getItem(key);
      if (saved === null) return initialValue;
      return sanitizePresets(JSON.parse(saved));
    } catch {
      return initialValue;
    }
  },
  setItem(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  },
  removeItem(key) {
    localStorage.removeItem(key);
  },
  subscribe(key, callback, initialValue) {
    if (
      typeof window === 'undefined' ||
      typeof window.addEventListener === 'undefined'
    ) {
      return () => {};
    }
    const listener = (e: StorageEvent) => {
      if (e.storageArea === localStorage && e.key === key) {
        if (e.newValue === null) {
          callback(initialValue);
          return;
        }
        try {
          callback(sanitizePresets(JSON.parse(e.newValue)));
        } catch {
          callback(initialValue);
        }
      }
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  },
};

export const presetsAtom = atomWithStorage<CoverPreset[]>(
  PRESETS_STORAGE_KEY,
  [],
  presetsStorage,
  { getOnInit: true },
);

export const activePresetIdAtom = atomWithStorage<string>(
  ACTIVE_PRESET_STORAGE_KEY,
  '',
  new SimpleStorage<string>(),
  { getOnInit: true },
);

export function arePresetFieldsEqual(
  a: PresetFields,
  b: PresetFields,
): boolean {
  const normA = sanitizePresetFields(a);
  const normB = sanitizePresetFields(b);
  return (
    normA.studentName === normB.studentName &&
    normA.studentID === normB.studentID &&
    normA.studentSection === normB.studentSection &&
    normA.studentDepartment === normB.studentDepartment &&
    normA.studentGroup === normB.studentGroup &&
    normA.manualSubmittedBy === normB.manualSubmittedBy &&
    normA.manualSubmittedByText === normB.manualSubmittedByText &&
    normA.courseNo === normB.courseNo &&
    normA.courseTitle === normB.courseTitle &&
    normA.type === normB.type &&
    normA.teacherName === normB.teacherName &&
    normA.teacherDesignation === normB.teacherDesignation &&
    normA.teacherDepartment === normB.teacherDepartment &&
    normA.secondTeacherName === normB.secondTeacherName &&
    normA.secondTeacherDesignation === normB.secondTeacherDesignation &&
    normA.secondTeacherDepartment === normB.secondTeacherDepartment
  );
}

export function suggestPresetName(data: PresetFields): string {
  const courseNo = data.courseNo.trim();
  const courseTitle = data.courseTitle.trim();
  if (courseNo && courseTitle) return `${courseNo} - ${courseTitle}`;
  if (courseNo) return courseNo;
  if (courseTitle) return courseTitle;
  const teacherName = data.teacherName.trim();
  if (teacherName) return teacherName;
  return '';
}

export const saveNewPresetAtom = atom(
  null,
  (get, set, name: string): CoverPreset | null => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const currentData = sanitizePresetFields(get(currentPresetDataAtom));
    const newPreset: CoverPreset = {
      id: createPresetId(),
      name: trimmed,
      updatedAt: Date.now(),
      data: currentData,
    };
    const existing = get(presetsAtom);
    set(presetsAtom, [newPreset, ...existing]);
    set(activePresetIdAtom, newPreset.id);
    return newPreset;
  },
);

export const updatePresetAtom = atom(
  null,
  (get, set, id: string): CoverPreset | null => {
    const existing = get(presetsAtom);
    const target = existing.find((p) => p.id === id);
    if (!target) return null;
    const currentData = sanitizePresetFields(get(currentPresetDataAtom));
    const updated: CoverPreset = {
      ...target,
      updatedAt: Date.now(),
      data: currentData,
    };
    set(
      presetsAtom,
      existing.map((p) => (p.id === id ? updated : p)),
    );
    set(activePresetIdAtom, id);
    return updated;
  },
);

export const renamePresetAtom = atom(
  null,
  (get, set, { id, name }: { id: string; name: string }): boolean => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    const existing = get(presetsAtom);
    if (!existing.some((p) => p.id === id)) return false;
    set(
      presetsAtom,
      existing.map((p) =>
        p.id === id ? { ...p, name: trimmed, updatedAt: Date.now() } : p,
      ),
    );
    return true;
  },
);

export const deletePresetAtom = atom(null, (get, set, id: string) => {
  const existing = get(presetsAtom);
  set(
    presetsAtom,
    existing.filter((p) => p.id !== id),
  );
  if (get(activePresetIdAtom) === id) {
    set(activePresetIdAtom, '');
  }
});

export const applyPresetAtom = atom(
  null,
  (get, set, id: string): CoverPreset | null => {
    const preset = get(presetsAtom).find((p) => p.id === id);
    if (!preset) return null;
    set(applyPresetDataAtom, sanitizePresetFields(preset.data));
    set(activePresetIdAtom, preset.id);
    return preset;
  },
);

export const mergeImportedPresetsAtom = atom(
  null,
  (get, set, rawPresets: unknown): number => {
    const incoming = sanitizePresets(rawPresets);
    if (incoming.length === 0) return 0;
    const existing = get(presetsAtom);
    const mergedById = new Map<string, CoverPreset>(
      existing.map((preset) => [preset.id, preset]),
    );
    for (const preset of incoming) {
      const prev = mergedById.get(preset.id);
      if (!prev || preset.updatedAt >= prev.updatedAt) {
        mergedById.set(preset.id, preset);
      }
    }
    set(presetsAtom, Array.from(mergedById.values()));
    return incoming.length;
  },
);
