import { cancelFrame, frame } from "motion/react";
import { Mesh, Program, Renderer, Texture, Triangle } from "ogl";
import { isPlaying, subscribe } from "./motion-store";
import { fragments, vertex, type ShaderName } from "./shaders";

// One WebGL context draws every surface. Each surface is a plain 2D canvas
// that receives a copy, so the page never runs into the browser's limit on
// contexts, and anything off screen costs nothing.

const FRAME_MS = 1000 / 30; // the light moves slowly; 30 fps is plenty
const MAX_PIXELS = 1_100_000;
const MAX_LETTER_PIXELS = 3_000_000; // letters need sharp edges, and are cheap to fill
const FADE = 0.34; // length of the fade behind a title, as a share of the height
const START_TIME = 12; // seconds into the animation, also the still frame

type SurfaceOptions = {
  shader: ShaderName;
  kind?: number;
  /**
   * Selector for text. A sky stays light behind it, and "letters" fills it with
   * colour. The text itself is the fallback.
   */
  text?: string;
  /** Also mirrors that text in the water. Its words need data-word. */
  mirror?: boolean;
};

type Surface = SurfaceOptions & {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  visible: boolean;
  dirty: boolean;
  params: { horizon: number; flutes: number; glow: number; veil: number; lag: number; backlight: number };
  /** The text in front of the scene, and how far down it has sunk, in pixels. */
  source: HTMLElement | null;
  sunk: number;
  /** How far the material may slide behind its frame, and where it is, in pixels. */
  drift: number;
  pan: number;
  /** Where the dark behind a title starts and ends, from 0 to 1. */
  fade: [number, number];
  word: Texture | null;
  /** Where the text is in the scene: left, top, width, height, from 0 to 1. */
  wordBox: [number, number, number, number];
  /** The shape of the letters, for "letters". */
  mask: HTMLCanvasElement | null;
};

function sunkBy(text: HTMLElement): number {
  const { transform } = getComputedStyle(text);
  return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
}

/**
 * A material sits a little further away than its frame, like a view through a
 * window: it trails the page, from -drift as the frame comes in at the bottom of
 * the screen, through 0 in the middle, to +drift as it leaves at the top.
 */
function panOf({ canvas, height, drift }: Surface): number {
  const middle = canvas.getBoundingClientRect().top + height / 2;
  const progress = (window.innerHeight / 2 - middle) / ((window.innerHeight + height) / 2);
  return Math.max(-1, Math.min(1, progress)) * drift;
}

class Engine {
  private renderer = new Renderer({ dpr: 1, alpha: false, depth: false, webgl: 2 });
  private gl = this.renderer.gl;
  private geometry = new Triangle(this.gl);
  private blank = new Texture(this.gl);
  private meshes = new Map<ShaderName, Mesh>();
  private surfaces = new Set<Surface>();
  private running = false;
  private previous = 0;
  private pace = 16; // average milliseconds between frames
  private last = 0;
  private time = START_TIME;
  private quality = 1;
  private slowFrames = 0;
  private lost = false;
  private settling = 0;

  constructor() {
    if (!this.renderer.isWebgl2) throw new Error("WebGL 2 is not available");
    this.renderer.setSize(1, 1);
    subscribe(() => this.wake());
    // While paused, the water still has to follow text that moves with the scroll.
    const follow = () => {
      if (isPlaying()) return;
      this.settling = 3;
      this.wake();
    };
    window.addEventListener("scroll", follow, { passive: true });
    this.gl.canvas.addEventListener("webglcontextlost", () => {
      // The 2D canvases keep their last picture, so the page still looks right.
      this.lost = true;
      cancelFrame(this.tick);
    });
  }

