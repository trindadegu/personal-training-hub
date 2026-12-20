import { useState } from "react";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  DIAS,
  DIA_LABEL,
  DIA_SHORT,
  type DiaSemana,
  type TreinoSemana,
  emptyTraining,
} from "@/lib/types";

function normalize(v: TreinoSemana | null | undefined): TreinoSemana {
  const base = emptyTraining();
  if (!v || typeof v !== "object") return base;
  for (const d of DIAS) {
    const day = (v as any)[d];
    if (day && typeof day === "object") {
      base[d] = {
        focus: typeof day.focus === "string" ? day.focus : "",
        exercises: Array.isArray(day.exercises) ? day.exercises : [],
      };
    }
  }
  return base;
}

interface Props {
  value: TreinoSemana;
  onChange: (v: TreinoSemana) => void;
}

export function TrainingEditor({ value, onChange }: Props) {
  const [day, setDay] = useState<DiaSemana>("segunda");
  const safe = normalize(value);

  function updateDay(d: DiaSemana, partial: Partial<TreinoSemana[DiaSemana]>) {
    onChange({ ...safe, [d]: { ...safe[d], ...partial } });
  }

  function addExercise() {
    const cur = safe[day];
    updateDay(day, {
      exercises: [...cur.exercises, { name: "", series: "3", reps: "12", video: "" }],
    });
  }

  function removeExercise(i: number) {
    const cur = safe[day];
    updateDay(day, { exercises: cur.exercises.filter((_, idx) => idx !== i) });
  }

  function updateExercise(i: number, patch: Partial<TreinoSemana[DiaSemana]["exercises"][number]>) {
    const cur = safe[day];
    const next = cur.exercises.map((ex, idx) => (idx === i ? { ...ex, ...patch } : ex));
    updateDay(day, { exercises: next });
  }

  return (
    <Tabs value={day} onValueChange={(v) => setDay(v as DiaSemana)}>
      <TabsList className="grid w-full grid-cols-7">
        {DIAS.map((d) => (
          <TabsTrigger key={d} value={d} className="text-xs px-1">
            {DIA_SHORT[d]}
          </TabsTrigger>
        ))}
      </TabsList>
      {DIAS.map((d) => {
        const dt = safe[d];
        return (
          <TabsContent key={d} value={d} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Foco do dia</Label>
              <Input
                value={dt.focus}
                onChange={(e) => updateDay(d, { focus: e.target.value })}
                placeholder="Ex.: Peito e tríceps"
              />
            </div>
            <div className="space-y-2">
              {dt.exercises.length === 0 && (
                <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Nenhum exercício para {DIA_LABEL[d]}.
                </p>
              )}
              {dt.exercises.map((ex, i) => (
                <Card key={i} className="border-border/60">
                  <CardContent className="grid gap-2 p-3 md:grid-cols-[16px_1fr_80px_80px_1fr_36px] md:items-center">
                    <GripVertical className="hidden h-4 w-4 text-muted-foreground md:block" />
                    <Input
                      value={ex.name}
                      onChange={(e) => updateExercise(i, { name: e.target.value })}
                      placeholder="Exercício"
                    />
                    <Input
                      value={ex.series}
                      onChange={(e) => updateExercise(i, { series: e.target.value })}
                      placeholder="Séries"
                    />
                    <Input
                      value={ex.reps}
                      onChange={(e) => updateExercise(i, { reps: e.target.value })}
                      placeholder="Reps"
                    />
                    <Input
                      value={ex.video ?? ""}
                      onChange={(e) => updateExercise(i, { video: e.target.value })}
                      placeholder="Link do vídeo (opcional)"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeExercise(i)}
                      aria-label="Remover"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Button variant="outline" onClick={addExercise} className="w-full">
              <Plus className="h-4 w-4" /> Adicionar exercício
            </Button>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
