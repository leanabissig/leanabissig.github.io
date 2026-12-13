// Browser behaviour of the season rewind. The page is complete without it: this
// adds the guessing game, the rewinding clock, counting figures, the flight
// across the map, the Ironman clock, coin flips and the score.
import { clock, grouped } from "./racetime";

const lang = document.documentElement.lang === "en" ? "en" : "de";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const all = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(selector),
];
const one = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

// Guessing game: a guess (or a skip) opens the chapter below it.
const guesses = all("[data-guess]");
const results = new Map<string, boolean>();
function openChapter(id: string) {
  const body = one(`[data-reveal="${id}"]`);
  if (body.classList.contains("is-open")) return;
  body.classList.add("is-open");
  body.dispatchEvent(new CustomEvent("rewind:open", { bubbles: true }));
}
guesses.forEach((guess) => {
  const id = guess.dataset.guess!;
  const answer = Number(guess.dataset.answer);
  const options = all<HTMLButtonElement>("[data-option]", guess);
  const result = one(".rw-guess-result", guess);
  const verdict = one("[data-verdict]", result);
  const settle = (choice: number | null) => {
    if (guess.classList.contains("is-done")) return;
    guess.classList.add("is-done");
    options.forEach((option, index) => {
      option.disabled = true;
      option.classList.toggle("is-answer", index === answer);
      option.classList.toggle("is-miss", index === choice && choice !== answer);
    });
    if (choice !== null) {
      results.set(id, choice === answer);
      verdict.textContent = `${choice === answer ? verdict.dataset.right : verdict.dataset.wrong} `;
    }
    result.hidden = false;
    // The buttons are disabled now; keep keyboard users at the answer.
    result.tabIndex = -1;
    result.focus({ preventScroll: true });
    openChapter(id);
    showScore();
  };
  options.forEach((option, index) => option.addEventListener("click", () => settle(index)));
  one(".rw-guess-skip", guess).addEventListener("click", () => settle(null));
});
/** Reading without the game: every chapter open, no questions. */
function openAll() {
  guesses.forEach((guess) => {
    if (!guess.classList.contains("is-done")) guess.hidden = true;
    openChapter(guess.dataset.guess!);
  });
  showScore();
}
one("[data-plain]").addEventListener("click", openAll);
// A link straight to a later chapter should find it open.
if (location.hash && !["#intro", "#numbers"].includes(location.hash)) openAll();

// The opening: the title turns into a date that runs back through the season to January.
const tape = one("[data-tape]");
const tapeLabel = one("[data-tape-label]");
one("[data-rewind]").addEventListener("click", (event) => {
  if (reducedMotion.matches || tape.classList.contains("is-rewinding")) return;
  event.preventDefault();
  const stops = all(".rw-tape-stops li").map((stop) => ({
    time: Date.parse(stop.dataset.date!),
    city: stop.textContent!,
  }));
  const from = stops.at(-1)!.time;
  const to = Date.parse("2026-01-01");
  const months = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
  const started = performance.now();
  tape.classList.add("is-rewinding");
  const frame = (now: number) => {
    const p = Math.min(1, (now - started) / 2000);
    const date = new Date(from + (to - from) * ease(p));
    const day = String(date.getUTCDate()).padStart(2, "0");
    tape.textContent =
      lang === "de"
        ? `${day}.${String(date.getUTCMonth() + 1).padStart(2, "0")}.`
        : `${day} ${months.format(date)}`;
    const stop = stops.findLast((entry) => entry.time <= date.getTime());
    tapeLabel.textContent = `◂◂ ${stop ? stop.city : "2026"}`;
    if (p < 1) return requestAnimationFrame(frame);
    one("#numbers").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      tape.textContent = tape.dataset.text!;
      tapeLabel.textContent = tapeLabel.dataset.label!;
      tape.classList.remove("is-rewinding");
    }, 1200);
  };
  requestAnimationFrame(frame);
});

// Figures count up the first time they are seen.
const counted = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      counted.unobserve(entry.target);
      const figure = entry.target as HTMLElement;
      const final = figure.textContent!;
      const target = Number(figure.dataset.count);
      const started = performance.now();
      const frame = (now: number) => {
        const p = Math.min(1, (now - started) / 1200);
        const value = target * (1 - (1 - p) ** 3);
        figure.textContent =
          p === 1 ? final : figure.dataset.countKind === "clock" ? clock(value) : grouped(Math.round(value), lang);
        if (p < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }),
  { threshold: 0.6 },
);
if (!reducedMotion.matches) all("[data-count]").forEach((figure) => counted.observe(figure));