  add(canvas: HTMLCanvasElement, options: SurfaceOptions): () => void {
    const context = canvas.getContext("2d", { alpha: options.shader === "letters" });
    if (!context) return () => {};
    const surface: Surface = {
      ...options,
      canvas,
      context,
      width: 0,
      height: 0,
      visible: false,
      dirty: true,
      params: { horizon: 0.66, flutes: 0, glow: 0.25, veil: 0, lag: 0, backlight: 0 },
      source: null,
      sunk: 0,
      drift: 0,
      pan: 0,
      fade: [0.46, 0.8],
      word: null,
      wordBox: [0, 0, 1, 1],
      mask: null,
    };
    this.surfaces.add(surface);

    const resize = new ResizeObserver(() => {
      this.measure(surface);
      this.wake();
    });
    const watch = new IntersectionObserver(([entry]) => {
      surface.visible = entry.isIntersecting;
      surface.dirty = true;
      this.wake();
    });
    resize.observe(canvas);
    watch.observe(canvas);
    void document.fonts.ready.then(() => {
      if (!this.surfaces.has(surface)) return;
      this.measure(surface);
      this.wake();
    });

    return () => {
      resize.disconnect();
      watch.disconnect();
      this.surfaces.delete(surface);
      if (surface.word) this.gl.deleteTexture(surface.word.texture);
    };
  }

  private measure(surface: Surface) {
    const { canvas } = surface;
    surface.width = canvas.clientWidth;
    surface.height = canvas.clientHeight;
    surface.dirty = true;
    surface.mask = null;
    if (surface.shader === "letters" && surface.text) {
      surface.source = document.querySelector<HTMLElement>(surface.text);
    }
    // The scene is set in CSS, so media queries can change it.
    const style = getComputedStyle(canvas);
    surface.drift = parseFloat(style.getPropertyValue("--drift")) || 0;
    if (surface.shader !== "sky") {
      this.measureTitle(surface);
      return;
    }
    const read = (name: string, fallback: number) => {
      const value = parseFloat(style.getPropertyValue(name));
      return Number.isNaN(value) ? fallback : value;
    };
    surface.params = {
      horizon: read("--horizon", 0.66),
      flutes: read("--flutes", 0),
      glow: read("--glow", 0.25),
      veil: read("--veil", 0),
      lag: read("--lag", 0),
      backlight: 0,
    };
    const text = surface.text ? document.querySelector<HTMLElement>(surface.text) : null;
    surface.source = text;
    if (!text || !surface.width || !surface.height) return;
    // Everything here is measured with the text standing, wherever it is now.
    surface.sunk = sunkBy(text);
    const box = text.getBoundingClientRect();
    const scene = canvas.getBoundingClientRect();
    const top = box.top - surface.sunk - scene.top;
    surface.wordBox = [
      (box.left - scene.left) / surface.width,
      top / surface.height,
      box.width / surface.width,
      box.height / surface.height,
    ];
    surface.params.backlight = surface.params.horizon - top / surface.height + 0.02;
    if (surface.mirror) this.drawWord(surface, text);
  }

  /** Panels change height, so the dark follows the title and is deep enough at its top. */
  private measureTitle(surface: Surface) {
    const title = surface.canvas.closest("button")?.querySelector(".display");
    if (!title || !surface.height) return;
    const gap = title.getBoundingClientRect().top - surface.canvas.getBoundingClientRect().top;
    const start = Math.max(0, gap / surface.height - FADE * 0.68);
    surface.fade = [start, start + FADE];
  }

  private drawWord(surface: Surface, source: HTMLElement) {
    const scale = Math.min(1, 1400 / surface.width);
    const image = document.createElement("canvas");
    image.width = Math.round(surface.width * scale);
    image.height = Math.round(surface.height * scale);
    const context = image.getContext("2d");
    if (!context) return;
    context.fillRect(0, 0, image.width, image.height);
    context.scale(scale, scale);
    this.drawText(context, source, surface.canvas, surface.sunk);
    surface.word ??= new Texture(this.gl, { generateMipmaps: false, flipY: false });
    surface.word.image = image;
    surface.word.needsUpdate = true;
  }

