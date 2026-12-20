import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { FileText, Loader2, Download } from "lucide-react";
import { FipiTask } from "../services/fipiService";
import { downloadWorksheet } from "../services/worksheetService";

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

export function WorksheetDownload({
  tasks,
  subjectName,
  topicTitle,
  availableTypes,
}: {
  tasks: FipiTask[];
  subjectName: string;
  topicTitle: string;
  availableTypes: string[];
}) {
  const hasTypes = availableTypes.length > 0;
  const [selectedTypes, setSelectedTypes] = useState<string[]>(availableTypes);
  const [includeAnswers, setIncludeAnswers] = useState(false);
  const [includeImages, setIncludeImages] = useState(true);
  const [busy, setBusy] = useState(false);

  const count = useMemo(() => {
    if (!hasTypes) return tasks.length;
    return tasks.filter((t) => t.answerType && selectedTypes.includes(t.answerType)).length;
  }, [tasks, selectedTypes, hasTypes]);

  const toggleType = (type: string) =>
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );

  const allSelected = hasTypes && selectedTypes.length === availableTypes.length;

  const handleDownload = async () => {
    setBusy(true);
    try {
      await downloadWorksheet({
        subjectName,
        topicTitle,
        tasks,
        types: hasTypes && !allSelected ? selectedTypes : null,
        includeAnswers,
        includeImages,
      });
      toast.success("Файл готов — проверьте загрузки");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось собрать файл");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="gap-0 p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
          <FileText size={22} />
        </span>
        <div>
          <h3 className="text-base">Скачать задания в Word</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Файл .doc для печати или раздачи — с настройкой по типам и ответами по желанию.
          </p>
        </div>
      </div>

      {hasTypes && (
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <Label>Типы заданий</Label>
            <button
              type="button"
              className="text-xs text-primary hover:underline"
              onClick={() =>
                setSelectedTypes(allSelected ? [] : [...availableTypes])
              }
            >
              {allSelected ? "снять все" : "выбрать все"}
            </button>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {availableTypes.map((type) => {
              const typeCount = tasks.filter((t) => t.answerType === type).length;
              return (
                <label
                  key={type}
                  className="flex cursor-pointer select-none items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition-colors hover:border-primary/40 has-[:checked]:border-primary/60 has-[:checked]:bg-secondary/60"
                >
                  <Checkbox
                    checked={selectedTypes.includes(type)}
                    onCheckedChange={() => toggleType(type)}
                  />
                  <span className="flex-1 first-letter:uppercase">{type}</span>
                  <span className="text-xs text-muted-foreground">{typeCount}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-sm">
            С ответами
            <span className="block text-xs text-muted-foreground">
              отдельным списком в конце файла
            </span>
          </span>
          <Switch checked={includeAnswers} onCheckedChange={setIncludeAnswers} />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-sm">
            Вставлять рисунки
            <span className="block text-xs text-muted-foreground">
              графики и схемы из заданий; без них файл собирается быстрее
            </span>
          </span>
          <Switch checked={includeImages} onCheckedChange={setIncludeImages} />
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {count > 0 ? (
            <>
              В файле: <span className="stat-num text-foreground">{count}</span>{" "}
              {plural(count, "задание", "задания", "заданий")}
            </>
          ) : (
            "Выберите хотя бы один тип"
          )}
        </p>
        <Button onClick={handleDownload} disabled={busy || count === 0} className="shrink-0">
          {busy ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
          {busy ? "Собираем…" : "Скачать .doc"}
        </Button>
      </div>
    </Card>
  );
}
