import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import CanvasKitInit from "canvaskit-wasm";
import { describe, expect, it } from "vitest";
import {
  MATERIALS,
  MATERIAL_FRAGMENT_GLSL,
  MATERIAL_SKSL,
  MATERIAL_UNIFORMS,
  approachLight,
  materialLight,
  materialSurface,
  materialUniforms,
  tiltToLight,
} from "../index";

const params = materialSurface.defaults;

describe("material surface: light", () => {
  it("drifts on its own and is the same for the same time", () => {
    expect(materialLight(params, 0, null, false)).toEqual(materialLight(params, 0, null, false));
    expect(materialLight(params, 0, null, false)).not.toEqual(
      materialLight(params, 1500, null, false),
    );
  });

  it("holds still with speed 0 or reduced motion", () => {
    expect(materialLight({ ...params, speed: 0 }, 0, null, false)).toEqual(
      materialLight({ ...params, speed: 0 }, 4000, null, false),
    );
    expect(materialLight(params, 0, null, true)).toEqual(materialLight(params, 4000, null, true));
  });

  it("follows input by `response`, and stays in range", () => {
    const full = materialLight({ ...params, response: 1 }, 0, { x: 0.9, y: -0.4 }, false);
    expect(full.x).toBeCloseTo(0.9);
    expect(full.y).toBeCloseTo(-0.4);
    const none = materialLight({ ...params, response: 0 }, 0, { x: 0.9, y: -0.4 }, false);
    expect(none).toEqual(materialLight(params, 0, null, false));
    const wild = materialLight({ ...params, response: 1 }, 0, { x: 7, y: -9 }, false);
    expect(wild).toEqual({ x: 1, y: -1 });
  });

  it("smooths towards a target without overshooting", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 1, y: -1 };
    const step = approachLight(from, to, 16);
    expect(step.x).toBeGreaterThan(0);
    expect(step.x).toBeLessThan(1);
    expect(approachLight(from, to, 10_000).x).toBeCloseTo(1);
    expect(approachLight(from, to, 0)).toEqual(from);
  });

  it("turns tilt into light: tilting right moves the light right", () => {
    expect(tiltToLight(0, 0.3).x).toBeCloseTo(0.5);
    expect(tiltToLight(0, 5).x).toBe(1);
    expect(tiltToLight(0.3, 0).y).toBeCloseTo(-0.5);
  });
});

describe("material surface: shaders", () => {
  it("both shaders declare exactly the shared uniforms", () => {
    const declared = (source: string) =>
      [...source.matchAll(/^uniform \w+ (\w+);$/gm)].map((match) => match[1]);
    const names = MATERIAL_UNIFORMS.map((u) => u.name);
    expect(declared(MATERIAL_FRAGMENT_GLSL)).toEqual(names);
    expect(declared(MATERIAL_SKSL)).toEqual(names);
  });

  it("uniform values cover every uniform with the right size", () => {
    const values = materialUniforms(params, {
      width: 200,
      height: 60,
      pixelRatio: 2,
      radius: 12,
      timeMs: 1500,
      light: { x: 0.2, y: -0.3 },
      tint: "#2563EB",
    });
    for (const { name, size } of MATERIAL_UNIFORMS) {
      const value = values[name];
      expect(Array.isArray(value) ? value.length : 1, name).toBe(size);
    }
    expect(values.u_material).toBe(0);
    expect(values.u_time).toBe(1.5);
    expect(values.u_tint).toEqual([37 / 255, 99 / 255, 235 / 255]);
  });

  // The real proof that the native (SkSL) shader compiles: Skia's own compiler, via CanvasKit.
  // CanvasKit 0.41.0 is the version React Native Skia 2.14 ships for web; the phone build's
  // Skia can differ slightly. Each material is also drawn and saved as a PNG for review.
  it("the SkSL shader compiles in Skia and draws every material", async () => {
    const CanvasKit = await CanvasKitInit();
    const errors: string[] = [];
    const effect = CanvasKit.RuntimeEffect.Make(MATERIAL_SKSL, (error) => errors.push(error));
    expect(errors).toEqual([]);
    expect(effect).not.toBeNull();
    if (!effect) return;

    const width = 160;
    const height = 56;
    const gap = 16;
    const surface = CanvasKit.MakeSurface(width + gap * 2, (height + gap) * MATERIALS.length + gap);
    if (!surface) throw new Error("CanvasKit surface");
    const canvas = surface.getCanvas();
    canvas.clear(CanvasKit.Color(11, 17, 32, 1));

    MATERIALS.forEach((material, index) => {
      const values = materialUniforms(
        { ...params, material },
        {
          width,
          height,
          pixelRatio: 1,
          radius: 12,
          timeMs: 0,
          light: { x: 0.3, y: -0.4 },
          tint: "#2563EB",
        },
      );
      const flat = MATERIAL_UNIFORMS.flatMap(({ name }) => {
        const value = values[name];
        return Array.isArray(value) ? value : [value];
      });
      const shader = effect.makeShader(flat);
      const paint = new CanvasKit.Paint();
      paint.setShader(shader);
      const top = gap + index * (height + gap);
      canvas.save();
      canvas.translate(gap, top);
      canvas.drawRect(CanvasKit.XYWHRect(0, 0, width, height), paint);
      canvas.restore();
      paint.delete();
      shader.delete();
    });

    const image = surface.makeImageSnapshot();
    const pixels = image.readPixels(0, 0, {
      width: width + gap * 2,
      height: (height + gap) * MATERIALS.length + gap,
      colorType: CanvasKit.ColorType.RGBA_8888,
      alphaType: CanvasKit.AlphaType.Unpremul,
      colorSpace: CanvasKit.ColorSpace.SRGB,
    });
    // The middle of the metal surface is lit and opaque, the background around it is not touched.
    const stride = (width + gap * 2) * 4;
    const at = (x: number, y: number) =>
      Array.from(pixels?.slice(y * stride + x * 4, y * stride + x * 4 + 4) ?? []);
    const metal = at(gap + width / 2, gap + height / 2);
    expect(metal[3]).toBe(255);
    expect((metal[0] ?? 0) + (metal[1] ?? 0) + (metal[2] ?? 0)).toBeGreaterThan(200);
    expect(at(2, 2)).toEqual([11, 17, 32, 255]);

    const png = image.encodeToBytes();
    if (png) {
      const dir = join(tmpdir(), "mihawk-ui");
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "material-surface-sksl.png"), png);
    }
    image.delete();
    surface.delete();
  }, 20_000);
});
