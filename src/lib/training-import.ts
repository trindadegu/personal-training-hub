import { DIAS, emptyTraining, type DiaSemana, type TreinoSemana } from "./types.ts";

export interface ImportedExercise {
  dia: DiaSemana;
  foco: string;
  name: string;
  series: string;
  reps: string;
  video?: string;
  sourceRow: number;
}
export interface TrainingImportResult {
  exercises: ImportedExercise[];
  errors: string[];
  warnings: string[];
}

const normalize = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const DAY_ALIASES: Record<string, DiaSemana> = {
  segunda: "segunda",
  "segunda-feira": "segunda",
  seg: "segunda",
  "dia 1": "segunda",
  a: "segunda",
  terca: "terca",
  "terca-feira": "terca",
  ter: "terca",
  "dia 2": "terca",
  b: "terca",
  quarta: "quarta",
  "quarta-feira": "quarta",
  qua: "quarta",
  "dia 3": "quarta",
  c: "quarta",
  quinta: "quinta",
  "quinta-feira": "quinta",
  qui: "quinta",
  "dia 4": "quinta",
  d: "quinta",
  sexta: "sexta",
  "sexta-feira": "sexta",
  sex: "sexta",
  "dia 5": "sexta",
  e: "sexta",
  sabado: "sabado",
  sab: "sabado",
  "dia 6": "sabado",
  f: "sabado",
  domingo: "domingo",
  dom: "domingo",
  "dia 7": "domingo",
  g: "domingo",
};

export function parseDia(value: unknown): DiaSemana | null {
  const text = normalize(value).replace(/^treino\s+/, "");
  if (DAY_ALIASES[text]) return DAY_ALIASES[text];
  for (const [alias, dia] of Object.entries(DAY_ALIASES)) {
    if (alias.length > 2 && text.includes(alias)) return dia;
  }
  return null;
}

function splitDelimited(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

export function parseDelimitedText(text: string): unknown[][] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (!lines.length) return [];
  const candidates = [";", ",", "\t", "|"];
  const delimiter = candidates.sort(
    (a, b) => splitDelimited(lines[0], b).length - splitDelimited(lines[0], a).length,
  )[0];
  return lines.map((line) => splitDelimited(line, delimiter));
}

const HEADER_ALIASES: Record<string, string[]> = {
  dia: ["dia", "dia da semana", "treino", "sessao", "divisao"],
  foco: ["foco", "grupo", "grupo muscular", "musculo", "objetivo"],
  name: ["exercicio", "nome", "movimento", "atividade"],
  series: ["series", "serie", "sets", "qtd series", "quantidade de series"],
  reps: ["repeticoes", "reps", "rep", "repeticao", "carga/reps"],
  video: ["video", "link", "url", "youtube"],
};

function headerIndexes(row: unknown[]): Record<string, number> | null {
  const normalized = row.map(normalize);
  const indexes: Record<string, number> = {};
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const index = normalized.findIndex((cell) => aliases.includes(cell));
    if (index >= 0) indexes[field] = index;
  }
  return indexes.name !== undefined ? indexes : null;
}

export function rowsToTraining(rows: unknown[][]): TrainingImportResult {
  const exercises: ImportedExercise[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!rows.length) return { exercises, errors: ["Arquivo vazio."], warnings };
  let indexes = headerIndexes(rows[0]);
  const start = indexes ? 1 : 0;
  if (!indexes) {
    // Ordem simples aceita sem cabeçalho: dia; foco; exercício; séries; reps; vídeo.
    indexes = { dia: 0, foco: 1, name: 2, series: 3, reps: 4, video: 5 };
    warnings.push(
      "Sem cabeçalho reconhecido: usando a ordem dia, foco, exercício, séries, repetições, vídeo.",
    );
  }
  let currentDia: DiaSemana | null = null;
  let currentFocus = "";
  rows.slice(start).forEach((row, offset) => {
    const sourceRow = start + offset + 1;
    if (!row.some((cell) => String(cell ?? "").trim())) return;
    const get = (field: string) =>
      indexes?.[field] === undefined ? "" : String(row[indexes[field]] ?? "").trim();
    const rawDia = get("dia");
    const parsedDia = parseDia(rawDia);
    const dia = parsedDia ?? (rawDia ? null : currentDia);
    if (parsedDia) currentDia = parsedDia;
    const foco = get("foco") || currentFocus;
    if (get("foco")) currentFocus = foco;
    const name = get("name");
    if (!dia) {
      errors.push(`Linha ${sourceRow}: dia não reconhecido.`);
      return;
    }
    if (!name) {
      errors.push(`Linha ${sourceRow}: exercício vazio.`);
      return;
    }
    if (name.length > 160) {
      errors.push(`Linha ${sourceRow}: nome do exercício muito longo.`);
      return;
    }
    const video = get("video");
    if (video && !/^https?:\/\//i.test(video))
      warnings.push(`Linha ${sourceRow}: link de vídeo ignorado por não ser http(s).`);
    exercises.push({
      dia,
      foco,
      name,
      series: get("series") || "3",
      reps: get("reps") || "10",
      video: /^https?:\/\//i.test(video) ? video : undefined,
      sourceRow,
    });
  });
  if (exercises.length > 500) errors.push("Limite de 500 exercícios por importação excedido.");
  return { exercises: exercises.slice(0, 500), errors, warnings };
}

/** Extrai linhas simples de texto de PDF: "Segunda | Peito | Supino | 4 | 10". */
export function pdfTextToTraining(text: string): TrainingImportResult {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const rows = lines
    .filter((line) => /[;|\t]/.test(line) || parseDia(line.split(/\s{2,}/)[0]))
    .map((line) =>
      /[;|\t]/.test(line)
        ? splitDelimited(line, line.includes("|") ? "|" : line.includes(";") ? ";" : "\t")
        : line.split(/\s{2,}/),
    );
  const result = rowsToTraining(rows);
  if (!result.exercises.length) {
    result.errors.push(
      "Não encontrei exercícios estruturados no PDF. Use colunas separadas por | ou ;, ou importe CSV/Excel. O PDF ainda pode ser anexado ao aluno.",
    );
  }
  return result;
}

export function applyImportedTraining(
  current: TreinoSemana,
  imported: ImportedExercise[],
  mode: "replace" | "merge",
): TreinoSemana {
  const next = mode === "replace" ? emptyTraining() : structuredClone(current);
  for (const dia of DIAS) {
    const items = imported.filter((item) => item.dia === dia);
    if (!items.length) continue;
    if (items[0].foco) next[dia].focus = items[0].foco;
    next[dia].exercises.push(
      ...items.map(({ name, series, reps, video }) => ({ name, series, reps, video })),
    );
  }
  return next;
}

export const TRAINING_IMPORT_TEMPLATE =
  "dia;foco;exercicio;series;repeticoes;video\nsegunda;Peito e tríceps;Supino reto;4;10;\nsegunda;Peito e tríceps;Tríceps corda;3;12;\nterca;Costas e bíceps;Puxada frontal;4;10;\n";
