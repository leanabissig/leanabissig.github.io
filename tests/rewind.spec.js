import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Season rewind (/rewind/2026/, /en/rewind/2026/) and its thank-you card.

test("the guessing game opens each chapter and keeps score", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/rewind/2026/");
  await expect(page.locator("h1")).toHaveText("Rewind 2026");
  await expect(page.locator(".rw-intro-label")).toHaveText("8:36:13 · Rang 2 am Ironman Western Australia");
  // Nothing is given away before a guess.
  await expect(page.locator(".rw-reveal.is-open")).toHaveCount(0);
  await expect(page.locator("#numbers .rw-tiles")).toBeHidden();
  await expect(page.locator("[data-score]")).toBeHidden();

  // A wrong guess names the right answer and opens the chapter.
  await page.locator('[data-guess="hours"] [data-option="0"]').click();
  await expect(page.locator('[data-guess="hours"] .rw-guess-result')).toContainText("Nicht ganz. 44 Stunden");
  await expect(page.locator('[data-guess="hours"] [data-option="2"]')).toHaveClass(/is-answer/);
  await expect(page.locator('[data-guess="hours"] [data-option="0"]')).toBeDisabled();
  await expect(page.locator("#numbers .rw-tiles")).toBeVisible();

  await page.locator('[data-guess="far"] [data-option="2"]').click();
  await expect(page.locator('[data-guess="far"] .rw-guess-result')).toContainText("Richtig. 13’867 km");
  await page.locator('[data-guess="iron"] .rw-guess-skip').click();
  await page.locator('[data-guess="roadbike"] [data-option="1"]').click();
  await expect(page.locator("[data-score]")).toBeHidden();
  await page.locator('[data-guess="work"] [data-option="0"]').click();
  await expect(page.locator('[data-guess="work"] .rw-guess-result')).toContainText(
    "Richtig. Training: 1’128 Stunden. Arbeit im 50-%-Job: 1’058 Stunden.",
  );
  // Four guesses made, one skipped: three right out of four.
  await expect(page.locator("[data-score-line]")).toHaveText("3 von 4 richtig.");
  await expect(page.locator(".rw-reveal.is-open")).toHaveCount(5);
  expect(errors).toEqual([]);
});

test("the figures match the race list", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/rewind/2026/");
  await page.getByRole("link", { name: "Read without the quiz" }).click();
  await expect(page.locator(".rw-guess:visible")).toHaveCount(0);
  await expect(page.locator("#numbers .rw-tiles .rw-figure")).toHaveText(["8", "7", "3", "2"]);
  await expect(page.locator("#numbers .rw-wide-tiles .rw-figure").first()).toHaveText("44:05:32");
  await expect(page.locator("#numbers .rw-wide-tiles .rw-figure").last()).toContainText("1,130");
  // Eight races in date order, each with a rank.
  await expect(page.locator(".rw-season-table tbody tr")).toHaveCount(8);
  await expect(page.locator(".rw-season-table tbody td:last-child")).toHaveText(
    ["10.", "10.", "4.", "2.", "5.", "23.", "3.", "2."],
  );
  await expect(page.locator("#numbers .rw-records li").last()).toHaveText(/6\s*races in 17 weeks\s*from Elsinore to Cascais/);
  await expect(page.locator(".rw-duel-gap strong")).toHaveText("30:04");
  await expect(page.locator(".rw-row-total td").last()).toHaveText("30:04 faster");
  await expect(page.locator("#nice .rw-callout")).toHaveText("28:54 faster, 22:05 of it on the bike.");
  await expect(page.locator("#training .rw-tiles .rw-figure")).toHaveText(["1,128", "804", "334", "174,837"]);
  await expect(page.locator(".rw-month")).toHaveCount(12);
  await expect(page.locator(".rw-work-bars strong")).toHaveText(["1,128 hours", "1,058 hours"]);
  await expect(page.locator("[data-score-verdict]")).toContainText("without the quiz");
});

