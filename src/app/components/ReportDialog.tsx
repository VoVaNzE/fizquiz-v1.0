import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  submitReport,
  REPORT_REASON_LABELS,
  ReportReason,
} from "../services/reportService";

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: {
    questionId?: string;
    questionText?: string;
    subjectName?: string;
    topicTitle?: string;
  };
}

const REASON_OPTIONS = Object.entries(REPORT_REASON_LABELS) as [ReportReason, string][];

export function ReportDialog({ open, onOpenChange, context }: ReportDialogProps) {
  const { token } = useAuth();
  const [reason, setReason] = useState<ReportReason>("wrong_answer");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setReason("wrong_answer");
    setComment("");
    onOpenChange(false);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await submitReport(
        {
          reason,
          comment: comment.trim() || undefined,
          questionId: context.questionId,
          questionText: context.questionText,
          subjectName: context.subjectName,
          topicTitle: context.topicTitle,
          pageUrl: window.location.href,
        },
        token
      );
      toast.success("Спасибо! Репорт отправлен, мы посмотрим задание.");
      resetAndClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось отправить репорт");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (submitting ? null : onOpenChange(v))}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Сообщить об ошибке в задании</DialogTitle>
          <DialogDescription>
            Расскажите, что не так — мы посмотрим и поправим.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div>
            <Label className="mb-3">Что не так?</Label>
            <RadioGroup value={reason} onValueChange={(v) => setReason(v as ReportReason)}>
              {REASON_OPTIONS.map(([value, label]) => (
                <div key={value} className="flex items-center gap-2">
                  <RadioGroupItem value={value} id={`reason-${value}`} />
                  <Label htmlFor={`reason-${value}`} className="font-normal">
                    {label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="report-comment">Комментарий (необязательно)</Label>
            <Textarea
              id="report-comment"
              placeholder="Например: правильный ответ должен быть..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={2000}
              rows={4}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={resetAndClose} disabled={submitting}>
            Отмена
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-2 animate-spin" size={16} />}
            Отправить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
