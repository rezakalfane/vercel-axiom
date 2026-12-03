const profile = process.argv[2] ?? "fast";

const started = performance.now();

const response = await fetch(
  "http://localhost:3600/api/chat",
  {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      profile,

      messages: [
        {
          id: "stream-test",
          role: "user",

          parts: [
            {
              type: "text",
              text:
                "Explain how optical dissolved " +
                "oxygen sensors work.",
            },
          ],
        },
      ],
    }),

    signal: AbortSignal.timeout(90000),
  }
);

if (!response.ok || !response.body) {
  console.error("Request failed:", response.status);
  process.exit(1);
}

const headersMs =
  Math.round(performance.now() - started);

const reader = response.body.getReader();
const decoder = new TextDecoder();

let buffer = "";
let firstTextMs = null;
let streamError = false;
let completed = false;

function processEvent(line) {
  if (!line.startsWith("data: ")) {
    return;
  }

  const data = line.slice(6).trim();

  if (data === "[DONE]") {
    completed = true;
    return;
  }

  if (!data) return;

  const event = JSON.parse(data);

  if (
    event.type === "text-delta" &&
    typeof event.delta === "string" &&
    event.delta.length > 0
  ) {
    if (firstTextMs === null) {
      firstTextMs = Math.round(
        performance.now() - started
      );
    }

    process.stdout.write(event.delta);
  }

  if (
    event.type === "error" ||
    event.type === "abort" ||
    event.finishReason === "error"
  ) {
    streamError = true;
  }
}

while (true) {
  const { done, value } = await reader.read();

  if (done) break;

  buffer += decoder.decode(value, {
    stream: true,
  });

  const lines = buffer.split("\n");
  buffer = lines.pop() ?? "";

  for (const line of lines) {
    processEvent(line);
  }
}

buffer += decoder.decode();

if (buffer.trim()) {
  processEvent(buffer);
}

console.log("\n\n--- Streaming metrics ---");
console.log("Profile:", profile);
console.log("Headers received:", headersMs, "ms");
console.log("First generated text:", firstTextMs, "ms");

console.log(
  "Total duration:",
  Math.round(performance.now() - started),
  "ms"
);

if (streamError || !completed || firstTextMs === null) {
  console.error("Streaming test did not complete successfully.");
  process.exitCode = 1;
}