test("the map flies to the chosen race and shows its card", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/rewind/2026/#map");
  const map = page.locator(".rw-map-svg");
  const overview = await map.getAttribute("viewBox");
  await expect(page.getByRole("tab", { name: "Alle" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);

  await page.getByRole("tab", { name: /Thun/ }).click();
  await expect(page.locator("#rw-card-thun")).toBeVisible();
  await expect(page.locator("#rw-card-thun h3")).toHaveText("Ironman Switzerland");
  await expect(page.locator("#rw-card-thun .rw-rank strong")).toHaveText("4. Rang");
  await expect(page.locator(".rw-map-readout")).toHaveText("Luftlinie ab Winterthur: 117 km");
  await expect(page.locator('[data-route="thun"]')).toHaveClass(/is-active/);
  await expect(page.locator('.rw-visited[data-country="CH"]')).toHaveClass(/is-active/);
  expect(await map.getAttribute("viewBox")).not.toBe(overview);
  // The pin of the chosen race sits inside the map frame.
  const frame = await page.locator("[data-map]").boundingBox();
  const pin = await page.locator('.rw-pin[data-goto="thun"]').boundingBox();
  expect(pin.x).toBeGreaterThan(frame.x);
  expect(pin.x + pin.width).toBeLessThan(frame.x + frame.width);

  // The chosen stop is in view in the strip of races, not scrolled away.
  const inStrip = async (name) => {
    const strip = await page.locator("[data-stops]").boundingBox();
    const chip = await page.getByRole("tab", { name }).boundingBox();
    return chip.x >= strip.x - 1 && chip.x + chip.width <= strip.x + strip.width + 1;
  };
  await expect.poll(() => inStrip(/Thun/)).toBe(true);

  // Arrow keys step through the season; the last stop is the outlook.
  await page.getByRole("tab", { name: /Thun/ }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Obertrum/ })).toBeFocused();
  await expect(page.locator("#rw-card-trumer")).toBeVisible();
  await page.getByRole("tab", { name: /Obertrum/ }).press("End");
  await expect(page.locator("#rw-card-next")).toContainText("Chattanooga");
  // A pin and a row of the season table lead to their race too.
  await page.getByRole("tab", { name: "Alle" }).click();
  await page.locator('.rw-season-table [data-goto="busselton"]').click();
  await expect(page.locator("#rw-card-busselton")).toContainText("Kona-Qualifikation");
  await expect(page.locator(".rw-map-readout")).toHaveText("Luftlinie ab Winterthur: 13’867 km");
  await expect.poll(() => inStrip(/Busselton/)).toBe(true);
  await page.locator('[data-step="1"]').click();
  await page.locator('[data-step="1"]').click();
  await expect(page.getByRole("tab", { name: "Alle" })).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => inStrip("Alle")).toBe(true);
});

test("the Ironman clock runs both races and coins flip", async ({ page }) => {
  await page.goto("/rewind/2026/#ironman");
  const clock = page.locator("[data-duel-clock]");
  await expect(clock).toHaveText("9:06:17");
  await page.locator("[data-duel-play]").click();
  await expect(page.locator(".rw-duel")).toHaveClass(/is-running/);
  await expect(clock).not.toHaveText("9:06:17");
  await expect(clock).toHaveText("9:06:17", { timeout: 10000 });
  await expect(page.locator(".rw-duel")).not.toHaveClass(/is-running/);
  await expect(page.locator("[data-duel-play]")).toHaveText("Nochmals starten");

  const coin = page.getByRole("button", { name: "Coin Kona 2027 drehen" });
  await expect(coin).toHaveAttribute("aria-pressed", "false");
  await coin.click();
  await expect(coin).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".rw-countdown").first()).toHaveText(/noch \d+ Tage/);
});

for (const width of [320, 390, 768, 1440]) {
  test(`the rewind fits at ${width}px and passes the accessibility rules`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/rewind/2026/");
    await page.evaluate(() => document.fonts.ready);
    const audit = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(result.violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) }))).toEqual([]);
    };
    // First with the questions still open, then with every chapter shown.
    await audit();
    await page.locator("[data-plain]").click();
    await page.getByRole("tab", { name: /Busselton/ }).click();
    await audit();
  });
}

