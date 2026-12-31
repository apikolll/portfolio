import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { projects, site } from "../src/content/site";

const [first, second] = projects;

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

const fullProject = (page: Page, title: string) =>
  page.getByRole("link", { name: new RegExp(`See the full project.*${title}`) });
const heroCanvas = (page: Page) => page.locator("canvas").first();
const picture = (page: Page) =>
  heroCanvas(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

test("home page draws its background without errors", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(site.role);
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  expect(errors).toEqual([]);
});

test("opening a project swaps the notes and links to its page", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("button", { name: second.title });
  await expect(page.getByText(first.problem)).toBeVisible();
  await panel.click();
  await expect(panel).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(second.problem)).toBeVisible();
  await expect(page.getByText(first.problem)).toHaveCount(0);

  await fullProject(page, second.title).click();
  await expect(page).toHaveURL(`/work/${second.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(second.title);
});

test("each row keeps its own project open", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#work h3")).toHaveCount(projects.length);
  const [nexea, other] = projects.filter(({ company }) => company === "NEXEA");
  await page.getByRole("button", { name: other.title }).click();
  await expect(page.getByText(other.problem)).toBeVisible();
  await expect(page.getByText(nexea.problem)).toHaveCount(0);
  await expect(page.getByText(first.problem)).toBeVisible();
  await fullProject(page, other.title).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(other.title);
});

test("Back returns home after opening a project from the hero", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "See selected work" }).click();
  await expect(page).toHaveURL("/#work");
  await fullProject(page, first.title).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(first.title);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(site.role);
});

test("Back still works after using the skip link", async ({ page }) => {
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
  await fullProject(page, first.title).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(first.title);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(site.role);
});

test("a menu link scrolls every time it is used", async ({ page }) => {
  await page.goto("/");
  const contact = page.getByRole("navigation").getByRole("link", { name: "Contact" });
  for (let i = 0; i < 2; i++) {
    await contact.click();
    await expect(page.locator("#contact")).toBeInViewport({ ratio: 0.5 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator("#contact")).not.toBeInViewport();
  }
});

const material = (page: Page) =>
  page.locator("#work canvas").first().evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
const placePanels = (page: Page, share: number) =>
  page.evaluate((share) => {
    const { top, height } = document.querySelector("#work h3")!.getBoundingClientRect();
    window.scrollBy({ top: top + height / 2 - window.innerHeight * share, behavior: "instant" });
  }, share);

test("project materials slide with the scroll while their light is paused", async ({ page }) => {
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  await page.getByRole("button", { name: "Pause the background" }).click();
  await placePanels(page, 0.8);
  await expect(page.locator("#work canvas").first()).toHaveAttribute("data-ready", "true");
  await page.waitForTimeout(500);
  const low = await material(page);
  await placePanels(page, 0.3);
  await expect.poll(() => material(page)).not.toBe(low);
  await placePanels(page, 0.8);
  await expect.poll(() => material(page)).toBe(low);
});

test("project materials stay put with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await placePanels(page, 0.8);
  await expect(page.locator("#work canvas").first()).toHaveAttribute("data-ready", "true");
  await page.waitForTimeout(500);
  const low = await material(page);
  await placePanels(page, 0.3);
  await page.waitForTimeout(500);
  expect(await material(page)).toBe(low);
});

test("the coloured letters are exactly as wide as the real text", async ({ page }) => {
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  const widths = await page.locator("#headline [data-word]").evaluateAll((words) =>
    words.map((word) => {
      const style = getComputedStyle(word);
      const range = document.createRange();
      range.selectNodeContents(word);
      const context = document.createElement("canvas").getContext("2d")!;
      // No width keyword: Safari on iPhone ignores it on a canvas.
      context.font = `${style.fontWeight} 200px ${style.fontFamily}`;
      const drawn = context.measureText(word.textContent!.toUpperCase()).width / 200;
      return drawn / (range.getBoundingClientRect().width / parseFloat(style.fontSize));
    }),
  );
  expect(widths).toHaveLength(3);
  for (const ratio of widths) expect(ratio).toBeCloseTo(1, 1);
});

test("the mouse wheel glides, and a press or a new page stops it", async ({ page, isMobile }) => {
  test.skip(isMobile, "touch screens keep their own scrolling");
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.waitForTimeout(1500); // the first frames are slow while shaders compile
  const top = () => page.evaluate(() => window.scrollY);
  await page.evaluate(() => {
    const seen = new Set<number>();
    window.addEventListener("scroll", () => {
      seen.add(Math.round(window.scrollY));
      document.documentElement.dataset.steps = String(seen.size);
    });
  });
  await page.mouse.move(700, 500);
  await page.mouse.wheel(0, 600);
  await expect.poll(top).toBeGreaterThan(597);
  expect(Number(await page.locator("html").getAttribute("data-steps"))).toBeGreaterThan(1); // an unsmoothed wheel moves once

  await page.mouse.wheel(0, 5000);
  await page.waitForTimeout(120);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(100);
  const stopped = await top();
  await page.waitForTimeout(600);
  expect(Math.abs((await top()) - stopped)).toBeLessThan(2);

  await fullProject(page, first.title).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.mouse.wheel(0, 400);
  await fullProject(page, first.title).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(first.title);
  await page.waitForTimeout(800);
  expect(await top()).toBe(0);
});

test("scrolling is not smoothed with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});

test("opening a project brings its notes into view", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "See selected work" }).click();
  for (const project of [projects[2], second]) {
    await page.getByRole("button", { name: project.title }).click();
    await expect(page.getByText(project.problem)).toBeInViewport({ ratio: 0.5 });
  }
});

test("the first project is readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://localhost:3100/");
  for (const text of [first.title, first.problem]) {
    const opacity = await page
      .getByText(text)
      .first()
      .evaluate((element) => {
        let value = 1;
        for (let node: Element | null = element; node; node = node.parentElement) {
          value *= Number(getComputedStyle(node).opacity);
        }
        return value;
      });
    expect(opacity, text).toBe(1);
  }
  expect(await sunk(page, "#email")).toBe(0);
  await context.close();
});

test("a pressed panel stays where it was on small screens", async ({ page, isMobile }) => {
  test.skip(!isMobile, "panels are only stacked on small screens");
  await page.goto("/");
  const panel = page.getByRole("button", { name: projects[2].title });
  await panel.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const before = (await panel.boundingBox())!.y;
  await panel.click();
  await expect(panel).toHaveAttribute("aria-expanded", "true");
  const after = (await panel.boundingBox())!.y;
  expect(Math.abs(after - before)).toBeLessThan(3);
});

test("copy address puts the email on the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Copy address" }).click();
  await expect(page.getByRole("button", { name: "Address copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
});

test("the background moves, and the button pauses it", async ({ page }) => {
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  const start = await picture(page);
  await expect.poll(() => picture(page)).not.toBe(start);

  await page.getByRole("button", { name: "Pause the background" }).click();
  await page.waitForTimeout(500);
  const paused = await picture(page);
  await page.waitForTimeout(1000);
  expect(await picture(page)).toBe(paused);
});

test("reduced motion starts with a still picture", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  await expect(page.getByRole("button", { name: "Play the background" })).toBeVisible();
  await page.waitForTimeout(500);
  const still = await picture(page);
  await page.waitForTimeout(1000);
  expect(await picture(page)).toBe(still);
});

test("the page works without WebGL", async ({ page }) => {
  const crashes: string[] = [];
  page.on("pageerror", (error) => crashes.push(String(error)));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith("webgl") ? null : Reflect.apply(original, this, [type, ...rest]);
    } as typeof original;
  });
  await page.goto("/");
  await page.getByRole("button", { name: second.title }).click();
  await expect(page.getByText(second.problem)).toBeVisible();
  await expect(heroCanvas(page)).not.toHaveAttribute("data-ready", "true");
  expect(crashes).toEqual([]);
});

const sunk = (page: Page, id: string) =>
  page.locator(id).evaluate((element: HTMLElement) => {
    const { transform } = getComputedStyle(element);
    return transform === "none" ? 0 : new DOMMatrix(transform).m42 / element.offsetHeight;
  });
const scrollTo = (page: Page, share: number) =>
  page.evaluate((y) => window.scrollTo({ top: y * document.documentElement.scrollHeight, behavior: "instant" }), share);

test("the headline sets and the email rises with the scroll", async ({ page, isMobile }) => {
  const full = isMobile ? 0.5 : 1;
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  expect(await sunk(page, "#headline")).toBe(0);
  await scrollTo(page, 0.5);
  await expect.poll(() => sunk(page, "#headline")).toBeGreaterThan(full);
  await expect.poll(() => sunk(page, "#email")).toBeGreaterThan(full);
  await scrollTo(page, 1);
  await expect.poll(() => sunk(page, "#email")).toBeLessThan(0.01);
  await scrollTo(page, 0);
  await expect.poll(() => sunk(page, "#headline")).toBeLessThan(0.01);
});

test("the headline is filled with colour, and its words stay as text", async ({ page }) => {
  await page.goto("/");
  const fill = page.locator("#headline canvas");
  await expect(fill).toHaveAttribute("data-ready", "true");
  const { solid, clear, darkest, colours } = await fill.evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    const seen = { solid: 0, clear: 0, darkest: 255, colours: new Set<string>() };
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) seen.clear++;
      if (data[i + 3] !== 255) continue;
      seen.solid++;
      const [red, green, blue] = [data[i], data[i + 1], data[i + 2]];
      seen.colours.add(green > red ? "lime" : red - blue > 80 && green < 190 ? "coral" : "cream");
      seen.darkest = Math.min(seen.darkest, 0.2126 * red + 0.7152 * green + 0.0722 * blue);
    }
    return { ...seen, colours: [...seen.colours] };
  });
  expect(solid).toBeGreaterThan(1000);
  expect(clear).toBeGreaterThan(1000);
  expect(colours).toEqual(expect.arrayContaining(["coral", "lime", "cream"]));
  expect(darkest).toBeGreaterThan(90); // light even in the grain, for the dark sky
  await expect(page.getByRole("heading", { level: 1, name: site.role })).toBeVisible();
});

test("the water follows the headline while the background is paused", async ({ page }) => {
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  await page.getByRole("button", { name: "Pause the background" }).click();
  await page.waitForTimeout(500);
  const standing = await picture(page);
  await page.evaluate(() => window.scrollTo({ top: 250, behavior: "instant" }));
  await expect.poll(() => picture(page)).not.toBe(standing);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(() => picture(page)).toBe(standing);
});

test("the headline and email never move with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  for (const share of [0, 0.05, 0.5, 0.95]) {
    await scrollTo(page, share);
    await page.waitForTimeout(200);
    expect(await sunk(page, "#headline")).toBe(0);
    expect(await sunk(page, "#email")).toBe(0);
  }
});

test("the email is whole when reached with the keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  await page.keyboard.press("Tab");
  await page.locator("#email").focus();
  expect(await sunk(page, "#email")).toBe(0);
});

test("the round cursor follows a mouse and grows over links", async ({ page, isMobile }) => {
  await page.goto("/");
  const root = page.locator("html");
  const cursor = page.locator("body > [aria-hidden=true]").last();
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  if (isMobile) {
    await page.touchscreen.tap(200, 400);
    await expect(root).not.toHaveAttribute("data-cursor", "on");
    return;
  }
  await page.mouse.move(300, 300);
  await expect(root).toHaveAttribute("data-cursor", "on");
  await expect(cursor).toHaveCSS("translate", "300px 300px");
  await expect(cursor).toHaveAttribute("data-large", "false");
  await page.getByRole("link", { name: "Email me" }).hover();
  await expect(cursor).toHaveAttribute("data-large", "true");
});

test("nothing scrolls sideways at any width", async ({ page, isMobile }) => {
  test.skip(isMobile, "this test sets its own sizes");
  for (const path of ["/", `/work/${projects[2].slug}`]) {
    await page.goto(path);
    for (const width of [320, 390, 600, 768, 999, 1024, 1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("an unknown project is a 404", async ({ page }) => {
  const response = await page.goto("/work/nothing-here");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});

for (const path of ["/", ...projects.map(({ slug }) => `/work/${slug}`)]) {
  test(`${path} has no accessibility violations`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([]);
  });
}

test("About paragraphs line up in one column", async ({ page }) => {
  await page.goto("/");
  const lefts = await page
    .locator("#about p")
    .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().left)));
  expect(lefts.length).toBeGreaterThan(1);
  expect(new Set(lefts).size).toBe(1);
});

test("every row of projects fills the page width", async ({ page }) => {
  await page.goto("/");
  const gaps = await page.locator("#work").evaluate((work) => {
    const edge = work.getBoundingClientRect().right - parseFloat(getComputedStyle(work).paddingRight);
    const rows = new Map<number, number>();
    for (const panel of work.querySelectorAll("h3")) {
      const { top, right } = panel.getBoundingClientRect();
      rows.set(Math.round(top), Math.max(rows.get(Math.round(top)) ?? 0, right));
    }
    return [...rows.values()].map((right) => Math.abs(edge - right));
  });
  expect(gaps.length).toBeGreaterThan(1);
  for (const gap of gaps) expect(gap).toBeLessThan(1);
});

const film = projects.find((project) => project.film)!;
const filmTime = (page: Page) => page.locator("video").evaluate((video: HTMLVideoElement) => video.currentTime);

test("a project film loads when reached, plays, and pauses", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  await page.goto(`/work/${film.slug}`);
  await expect(heroCanvas(page)).toHaveAttribute("data-ready", "true");
  const video = page.locator("video");
  if (await video.evaluate((element) => element.getBoundingClientRect().top > innerHeight)) {
    expect(requests).not.toContain(film.film!.src);
  }

  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => filmTime(page)).toBeGreaterThan(0.2);
  await page.getByRole("button", { name: "Pause the video" }).click();
  await expect(video).toHaveJSProperty("paused", true);
  await page.getByRole("button", { name: "Play the video" }).click();
  await expect(video).toHaveJSProperty("paused", false);

  // The pause button in the menu stops it too, and scrolling away does the same.
  await page.getByRole("button", { name: "Pause the background" }).click();
  await expect(video).toHaveJSProperty("paused", true);
  await page.getByRole("button", { name: "Play the background" }).click();
  await video.scrollIntoViewIfNeeded();
  await expect(video).toHaveJSProperty("paused", false);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(video).toHaveJSProperty("paused", true);
});

test("a project film stays still with reduced motion until played", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/work/${film.slug}`);
  await page.locator("video").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  expect(await filmTime(page)).toBe(0);
  await page.getByRole("button", { name: "Play the video" }).click();
  await expect.poll(() => filmTime(page)).toBeGreaterThan(0.2);
});
