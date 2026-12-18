import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { convertToModelMessages, stepCountIs, streamText, tool, type UIMessage } from "ai";
import { z } from "zod";
import { clickhouse } from "@/lib/clickhouse";

const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });

const SYSTEM = `Você é um analista de reviews da Steam. Responda em português.
Os dados estão no ClickHouse, na tabela steam.reviews (uma linha por review, ~21,7 milhões).
Colunas: app_id, app_name, review_id, language, review (texto), created_at, updated_at (DateTime),
recommended (Bool), votes_helpful, votes_funny, weighted_vote_score, comment_count,
steam_purchase, received_for_free, written_during_early_access (Bool),
author_steamid, author_num_games_owned, author_num_reviews,
author_playtime_forever, author_playtime_last_two_weeks, author_playtime_at_review (em minutos),
author_last_played (DateTime).
Use a tool run_query pra responder. Só SELECT, sempre com LIMIT de no máximo 100.
Evite ler a coluna review sem necessidade, ela é pesada.
Se a query der erro, leia o erro, corrija e tente de novo.`;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: openrouter.chat(process.env.OPENROUTER_MODEL!),
    system: SYSTEM,
    messages: await convertToModelMessages(messages),
    stopWhen: stepCountIs(6),
    tools: {
      run_query: tool({
        description: "Roda uma query SELECT no ClickHouse e devolve as linhas",
        inputSchema: z.object({
          sql: z.string().describe("Query SELECT em SQL do ClickHouse"),
        }),
        execute: async ({ sql }) => {
          const inicio = Date.now();
          try {
            const rs = await clickhouse.query({
              query: sql,
              format: "JSONEachRow",
              clickhouse_settings: {
                max_execution_time: 10,
                wait_end_of_query: 1,
                output_format_json_quote_64bit_integers: 0,
              },
            });
            const rows = await rs.json();
            const header = rs.response_headers["x-clickhouse-summary"];
            const s = JSON.parse((Array.isArray(header) ? header[0] : header) ?? "{}");
            return {
              rows,
              stats: {
                ms: s.elapsed_ns ? Math.round(Number(s.elapsed_ns) / 1e6) : Date.now() - inicio,
                linhasLidas: Number(s.read_rows ?? 0),
                bytesLidos: Number(s.read_bytes ?? 0),
              },
            };
          } catch (e) {
            return { error: e instanceof Error ? e.message : String(e) };
          }
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}