test("without JavaScript every chapter and every race is on the page", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/en/rewind/2026/");
  await expect(page.locator(".rw-guess:visible")).toHaveCount(0);
  await expect(page.locator("#numbers .rw-tiles")).toBeVisible();
  await expect(page.locator(".rw-card.rw-race:visible")).toHaveCount(8);
  await expect(page.locator(".rw-stop:visible")).toHaveCount(0);
  await expect(page.locator(".rw-duel-gap")).toBeVisible();
  await expect(page.locator("#training .rw-months")).toBeVisible();
  await expect(page.locator("#next .coin")).toHaveCount(2);
  await context.close();
});

test("both language pages name each other; a draft is neither indexed nor linked", async ({ page }) => {
  await page.goto("/rewind/2026/");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://leanabissig.ch/rewind/2026/");
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute("href", "https://leanabissig.ch/en/rewind/2026/");
  // Unindexed means not announced yet: then the home page must not link it either.
  const draft = (await page.locator('meta[name="robots"][content="noindex"]').count()) > 0;
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/rewind\/2026\/$/);
  await expect(page.locator("h1")).toHaveText("Rewind 2026");
  await expect(page.locator(".rw-intro-label")).toHaveText("8:36:13 · 2nd at Ironman Western Australia");
  await page.goto("/");
  await expect(page.locator('a[href*="rewind"]')).toHaveCount(draft ? 0 : 1);
});

test("/rewind/ leads to the newest edition and keeps the chapter link", async ({ page }) => {
  await page.goto("/rewind/#ironman");
  await expect(page).toHaveURL(/\/rewind\/2026\/#ironman$/);
  await expect(page.locator("#ironman .rw-duel")).toBeVisible();
  await page.goto("/en/rewind/");
  await expect(page).toHaveURL(/\/en\/rewind\/2026\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("the home page banner leads to the rewind and leaves after its last day", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("link", { name: "Rewind 2026: meine Saison zum Durchspielen" });
  await expect(banner).toBeVisible();
  await expect(banner).toHaveAttribute("href", "/rewind/2026/");
  // The band sits in the name panel, under the name, and its text moves.
  const name = await page.locator(".hero h1").boundingBox();
  const band = await banner.boundingBox();
  expect(band.y).toBeGreaterThan(name.y + name.height - 1);
  const position = () => page.locator(".rewind-banner-track").evaluate((track) => track.getBoundingClientRect().x);
  const before = await position();
  await expect.poll(position).not.toBe(before);
  await banner.click();
  await expect(page).toHaveURL(/\/rewind\/2026\/$/);

  // English page, English address; with reduced motion the text stands still.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/");
  await expect(page.getByRole("link", { name: "Rewind 2026: my season to play through" })).toHaveAttribute(
    "href",
    "/en/rewind/2026/",
  );
  const still = await position();
  await page.waitForTimeout(300);
  expect(await position()).toBe(still);

  // From 1 March 2027 the banner is gone, even from a page built before.
  await page.clock.install({ time: new Date("2027-03-01T09:00:00") });
  await page.goto("/");
  await expect(page.locator(".rewind-banner")).toHaveCount(0);
  await expect(page.locator(".hero h1")).toBeVisible();
});

test("thank-you card: both PDFs are built and nothing runs off a side", async ({ page, request }) => {
  for (const lang of ["de", "en"]) {
    const pdf = await request.get(`/rewind/2026/leana-bissig-danke-2026-${lang}.pdf`);
    expect(pdf.ok()).toBe(true);
    const bytes = await pdf.body();
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    // Front and back; small enough to attach to an email.
    expect(bytes.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g)).toHaveLength(2);
    expect(bytes.length).toBeLessThan(2_000_000);
    await page.goto(`/rewind/2026/card/${lang}/`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator(".card-races li")).toHaveCount(8);
    // The printed address is the edition's own, which stays valid in later years.
    await expect(page.locator(".card-scan strong")).toHaveText("leanabissig.ch/rewind/2026");
    const overflow = await page.locator(".card-page").evaluateAll((sides) =>
      sides.flatMap((side) => {
        const box = side.getBoundingClientRect();
        return [...side.querySelectorAll("*:not(svg *):not(.card-front > img)")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width && (r.bottom > box.bottom + 0.5 || r.right > box.right + 0.5);
          })
          .map((el) => `${el.tagName}.${el.className}`);
      }),
    );
    expect(overflow).toEqual([]);
  }
});
