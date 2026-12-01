import { useAtomValue, useSetAtom } from 'jotai';
import {
  Bookmark,
  BookmarkPlus,
  Check,
  ChevronsUpDown,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import {
  currentPresetDataAtom,
  type Department,
  deptShortForm,
  type PresetFields,
} from '@/store/editor';
import {
  activePresetIdAtom,
  applyPresetAtom,
  arePresetFieldsEqual,
  deletePresetAtom,
  presetsAtom,
  renamePresetAtom,
  saveNewPresetAtom,
  suggestPresetName,
  updatePresetAtom,
} from '@/store/presets';

function formatCourseSummary(data: PresetFields): string {
  const course = [data.courseNo.trim(), data.courseTitle.trim()]
    .filter(Boolean)
    .join(' — ');
  return course ? `${course} (${data.type})` : data.type;
}

function formatTeacherSummary(data: PresetFields): string {
  const firstDept = data.teacherDepartment
    ? deptShortForm.get(data.teacherDepartment as Department) ||
      data.teacherDepartment
    : '';
  const first = [
    data.teacherName.trim(),
    data.teacherDesignation.trim(),
    firstDept,
  ]
    .filter(Boolean)
    .join(', ');

  if (!data.secondTeacherName.trim()) return first;

  const secondDept = data.secondTeacherDepartment
    ? deptShortForm.get(data.secondTeacherDepartment as Department) ||
      data.secondTeacherDepartment
    : '';
  const second = [
    data.secondTeacherName.trim(),
    data.secondTeacherDesignation.trim(),
    secondDept,
  ]
    .filter(Boolean)
    .join(', ');

  return first ? `${first} & ${second}` : second;
}

function formatStudentSummary(data: PresetFields): string {
  if (data.manualSubmittedBy) {
    const firstLine = data.manualSubmittedByText
      .split('\n')
      .map((line) => line.trim())
      .find(Boolean);
    return firstLine ? `Manual: ${firstLine}` : 'Manual Input';
  }
  const dept = data.studentDepartment
    ? deptShortForm.get(data.studentDepartment as Department) ||
      data.studentDepartment
    : '';
  return [
    data.studentName.trim(),
    data.studentID.trim(),
    data.studentSection.trim() ? `Sec ${data.studentSection.trim()}` : '',
    data.studentGroup.trim() ? `Group ${data.studentGroup.trim()}` : '',
    dept,
  ]
    .filter(Boolean)
    .join(' · ');
}

function formatCompactSubtitle(data: PresetFields): string {
  return [
    data.courseNo.trim(),
    data.type,
    data.teacherName.trim(),
    data.manualSubmittedBy ? 'Manual student' : data.studentID.trim(),
  ]
    .filter(Boolean)
    .join(' · ');
}

export function PresetsBar() {
  const presets = useAtomValue(presetsAtom);
  const activePresetId = useAtomValue(activePresetIdAtom);
  const currentData = useAtomValue(currentPresetDataAtom);

  const saveNewPreset = useSetAtom(saveNewPresetAtom);
  const updatePreset = useSetAtom(updatePresetAtom);
  const renamePreset = useSetAtom(renamePresetAtom);
  const deletePreset = useSetAtom(deletePresetAtom);
  const applyPreset = useSetAtom(applyPresetAtom);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  const [presetName, setPresetName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatedCardId, setUpdatedCardId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const statusTimerRef = useRef<number | null>(null);
  const updatedCardTimerRef = useRef<number | null>(null);
  const saveInputId = useId();

  const flashStatus = useCallback((message: string) => {
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    setStatusMessage(message);
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
      statusTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
      if (updatedCardTimerRef.current !== null) {
        window.clearTimeout(updatedCardTimerRef.current);
      }
    };
  }, []);

  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? null,
    [presets, activePresetId],
  );

  const isModified = useMemo(() => {
    if (!activePreset) return false;
    return !arePresetFieldsEqual(activePreset.data, currentData);
  }, [activePreset, currentData]);

  const openSaveDialog = () => {
    setPresetName(suggestPresetName(currentData));
    setPickerOpen(false);
    setManageOpen(false);
    setSaveOpen(true);
  };

  const openManageDialog = () => {
    setPickerOpen(false);
    setEditingId(null);
    setConfirmDeleteId(null);
    setManageOpen(true);
  };

  const handleApply = (id: string) => {
    const applied = applyPreset(id);
    if (applied) {
      setPickerOpen(false);
      setManageOpen(false);
      flashStatus('Applied');
    }
  };

  const handleSaveNew = (event: FormEvent) => {
    event.preventDefault();
    const created = saveNewPreset(presetName);
    if (created) {
      setSaveOpen(false);
      flashStatus('Saved');
    }
  };

  const handleUpdateActive = () => {
    if (!activePreset) return;
    const updated = updatePreset(activePreset.id);
    if (updated) {
      setSaveOpen(false);
      flashStatus('Updated');
    }
  };

  const handleUpdateById = (id: string) => {
    const updated = updatePreset(id);
    if (updated) {
      flashStatus('Updated');
      if (updatedCardTimerRef.current !== null) {
        window.clearTimeout(updatedCardTimerRef.current);
      }
      setUpdatedCardId(id);
      updatedCardTimerRef.current = window.setTimeout(() => {
        setUpdatedCardId(null);
        updatedCardTimerRef.current = null;
      }, 1800);
    }
  };

  const startRename = (id: string, currentName: string) => {
    setConfirmDeleteId(null);
    setEditingId(id);
    setEditingName(currentName);
  };

  const commitRename = (id: string) => {
    if (renamePreset({ id, name: editingName })) {
      setEditingId(null);
      setEditingName('');
      flashStatus('Renamed');
    }
  };

  const handleDelete = (id: string) => {
    deletePreset(id);
    setConfirmDeleteId(null);
    if (editingId === id) {
      setEditingId(null);
      setEditingName('');
    }
    flashStatus('Deleted');
  };

  const teacherSummary = formatTeacherSummary(currentData);
  const studentSummary = formatStudentSummary(currentData);
  const courseSummary = formatCourseSummary(currentData);

  return (
    <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
      <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={pickerOpen}
            aria-label="Select saved preset"
            className="h-9 min-w-0 flex-1 justify-between gap-2 px-3 font-normal"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Bookmark className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span
                className={cn(
                  'truncate',
                  !activePreset && 'text-muted-foreground',
                )}
              >
                {activePreset
                  ? activePreset.name
                  : presets.length > 0
                    ? `Select preset (${presets.length})...`
                    : 'No saved presets'}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {statusMessage ? (
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-[11px] text-emerald-700 dark:text-emerald-400">
                  {statusMessage}
                </span>
              ) : (
                activePreset &&
                isModified && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-medium text-[11px] text-amber-700 dark:text-amber-400">
                    Edited
                  </span>
                )
              )}
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popper-anchor-width)] min-w-[260px] p-0"
        >
          <Command>
            {presets.length > 0 && (
              <CommandInput placeholder="Search presets..." className="h-9" />
            )}
            <CommandList>
              {presets.length === 0 ? (
                <div className="px-3 py-4 text-center text-muted-foreground text-xs">
                  Save your course, teacher & student details once so you can
                  switch courses in one click all semester.
                </div>
              ) : (
                <>
                  <CommandEmpty>No preset found.</CommandEmpty>
                  <CommandGroup heading="Saved Presets">
                    {presets.map((preset) => (
                      <CommandItem
                        key={preset.id}
                        value={`${preset.name} ${preset.data.courseNo} ${preset.data.courseTitle} ${preset.data.teacherName} ${preset.data.studentID} ${preset.id}`}
                        onSelect={() => handleApply(preset.id)}
                        className="flex items-start justify-between gap-2 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">
                            {preset.name}
                          </div>
                          <div className="truncate text-muted-foreground text-xs">
                            {formatCompactSubtitle(preset.data)}
                          </div>
                        </div>
                        <Check
                          className={cn(
                            'mt-0.5 h-4 w-4 shrink-0',
                            activePreset?.id === preset.id
                              ? 'opacity-100'
                              : 'opacity-0',
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
            <div className="flex items-center gap-1 border-t p-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 flex-1 justify-start gap-1.5 text-xs"
                onClick={openSaveDialog}
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save current as preset
              </Button>
              {presets.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={openManageDialog}
                >
                  Manage
                </Button>
              )}
            </div>
          </Command>
        </PopoverContent>
      </Popover>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 shrink-0 gap-1.5"
        onClick={openSaveDialog}
        title="Save current details as a preset"
      >
        <BookmarkPlus className="h-4 w-4" />
        <span className="max-sm:sr-only">Save</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-9 w-9 shrink-0"
        onClick={openManageDialog}
        title="Manage saved presets"
        aria-label="Manage presets"
      >
        <SlidersHorizontal className="h-4 w-4" />
      </Button>

      {/* Save / Update Preset Dialog */}
      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save Preset</DialogTitle>
            <DialogDescription>
              Saved in this browser. Stores Student info, Course No./Title,
              Cover Type, and the full Teacher section. Experiment/Assignment
              No., Title, Dates, and Assessment Table are not included.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveNew} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={saveInputId}>Preset Name</Label>
              <Input
                id={saveInputId}
                value={presetName}
                onChange={(e) => setPresetName(e.currentTarget.value)}
                placeholder="e.g. EEE 3102 - Power Electronics Lab"
                autoFocus
              />
            </div>

            <div className="space-y-1.5 rounded-md border bg-muted/40 p-3 text-xs">
              <div className="font-medium text-foreground">
                Included in this preset:
              </div>
              <div className="text-muted-foreground">
                <span className="font-medium text-foreground">Course: </span>
                {courseSummary || 'Not set'}
              </div>
              <div className="text-muted-foreground">
                <span className="font-medium text-foreground">Teacher: </span>
                {teacherSummary || 'Not set'}
              </div>
              <div className="text-muted-foreground">
                <span className="font-medium text-foreground">Student: </span>
                {studentSummary || 'Not set'}
              </div>
            </div>

            <DialogFooter className="gap-2">
              {activePreset && (
                <Button
                  type="button"
                  variant="secondary"
                  className="max-w-full"
                  onClick={handleUpdateActive}
                >
                  <span className="truncate">
                    Update &ldquo;{activePreset.name}&rdquo;
                  </span>
                </Button>
              )}
              <Button type="submit" disabled={!presetName.trim()}>
                {activePreset ? 'Save as New' : 'Save Preset'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Presets Dialog */}
      <Dialog
        open={manageOpen}
        onOpenChange={(open) => {
          setManageOpen(open);
          if (!open) {
            setEditingId(null);
            setConfirmDeleteId(null);
          }
        }}
      >
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Saved Presets ({presets.length})</DialogTitle>
            <DialogDescription>
              Stored locally in your browser. Selecting a preset fills Course,
              Type, Teacher, and Student fields while keeping Experiment No.,
              Title, and Dates untouched.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 space-y-2.5 overflow-y-auto py-1 pr-1">
            {presets.length === 0 ? (
              <div className="rounded-md border border-dashed p-6 text-center text-muted-foreground text-sm">
                <p>No presets saved yet.</p>
                <p className="mt-1 text-xs">
                  Fill in your student, course, and teacher details, then save a
                  preset for quick reuse throughout the semester.
                </p>
              </div>
            ) : (
              presets.map((preset) => {
                const isActive = activePreset?.id === preset.id;
                const isEditing = editingId === preset.id;
                const isConfirmingDelete = confirmDeleteId === preset.id;
                const presetTeacher = formatTeacherSummary(preset.data);
                const presetStudent = formatStudentSummary(preset.data);

                return (
                  <div
                    key={preset.id}
                    className={cn(
                      'rounded-md border p-3 transition-colors',
                      isActive && 'border-primary/50 bg-accent/30',
                    )}
                  >
                    {isEditing ? (
                      <form
                        className="flex items-center gap-1.5"
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitRename(preset.id);
                        }}
                      >
                        <Input
                          value={editingName}
                          onChange={(e) =>
                            setEditingName(e.currentTarget.value)
                          }
                          aria-label="Rename preset"
                          className="h-8 flex-1 text-sm"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                        />
                        <Button
                          type="submit"
                          size="icon"
                          variant="default"
                          className="h-8 w-8 shrink-0"
                          disabled={!editingName.trim()}
                          aria-label="Confirm rename"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 shrink-0"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 font-medium text-sm">
                          <span className="break-words">{preset.name}</span>
                          {isActive && (
                            <span className="ml-2 inline-block rounded bg-primary/10 px-1.5 py-0.5 align-middle font-medium text-[11px] text-primary">
                              Active
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="mt-1.5 space-y-0.5 text-muted-foreground text-xs">
                      <div className="truncate">
                        <span className="font-medium text-foreground">
                          Course:{' '}
                        </span>
                        {formatCourseSummary(preset.data)}
                      </div>
                      {presetTeacher && (
                        <div className="truncate">
                          <span className="font-medium text-foreground">
                            Teacher:{' '}
                          </span>
                          {presetTeacher}
                        </div>
                      )}
                      {presetStudent && (
                        <div className="truncate">
                          <span className="font-medium text-foreground">
                            Student:{' '}
                          </span>
                          {presetStudent}
                        </div>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={isActive ? 'secondary' : 'default'}
                        className="h-7 px-2.5 text-xs"
                        onClick={() => handleApply(preset.id)}
                      >
                        Load
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 px-2.5 text-xs"
                        onClick={() => handleUpdateById(preset.id)}
                        title="Overwrite this preset with the current form values"
                      >
                        {updatedCardId === preset.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            Updated
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-3 w-3" />
                            Overwrite
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 px-2.5 text-xs"
                        onClick={() => startRename(preset.id, preset.name)}
                      >
                        <Pencil className="h-3 w-3" />
                        Rename
                      </Button>

                      {isConfirmingDelete ? (
                        <div className="ml-auto flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            className="h-7 px-2 text-xs"
                            onClick={() => handleDelete(preset.id)}
                          >
                            Confirm delete
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="ml-auto h-7 gap-1 px-2 text-destructive text-xs hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => {
                            setEditingId(null);
                            setConfirmDeleteId(preset.id);
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <DialogFooter className="gap-2 border-t pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={openSaveDialog}
              className="gap-1.5"
            >
              <BookmarkPlus className="h-4 w-4" />
              Save Current as New
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setManageOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
