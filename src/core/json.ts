export function jsonText(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function mcpJson(value: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: jsonText(value),
      },
    ],
  };
}