  /** Draws the words in white, where they are on the page relative to the canvas. */
  private drawText(
    context: CanvasRenderingContext2D,
    source: HTMLElement,
    canvas: HTMLCanvasElement,
    sunk: number,
  ) {
    context.fillStyle = "#fff";
    const origin = canvas.getBoundingClientRect();
    for (const word of source.querySelectorAll("[data-word]")) {
      const style = getComputedStyle(word);
      const box = word.getBoundingClientRect();
      const text = word.textContent ?? "";
      // Drawn at one size and scaled. The font must have a single fixed style: Safari
      // on iPhone ignores widths here, and the letters would not match the text.
      const size = parseFloat(style.fontSize) / 200;
      context.font = `${style.fontWeight} 200px ${style.fontFamily}`;
      const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
        context.measureText(text);
      // Inline boxes hug the font. Block ones are one line tall, with the font centred.
      const middle = box.top - sunk - origin.top + box.height / 2;
      context.save();
      context.translate(box.left - origin.left, middle + ((ascent - descent) / 2) * size);
      context.scale(size, size);
      context.fillText(style.textTransform === "uppercase" ? text.toUpperCase() : text, 0, 0);
      context.restore();
    }
  }

  /** Cuts the picture on a "letters" canvas to the shape of its text. */
  private cut({ canvas, context, text, mask, width }: Surface): HTMLCanvasElement | null {
    if (mask?.width !== canvas.width || mask.height !== canvas.height) {
      const source = text ? document.querySelector<HTMLElement>(text) : null;
      mask = document.createElement("canvas");
      mask.width = canvas.width;
      mask.height = canvas.height;
      const shape = mask.getContext("2d");
      if (!source || !shape) return null;
      shape.scale(canvas.width / width, canvas.width / width);
      this.drawText(shape, source, canvas, 0); // the canvas moves with the text
    }
    context.globalCompositeOperation = "destination-in";
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = "source-over";
    return mask;
  }

  private wake() {
    if (this.running || this.lost) return;
    this.last = 0;
    this.previous = 0;
    this.next();
  }

  /** After Motion has moved the text, so the reflection never trails it by a frame. */
  private next() {
    this.running = true;
    frame.postRender(this.tick);
  }

  private tick = ({ timestamp: now }: { timestamp: number }) => {
    this.running = false;
    if (this.previous) this.pace += (Math.min(now - this.previous, 100) - this.pace) * 0.1;
    this.previous = now;
    const playing = isPlaying();
    const visible = [...this.surfaces].filter((s) => s.visible && s.width && s.height);
    const elapsed = this.last ? now - this.last : FRAME_MS;
    const due = elapsed >= FRAME_MS - 3;

    if (due) {
      if (playing) {
        this.time += Math.min(elapsed, 100) / 1000;
        this.adapt(elapsed);
      }
      this.last = now;
    }
    for (const surface of visible) {
      if (surface.source) {
        const sunk = sunkBy(surface.source);
        // Text that moves with the scroll needs every frame, not 30 a second, unless
        // the device is already struggling.
        if (sunk !== surface.sunk && (!playing || this.pace < 22)) surface.dirty = true;
        surface.sunk = sunk;
      }
      if (surface.drift) {
        const pan = panOf(surface);
        if (Math.abs(pan - surface.pan) > 0.2) {
          surface.pan = pan;
          if (!playing || this.pace < 22) surface.dirty = true;
        }
      }
      if ((due && playing) || surface.dirty) this.draw(surface);
    }
    if (visible.length && (playing || this.settling-- > 0)) this.next();
  };

