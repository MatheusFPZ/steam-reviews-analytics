"use client";
import type { ToolCallMessagePartProps } from "@assistant-ui/react";

type Saida = {
  rows?: Record<string, unknown>[];
  stats?: { ms: number; linhasLidas: number; bytesLidos: number };
  error?: string;
};

const num = new Intl.NumberFormat("pt-BR");
const mb = (b: number) => (b / 1024 / 1024).toFixed(1) + " MB";

export function RunQueryUI({ args, result, status }: ToolCallMessagePartProps<{ sql: string }, Saida>) {
  if (status.type === "running")
    return <p className="text-sm text-muted-foreground">Consultando o ClickHouse...</p>;
  if (!result) return null;
  if (result.error)
    return <p className="text-sm text-red-500">Erro no SQL, a IA vai corrigir: {result.error.slice(0, 200)}</p>;

  return (
    <div className="my-2 space-y-1 rounded-lg border p-3">
      <pre className="overflow-x-auto text-xs text-muted-foreground">{args.sql}</pre>
      {result.stats && (
        <p className="text-xs">
          ⚡ <b>{result.stats.ms} ms</b> · {num.format(result.stats.linhasLidas)} linhas lidas · {mb(result.stats.bytesLidos)}
        </p>
      )}
    </div>
  );
}