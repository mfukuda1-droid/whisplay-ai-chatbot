type Emotion = "HAPPY" | "NEUTRAL";

export function createStackChanDisplay() {
  const endpoint = process.env.WHISPLAY_STACKCHAN_MCP_URL?.trim();
  const token = process.env.WHISPLAY_STACKCHAN_MCP_TOKEN?.trim();
  if (!endpoint || !token) return;

  let desired: Emotion | undefined;
  let sending = false;

  async function sendLatest() {
    sending = true;
    while (desired) {
      const emotion = desired;
      try {
        const response = await fetch(endpoint!, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: { name: "set_emotion", arguments: { emotion } },
          }),
          redirect: "error",
          signal: AbortSignal.timeout(2000),
        });
        if (!response.ok) throw new Error("HTTP response rejected");
        const reply = await response.json();
        if (reply.error || !reply.result || reply.result.isError) {
          throw new Error("MCP call rejected");
        }
      } catch {
        console.warn("[StackChan] Could not update the expression");
      }
      if (desired === emotion) break;
    }
    sending = false;
  }

  return (status: string) => {
    const emotion = /^answering(?:\.\.\.)?$/i.test(status) ? "HAPPY" : "NEUTRAL";
    if (desired === emotion) return;
    desired = emotion;
    if (!sending) void sendLatest();
  };
}
