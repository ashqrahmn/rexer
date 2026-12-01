export const NOTE_COLOR_OPTIONS = [
  { id: "default", value: "#FFFFFF", label: "White", token: "var(--color-note-default)" },
  { id: "lavender", value: "#F3E5F5", label: "Lavender", token: "var(--color-note-lavender)" },
  { id: "cream", value: "#FFFDE7", label: "Cream", token: "var(--color-note-cream)" },
  { id: "sky", value: "#E1F5FE", label: "Sky", token: "var(--color-note-sky)" },
  { id: "rose", value: "#FFEBEE", label: "Rose", token: "var(--color-note-rose)" },
];

export const DEFAULT_NOTE_COLOR = NOTE_COLOR_OPTIONS[0].value;

const COLOR_TOKEN_MAP = new Map(
  NOTE_COLOR_OPTIONS.map((option) => [option.value.toUpperCase(), option.token])
);

export const getNoteSurfaceToken = (value) => {
  if (!value || typeof value !== "string") {
    return NOTE_COLOR_OPTIONS[0].token;
  }
  return COLOR_TOKEN_MAP.get(value.toUpperCase()) || NOTE_COLOR_OPTIONS[0].token;
};