  /** Lowers the resolution on devices that cannot keep up. */
  private adapt(elapsed: number) {
    this.slowFrames = elapsed > 55 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 12 && this.quality > 0.35) {
      this.quality *= 0.75;
      this.slowFrames = 0;
    }
  }

  private mesh(name: ShaderName): Mesh {
    let mesh = this.meshes.get(name);
    if (!mesh) {
      const program = new Program(this.gl, {
        vertex,
        fragment: fragments[name],
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uRes: { value: [1, 1] },
          uTime: { value: 0 },
          uKind: { value: 0 },
          uHorizon: { value: 0 },
          uFlutes: { value: 0 },
          uGlow: { value: 0 },
          uVeil: { value: 0 },
          uBacklight: { value: 0 },
          uSunk: { value: 0 },
          uDrift: { value: 0 },
          uPan: { value: 0 },
          uFade: { value: [0.46, 0.8] },
          uHasWord: { value: 0 },
          uWord: { value: this.blank },
          uWordBox: { value: [0, 0, 1, 1] },
          uSize: { value: [1, 1] },
          uPlace: { value: [0, 0, 1] },
        },
      });
      mesh = new Mesh(this.gl, { geometry: this.geometry, program });
      this.meshes.set(name, mesh);
    }
    return mesh;
  }

  private draw(surface: Surface) {
    const { canvas, context, params } = surface;
    const area = surface.width * surface.height;
    const density =
      surface.shader === "letters"
        ? Math.min(window.devicePixelRatio, 3, Math.sqrt(MAX_LETTER_PIXELS / area))
        : Math.min(window.devicePixelRatio, 1.5, Math.sqrt(MAX_PIXELS / area)) * this.quality;
    const width = Math.max(1, Math.round(surface.width * density));
    const height = Math.max(1, Math.round(surface.height * density));
    const target = this.gl.canvas;
    if (target.width < width || target.height < height) {
      this.renderer.setSize(Math.max(target.width, width), Math.max(target.height, height));
    }

    const mesh = this.mesh(surface.shader);
    const uniforms = mesh.program.uniforms;
    uniforms.uRes.value = [width, height];
    uniforms.uTime.value = this.time;
    uniforms.uKind.value = surface.kind ?? 0;
    uniforms.uHorizon.value = params.horizon;
    uniforms.uFlutes.value = params.flutes;
    uniforms.uGlow.value = params.glow;
    uniforms.uVeil.value = params.veil;
    uniforms.uBacklight.value = params.backlight;
    uniforms.uSunk.value = surface.sunk / surface.height;
    uniforms.uDrift.value = (surface.sunk / surface.height) * params.lag;
    uniforms.uFade.value = surface.fade;
    uniforms.uPan.value = surface.drift ? surface.pan / surface.height : 0;
    uniforms.uHasWord.value = surface.word ? 1 : 0;
    uniforms.uWord.value = surface.word ?? this.blank;
    uniforms.uWordBox.value = surface.wordBox;
    uniforms.uSize.value = [surface.width, surface.height];
    if (surface.shader === "letters") {
      // The sky behind the same text knows where the shore is.
      const scene = [...this.surfaces].find((s) => s.shader === "sky" && s.text === surface.text);
      const [left, top] = scene?.wordBox ?? [0, 0];
      uniforms.uHorizon.value = scene?.params.horizon ?? 9;
      uniforms.uPlace.value = scene
        ? [left * scene.width, top * scene.height + surface.sunk, scene.height || 1]
        : [0, 0, 1];
    }
    this.renderer.setViewport(width, height);
    mesh.draw();

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.drawImage(target, 0, target.height - height, width, height, 0, 0, width, height);
    if (surface.shader === "letters") surface.mask = this.cut(surface);
    surface.dirty = false;
    canvas.dataset.ready = "true";
  }
}

let engine: Engine | null | undefined;

/** Returns a cleanup function. Without WebGL 2 the CSS background stays. */
export function addSurface(canvas: HTMLCanvasElement, options: SurfaceOptions): () => void {
  if (engine === undefined) {
    try {
      engine = new Engine();
    } catch {
      engine = null;
    }
  }
  return engine ? engine.add(canvas, options) : () => {};
}
