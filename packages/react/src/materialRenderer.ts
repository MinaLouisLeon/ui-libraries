import type { MaterialUniforms } from "@mihawksolutions/core";
import {
  MATERIAL_FRAGMENT_GLSL,
  MATERIAL_UNIFORMS,
  MATERIAL_VERTEX_GLSL,
} from "@mihawksolutions/core";

/**
 * One WebGL2 context shared by every MaterialSurface on the page (concept §2: browsers allow only
 * about 16 contexts). Each surface asks it to draw a frame, then copies that frame into its own
 * 2D canvas, which page captures (html-to-image) can read.
 */
export class MaterialRenderer {
  private readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private locations = new Map<string, WebGLUniformLocation | null>();
  private lost = false;

  private constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.lost = true;
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this.setUp();
    });
    this.setUp();
  }

  private static instance: MaterialRenderer | null | undefined;

  /** The shared renderer, or null when the browser has no WebGL2 (then surfaces use CSS). */
  static get(): MaterialRenderer | null {
    if (MaterialRenderer.instance === undefined) {
      const renderer = typeof document === "undefined" ? null : new MaterialRenderer();
      MaterialRenderer.instance = renderer?.gl && renderer.program ? renderer : null;
    }
    return MaterialRenderer.instance;
  }

  /** Forget the shared renderer (tests only: lets a test run without WebGL2). */
  static resetForTests(): void {
    MaterialRenderer.instance = undefined;
  }

  /** False while the GPU context is lost; surfaces show their CSS look until it comes back. */
  get ready(): boolean {
    return !this.lost && this.gl !== null && this.program !== null;
  }

  private setUp(): void {
    const gl = this.canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("[mihawk-ui] material shader:", gl.getShaderInfoLog(shader));
        return null;
      }
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, MATERIAL_VERTEX_GLSL);
    const fragment = compile(gl.FRAGMENT_SHADER, MATERIAL_FRAGMENT_GLSL);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("[mihawk-ui] material program:", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    this.locations = new Map(
      MATERIAL_UNIFORMS.map(({ name }) => [name, gl.getUniformLocation(program, name)]),
    );
    this.gl = gl;
    this.program = program;
  }

  /**
   * Draws one frame into `target` (a 2D canvas already sized to pixelWidth × pixelHeight).
   * Returns false if nothing could be drawn (no context, or it was lost).
   */
  draw(target: CanvasRenderingContext2D, uniforms: MaterialUniforms): boolean {
    const gl = this.gl;
    if (!gl || !this.ready) return false;
    const width = target.canvas.width;
    const height = target.canvas.height;
    if (width === 0 || height === 0) return true;
    // Grow only: resizing a WebGL canvas reallocates its buffers.
    if (this.canvas.width < width) this.canvas.width = width;
    if (this.canvas.height < height) this.canvas.height = height;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const { name, size } of MATERIAL_UNIFORMS) {
      const location = this.locations.get(name) ?? null;
      const value = uniforms[name];
      if (size === 1) gl.uniform1f(location, typeof value === "number" ? value : (value[0] ?? 0));
      else if (size === 2) gl.uniform2fv(location, value as number[]);
      else gl.uniform3fv(location, value as number[]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // The viewport sits at the bottom-left of the (possibly larger) GL canvas.
    target.clearRect(0, 0, width, height);
    target.drawImage(
      this.canvas,
      0,
      this.canvas.height - height,
      width,
      height,
      0,
      0,
      width,
      height,
    );
    return true;
  }
}
