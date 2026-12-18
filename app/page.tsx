"use client";
import { AssistantRuntimeProvider, AuiConfig, Tools, type Toolkit } from "@assistant-ui/react";
import { useChatRuntime, AssistantChatTransport } from "@assistant-ui/ai-sdk";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { RunQueryUI } from "@/components/run-query-ui";

const toolkit: Toolkit = {
  run_query: { type: "backend", display: "standalone", render: RunQueryUI },
};

export default function Page() {
  const runtime = useChatRuntime({
    transport: new AssistantChatTransport({ api: "/api/chat" }),
  });
  const config = AuiConfig({ tools: Tools({ toolkit }) });

  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      <main className="h-dvh">
        <Thread />
      </main>
    </AssistantRuntimeProvider>
  );
}