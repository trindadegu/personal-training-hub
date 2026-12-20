import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DIA_LABEL, type TreinoSemana } from "@/lib/types";
import {
  applyImportedTraining,
  parseDelimitedText,
  pdfTextToTraining,
  rowsToTraining,
  TRAINING_IMPORT_TEMPLATE,
  type TrainingImportResult,
} from "@/lib/training-import";
import { uploadTrainingFile } from "@/lib/api/pdfs";

type Kind = "pdf" | "csv" | "xls" | "xlsx";

async function fileToBase64(file: File): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

async function parseFile(file: File, kind: Kind): Promise<TrainingImportResult> {
  if (kind === "csv") return rowsToTraining(parseDelimitedText(await file.text()));
  if (kind === "xls" || kind === "xlsx") {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) return { exercises: [], errors: ["Planilha sem abas."], warnings: [] };
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], {
      header: 1,
      defval: "",
      raw: false,
    }) as unknown[][];
    return rowsToTraining(rows);
  }
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 30); pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    let line = "";
    let lastY: number | null = null;
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        pages.push(line.trim());
        line = "";
      }
      line += `${item.str} | `;
      lastY = y;
    }
    if (line.trim()) pages.push(line.trim());
  }
  return pdfTextToTraining(pages.join("\n"));
}

export function TrainingImport({
  alunoId,
  alunoNome,
  current,
  onApply,
}: {
  alunoId: string;
  alunoNome?: string;
  current: TreinoSemana;
  onApply: (training: TreinoSemana) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [result, setResult] = useState<TrainingImportResult | null>(null);
  const [mode, setMode] = useState<"replace" | "merge">("replace");
  const [keepOriginal, setKeepOriginal] = useState(true);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    result?.exercises.forEach((item) => map.set(item.dia, (map.get(item.dia) ?? 0) + 1));
    return [...map.entries()];
  }, [result]);

  async function choose(selected?: File) {
    if (!selected) return;
    const extension = selected.name.split(".").pop()?.toLowerCase();
    if (!extension || !["pdf", "csv", "xls", "xlsx"].includes(extension)) {
      toast.error("Envie PDF, CSV ou Excel (.xls/.xlsx).");
      return;
    }
    if (selected.size > 12 * 1024 * 1024) {
      toast.error("Arquivo maior que 12 MB.");
      return;
    }
    setLoading(true);
    setFile(selected);
    setKind(extension as Kind);
    setResult(null);
    try {
      setResult(await parseFile(selected, extension as Kind));
    } catch (error) {
      setResult({
        exercises: [],
        errors: [error instanceof Error ? error.message : "Não foi possível ler o arquivo."],
        warnings: [],
      });
    } finally {
      setLoading(false);
    }
  }

  async function apply() {
    if (!file || !kind || !result?.exercises.length) return;
    setApplying(true);
    try {
      if (keepOriginal) {
        await uploadTrainingFile({
          alunoId,
          nome: file.name,
          descricao: `Arquivo original importado para ${alunoNome ?? "o aluno"}`,
          base64: await fileToBase64(file),
          kind,
        });
      }
      onApply(applyImportedTraining(current, result.exercises, mode));
      toast.success("Importação aplicada ao editor", {
        description: "Confira a prévia no treino e clique em Salvar para publicar para o aluno.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao importar arquivo.");
    } finally {
      setApplying(false);
    }
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([TRAINING_IMPORT_TEMPLATE], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "modelo-treino-atlantida.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-base">
          <FileSpreadsheet className="h-5 w-5 text-primary" /> Importar treino de arquivo
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Envie a ficha em Excel, CSV ou PDF. Você confere a prévia antes de aplicar; nada muda para
          o aluno até clicar em Salvar.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 px-4 py-3 text-sm font-medium hover:border-primary/40">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {file ? file.name : "Selecionar PDF, CSV ou Excel"}
            <input
              type="file"
              accept=".pdf,.csv,.xls,.xlsx,application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              disabled={loading || applying}
              onChange={(event) => void choose(event.target.files?.[0])}
            />
          </label>
          <Button type="button" variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4" /> Baixar modelo CSV
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Colunas recomendadas: dia; foco; exercício; séries; repetições; vídeo. No PDF, use uma
          linha por exercício com colunas separadas por | ou ;. PDF escaneado/foto precisa de OCR e
          pode ser apenas anexado.
        </p>

        {result && (
          <div className="space-y-3">
            {result.exercises.length > 0 ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {result.exercises.length} exercícios reconhecidos
                </p>
                <p className="mt-1 text-muted-foreground">
                  {counts
                    .map(([dia, count]) => `${DIA_LABEL[dia as keyof typeof DIA_LABEL]}: ${count}`)
                    .join(" · ")}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
                Nenhum exercício foi reconhecido para importar automaticamente.
              </div>
            )}
            {[...result.errors, ...result.warnings].slice(0, 8).map((message) => (
              <p key={message} className="flex gap-2 text-xs text-muted-foreground">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" /> {message}
              </p>
            ))}
            {result.exercises.length > 0 && (
              <>
                <div className="max-h-56 overflow-auto rounded-xl border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted">
                      <tr>
                        <th className="p-2">Dia</th>
                        <th className="p-2">Foco</th>
                        <th className="p-2">Exercício</th>
                        <th className="p-2">Séries</th>
                        <th className="p-2">Reps</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.exercises.slice(0, 50).map((item) => (
                        <tr key={`${item.sourceRow}-${item.name}`} className="border-t">
                          <td className="p-2">{DIA_LABEL[item.dia]}</td>
                          <td className="p-2">{item.foco}</td>
                          <td className="p-2 font-medium">{item.name}</td>
                          <td className="p-2">{item.series}</td>
                          <td className="p-2">{item.reps}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={mode === "replace"}
                      onChange={() => setMode("replace")}
                    />
                    Substituir treino atual
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={mode === "merge"}
                      onChange={() => setMode("merge")}
                    />
                    Acrescentar ao treino atual
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={keepOriginal}
                      onChange={(e) => setKeepOriginal(e.target.checked)}
                    />
                    Anexar arquivo original ao aluno
                  </label>
                </div>
                <Button onClick={apply} disabled={applying}>
                  {applying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Aplicar importação ao editor
                </Button>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