// The season on the map: one stop at a time, the view flies from race to race.
const explorer = document.querySelector<HTMLElement>("[data-explorer]");
if (explorer) {
  type View = [number, number, number, number];
  const frame = one("[data-map]", explorer);
  const svg = one<SVGSVGElement>("svg", frame);
  const points = all("[data-x]", frame);
  const pins = all<HTMLButtonElement>(".rw-pin[data-goto]", frame);
  const list = one("[data-stops]", explorer);
  const stops = all<HTMLButtonElement>("[data-stop]", list);
  const cards = all("[data-card]", explorer);
  const readout = one(".rw-map-readout", explorer);
  const play = one<HTMLButtonElement>("[data-play]", explorer);
  const raceIds = stops.map((stop) => stop.dataset.stop!).filter((id) => id !== "all" && id !== "next");
  const viewOf = (stop: HTMLElement) => stop.dataset.view!.split(" ").map(Number) as View;
  let view = viewOf(stops[0]!);
  let flight = 0;
  let timer = 0;

  function draw(next: View) {
    view = next;
    svg.setAttribute("viewBox", next.map((value) => value.toFixed(3)).join(" "));
    // Line widths are given in screen pixels: --u is one pixel in map units.
    if (frame.clientWidth) frame.style.setProperty("--u", String(next[2] / frame.clientWidth));
    for (const point of points) {
      point.style.left = `${((Number(point.dataset.x) - next[0]) / next[2]) * 100}%`;
      point.style.top = `${((Number(point.dataset.y) - next[1]) / next[3]) * 100}%`;
    }
  }
  function fly(target: View) {
    cancelAnimationFrame(flight);
    if (reducedMotion.matches || !frame.clientWidth) return draw(target);
    const from = view;
    const centre = (v: View) => [v[0] + v[2] / 2, v[1] + v[3] / 2] as const;
    const [fx, fy] = centre(from);
    const [tx, ty] = centre(target);
    const duration = Math.min(1700, 750 + Math.hypot(tx - fx, ty - fy) * 3);
    const started = performance.now();
    const step = (now: number) => {
      const p = ease(Math.min(1, (now - started) / duration));
      // Zoom on a logarithmic scale, so near and far change at the same pace.
      const width = from[2] * (target[2] / from[2]) ** p;
      const height = (width * target[3]) / target[2];
      draw([fx + (tx - fx) * p - width / 2, fy + (ty - fy) * p - height / 2, width, height]);
      if (p < 1) flight = requestAnimationFrame(step);
    };
    flight = requestAnimationFrame(step);
  }
  function select(id: string, focus = false) {
    const stop = stops.find((entry) => entry.dataset.stop === id)!;
    const target = viewOf(stop);
    stops.forEach((entry) => {
      const selected = entry === stop;
      entry.setAttribute("aria-selected", String(selected));
      entry.tabIndex = selected ? 0 : -1;
    });
    if (focus) stop.focus({ preventScroll: true });
    // Bring the chosen stop to the middle of the strip.
    const strip = list.getBoundingClientRect();
    const chip = stop.getBoundingClientRect();
    list.scrollTo({ left: list.scrollLeft + chip.left - strip.left - (strip.width - chip.width) / 2 });
    cards.forEach((card) => {
      card.hidden = card.dataset.card !== id;
    });
    readout.textContent = stop.dataset.readout ?? "";
    all("[data-route]", svg).forEach((route) => route.classList.toggle("is-active", route.dataset.route === id));
    all("[data-country]", svg).forEach((country) =>
      country.classList.toggle("is-active", country.dataset.country === stop.dataset.country),
    );
    pins.forEach((pin) => {
      const active = pin.dataset.goto === id;
      pin.classList.toggle("is-active", active);
      // Labels turn to the left where they would run off the right edge.
      pin.classList.toggle("is-left", (Number(pin.dataset.x) - target[0]) / target[2] > 0.6);
    });
    explorer!.classList.toggle("is-next", id === "next");
    fly(target);
  }
  function stopPlaying() {
    clearTimeout(timer);
    timer = 0;
    play.classList.remove("is-playing");
    one("span", play).textContent = play.dataset.playLabel!;
  }
  function playFrom(index: number) {
    select(raceIds[index]!);
    timer = window.setTimeout(() => (index + 1 < raceIds.length ? playFrom(index + 1) : stopPlaying()), 4200);
  }
  play.addEventListener("click", () => {
    if (timer) return stopPlaying();
    play.classList.add("is-playing");
    one("span", play).textContent = play.dataset.pauseLabel!;
    playFrom(0);
  });
  const choose = (id: string, focus = false) => {
    stopPlaying();
    select(id, focus);
  };
  list.setAttribute("role", "tablist");
  stops.forEach((stop, index) => {
    const id = stop.dataset.stop!;
    stop.id = `rw-stop-${id}`;
    stop.setAttribute("role", "tab");
    stop.setAttribute("aria-controls", `rw-card-${id}`);
    stop.addEventListener("click", () => choose(id));
    stop.addEventListener("keydown", (event) => {
      const move = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: stops.length - 1 }[event.key];
      if (move === undefined) return;
      event.preventDefault();
      choose(stops[(move + stops.length) % stops.length]!.dataset.stop!, true);
    });
  });
  cards.forEach((card) => {
    card.setAttribute("role", "tabpanel");
    card.setAttribute("aria-labelledby", `rw-stop-${card.dataset.card}`);
  });
  all<HTMLButtonElement>("[data-step]", explorer).forEach((button) =>
    button.addEventListener("click", () => {
      const current = stops.findIndex((stop) => stop.getAttribute("aria-selected") === "true");
      const next = (current + Number(button.dataset.step) + stops.length) % stops.length;
      choose(stops[next]!.dataset.stop!);
    }),
  );
  all<HTMLButtonElement>("[data-goto]", explorer).forEach((button) =>
    button.addEventListener("click", () => choose(button.dataset.goto!)),
  );
  select("all");
  // The map has no size while its chapter is closed; size the lines once it shows.
  new ResizeObserver(() => draw(view)).observe(frame);
}

