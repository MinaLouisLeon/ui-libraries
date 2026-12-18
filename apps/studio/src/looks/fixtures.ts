// Test data shared by the looks tests.

/** A look with parts the Studio doesn't edit: variants, a second preset, a tokens path. */
export const MIXED_LOOK = {
  lookVersion: 1,
  name: "Brand",
  tokens: "./tokens.json",
  components: {
    button: {
      variants: {
        primary: {
          style: { fill: "$color.primary", radius: "$radius.full" },
          effects: [{ effect: "edge-light", params: { mode: "focus" } }],
        },
      },
    },
    "thinking-indicator": {
      presets: {
        default: { params: { dots: 10, size: 32 } },
        compact: { params: { size: 16, speed: 1.4 } },
      },
    },
  },
};
