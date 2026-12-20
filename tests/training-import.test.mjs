import test from "node:test";
import assert from "node:assert/strict";
import {
  applyImportedTraining,
  parseDelimitedText,
  pdfTextToTraining,
  rowsToTraining,
} from "../src/lib/training-import.ts";
import { emptyTraining } from "../src/lib/types.ts";

test("importa CSV brasileiro com cabeçalho e acentos", () => {
  const rows = parseDelimitedText(
    "dia;foco;exercício;séries;repetições\nsegunda;Peito;Supino reto;4;10\nterça;Costas;Puxada;3;12",
  );
  const result = rowsToTraining(rows);
  assert.equal(result.errors.length, 0);
  assert.equal(result.exercises.length, 2);
  assert.equal(result.exercises[1].dia, "terca");
});

test("valida dia e exercício, mantendo linhas boas", () => {
  const result = rowsToTraining([
    ["dia", "exercicio", "series", "repeticoes"],
    ["segunda", "Agachamento", "4", "8"],
    ["feriado", "Supino", "4", "10"],
    ["quarta", "", "3", "12"],
  ]);
  assert.equal(result.exercises.length, 1);
  assert.equal(result.errors.length, 2);
});

test("aplica substituindo ou acrescentando sem perder foco", () => {
  const imported = rowsToTraining([
    ["dia", "foco", "exercicio", "series", "repeticoes"],
    ["segunda", "Peito", "Supino", "4", "10"],
  ]).exercises;
  const current = emptyTraining();
  current.segunda.exercises.push({ name: "Flexão", series: "3", reps: "15" });
  assert.equal(applyImportedTraining(current, imported, "replace").segunda.exercises.length, 1);
  const merged = applyImportedTraining(current, imported, "merge");
  assert.equal(merged.segunda.exercises.length, 2);
  assert.equal(merged.segunda.focus, "Peito");
});

test("extrai exercícios estruturados de texto de PDF", () => {
  const result = pdfTextToTraining(
    "segunda | Peito | Supino reto | 4 | 10\nterca | Costas | Remada | 3 | 12",
  );
  assert.equal(result.exercises.length, 2);
});
