// Test data shared by the looks tests.

/** A look with parts the Studio doesn't edit: effects, a second preset, a tokens path. */
export const MIXED_LOOK = {
  lookVersion: 2,
  name: "Brand",
  tokens: "./tokens.json",
  components: {
    button: {
      overrides: [
        {
          when: { kind: "primary" },
          parts: { root: { fill: "$color.primary", radius: "$radius.full" } },
          effects: [{ effect: "edge-light", params: { mode: "focus" } }],
        },
      ],
    },
    "thinking-indicator": {
      presets: {
        default: { params: { dots: 10, size: 32 } },
        compact: { params: { size: 16, speed: 1.4 } },
      },
    },
  },
};

/** The same look in format 1, as older Studio versions and hand-written files have it. */
export const MIXED_LOOK_V1 = {
  ...MIXED_LOOK,
  lookVersion: 1,
  components: {
    ...MIXED_LOOK.components,
    button: {
      variants: {
        primary: {
          style: { fill: "$color.primary", radius: "$radius.full" },
          effects: [{ effect: "edge-light", params: { mode: "focus" } }],
        },
      },
    },
  },
};