// Two Ironmans on one clock.
const duel = document.querySelector<HTMLElement>("[data-duel]");
if (duel) {
  const longest = Number(duel.dataset.longest);
  const lanes = all("[data-lane]", duel).map((lane) => ({
    lane,
    finish: Number(lane.dataset.finish),
    bar: one(".rw-lane-bar", lane),
  }));
  const time = one("[data-duel-clock]", duel);
  const start = one<HTMLButtonElement>("[data-duel-play]", duel);
  let running = 0;
  const show = (elapsed: number) => {
    const whole = Math.floor(elapsed);
    const pad = (value: number) => String(value).padStart(2, "0");
    time.textContent = `${Math.floor(whole / 3600)}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`;
    lanes.forEach(({ lane, finish, bar }) => {
      bar.style.setProperty("--done", `${Math.min(1, elapsed / finish) * 100}%`);
      lane.classList.toggle("is-running", elapsed < finish);
    });
    duel.classList.toggle("is-running", elapsed < longest);
  };
  start.addEventListener("click", () => {
    cancelAnimationFrame(running);
    if (reducedMotion.matches) return show(longest);
    const started = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - started) / 7000);
      show(p * longest);
      if (p < 1) running = requestAnimationFrame(step);
      else one("span", start).textContent = start.dataset.again!;
    };
    running = requestAnimationFrame(step);
  });
}

// Coins: each tap spins one and a half turns onto the other face, as on the home page.
all<HTMLButtonElement>(".rw-ticket .coin").forEach((coin) => {
  const inner = one(".coin-inner", coin);
  for (let layer = 0; layer <= 16; layer += 1) {
    const edge = document.createElement("span");
    edge.className = "coin-edge";
    edge.style.setProperty("--layer", String(layer));
    inner.prepend(edge);
  }
  let turns = 0;
  coin.addEventListener("click", () => {
    turns += 1;
    coin.style.setProperty("--coin-turn", `${turns * 540}deg`);
    coin.setAttribute("aria-pressed", String(turns % 2 === 1));
  });
});

// Days to go, counted from the visitor's today.
all("[data-countdown]").forEach((label) => {
  const days = Math.ceil((Date.parse(`${label.dataset.countdown}T00:00:00Z`) - Date.now()) / 864e5);
  if (days > 0) label.textContent = label.dataset.text!.replace("{days}", String(days));
  else label.hidden = true;
});

// The score appears once every question is settled.
function showScore() {
  if (!guesses.every((guess) => guess.hidden || guess.classList.contains("is-done"))) return;
  const box = one("[data-score]");
  const total = results.size;
  const right = [...results.values()].filter(Boolean).length;
  const filled = (text: string) => text.replace("{right}", String(right)).replace("{total}", String(total));
  box.hidden = false;
  one("[data-score-line]", box).textContent = total ? filled(box.dataset.text!) : "";
  one("[data-score-verdict]", box).textContent = !total
    ? box.dataset.none!
    : right === total
      ? box.dataset.all!
      : right * 2 >= total
        ? box.dataset.good!
        : box.dataset.low!;
  const share = one<HTMLButtonElement>("[data-share-button]", box);
  const text = filled(box.dataset.share!);
  const url = box.dataset.url!;
  share.hidden = !total || !(navigator.share || navigator.clipboard);
  share.onclick = async () => {
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
    } catch {
      return;
    }
    const label = one("span", share);
    const before = label.textContent;
    label.textContent = share.dataset.copied!;
    setTimeout(() => (label.textContent = before), 2000);
  };
}
