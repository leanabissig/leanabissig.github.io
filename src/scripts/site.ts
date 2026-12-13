// Browser behaviour for both language pages. The pages are complete without it:
// this adds tabs, the photo strip, coin flips, live season checks and copying.
import { placeText } from "./places";
import { compareRaces, raceStatus } from "./season";

const lang = document.documentElement.lang === "en" ? "en" : "de";
const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

// Season: check races off after their local race day and keep the next ones on top.
const seasonList = $<HTMLOListElement>(".season-list");
const seasonRaces = [...seasonList.querySelectorAll<HTMLLIElement>(".season-race")];
const tagline = $<HTMLElement>(".masthead-label");
const taglineText = tagline.textContent!;
const signoff = $<HTMLElement>(".footer-signoff");
const signoffText = signoff.textContent!;
const setText = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};
function updateSeason(now = new Date()) {
  const labels = seasonList.dataset;
  seasonRaces.forEach((race) => {
    const status = raceStatus(race.dataset.date!, race.dataset.timezone!, now);
    race.classList.toggle("is-past", status === "past");
    race.classList.toggle("is-today", status === "today");
    race.querySelector(".race-check")!.textContent = status === "past" ? "✓" : "○";
    const rank = race.dataset.result;
    race.querySelector(".race-state")!.textContent = rank
      ? placeText(Number(rank), lang)
      : labels[status]!;
  });
  const ordered = [...seasonRaces].sort((a, b) =>
    compareRaces(
      { date: a.dataset.date!, past: a.classList.contains("is-past") },
      { date: b.dataset.date!, past: b.classList.contains("is-past") },
    ),
  );
  ordered.forEach((race, index) => {
    if (seasonList.children[index] !== race) seasonList.insertBefore(race, seasonList.children[index]!);
  });
  // Race day: the tagline beside the wordmark says so, the wordmark's dot turns
  // red and beats (site.css), and the footer cheers Leana on.
  const today = seasonRaces.find((race) => race.classList.contains("is-today"));
  document.documentElement.classList.toggle("is-race-day", Boolean(today));
  setText(tagline, today ? tagline.dataset.raceDay! : taglineText);
  setText(
    signoff,
    today
      ? signoff.dataset.raceDay!.replace("{race}", today.querySelector(".race-name")!.textContent!.trim())
      : signoffText,
  );
}
updateSeason();
setInterval(updateSeason, 60000);
addEventListener("pageshow", () => updateSeason());
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateSeason();
});

// The rewind banner leaves after its last day, also on a page built before it.
const banner = document.querySelector<HTMLElement>(".rewind-banner");
if (banner) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (today > banner.dataset.until!) banner.remove();
}

// Tabs: one panel at a time, kept in ?tab= so links and history work.
const tabs = [...document.querySelectorAll<HTMLAnchorElement>("[data-tab]")];
const panels = [...document.querySelectorAll<HTMLElement>(".panel")];
const languageLinks = [...document.querySelectorAll<HTMLAnchorElement>("[data-language]")];
const aliases: Record<string, string> = { about: "story", results: "highlights", partners: "support" };
let activeTab = "story";
const validTab = (value: string | null) => {
  const key = (value && aliases[value]) || value;
  return tabs.some((tab) => tab.dataset.tab === key) ? key : null;
};
function updateUrl(push = false) {
  const url = new URL(location.href);
  url.searchParams.set("tab", activeTab);
  if (validTab(url.hash.slice(1))) url.hash = "content";
  if (url.href !== location.href) history[push ? "pushState" : "replaceState"]({}, "", url);
}
function selectTab(next: string | null, focus = false) {
  activeTab = validTab(next) || "story";
  tabs.forEach((tab) => {
    const selected = tab.dataset.tab === activeTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focus) tab.focus({ preventScroll: true });
  });
  panels.forEach((panel) => {
    panel.hidden = panel.id !== activeTab;
  });
  // The other language opens on the same tab.
  languageLinks.forEach((link) => {
    const url = new URL(link.href);
    url.searchParams.set("tab", activeTab);
    link.href = url.href;
  });
}
$(".tabs").setAttribute("role", "tablist");
tabs.forEach((tab) => {
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", tab.dataset.tab!);
  tab.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectTab(tab.dataset.tab!);
    updateUrl(true);
  });
  tab.addEventListener("keydown", (event) => {
    let index = tabs.indexOf(tab);
    if (event.key === "ArrowRight") index = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") index = (index + tabs.length - 1) % tabs.length;
    else if (event.key === "Home") index = 0;
    else if (event.key === "End") index = tabs.length - 1;
    else if (event.key !== " ") return;
    event.preventDefault();
    selectTab(tabs[index]!.dataset.tab!, true);
    updateUrl(true);
  });
});
panels.forEach((panel) => {
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", `tab-${panel.id}`);
  panel.tabIndex = 0;
});
function restoreFromUrl() {
  const params = new URLSearchParams(location.search);
  selectTab(validTab(location.hash.slice(1)) || validTab(params.get("tab")) || "story");
}
addEventListener("popstate", restoreFromUrl);
addEventListener("hashchange", restoreFromUrl);
restoreFromUrl();
// Remember the choice, so the home page opens in it next time.
languageLinks.forEach((link) =>
  link.addEventListener("click", () => {
    try {
      localStorage.setItem("leana-language", link.dataset.language!);
    } catch {
      /* Storage may be unavailable. */
    }
  }),
);

// Photo strip: native scrolling follows the finger and keeps vertical scrolling/pinch zoom.
const photoStrip = $<HTMLElement>(".hero-photos");
const photos = [...photoStrip.querySelectorAll<HTMLImageElement>(".hero-photo")];
const photoCount = $<HTMLElement>("#photo-count");
let photoIndex = 0;
function selectPhoto(index: number) {
  photoIndex = index;
  photos.forEach((photo, position) => {
    photo.setAttribute("aria-hidden", String(position !== photoIndex));
  });
  photoCount.textContent = `${String(photoIndex + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`;
}
photoStrip.classList.add("is-swipeable");
photoStrip.tabIndex = 0;
photos.forEach((photo) => {
  photo.hidden = false;
  photo.draggable = false;
});
selectPhoto(0);
photoStrip.addEventListener(
  "scroll",
  () => {
    const index = Math.max(
      0,
      Math.min(photos.length - 1, Math.round(photoStrip.scrollLeft / photoStrip.clientWidth)),
    );
    if (index !== photoIndex) selectPhoto(index);
  },
  { passive: true },
);
function changePhoto(step: number) {
  selectPhoto((photoIndex + step + photos.length) % photos.length);
  photoStrip.scrollTo({ left: photoIndex * photoStrip.clientWidth, behavior: "auto" });
}
photoStrip.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  changePhoto(event.key === "ArrowRight" ? 1 : -1);
});
$("#previous-photo").addEventListener("click", () => changePhoto(-1));
$("#next-photo").addEventListener("click", () => changePhoto(1));
$<HTMLElement>(".photo-controls").hidden = false;

// Each tap spins a coin or the patch one and a half turns, so it lands on its other face.
const coins = [...document.querySelectorAll<HTMLButtonElement>(".coin")];
const coinsHint = $<HTMLElement>(".coins-hint");
const coinsHintText = coinsHint.textContent!;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let aloha = 0;
// Easter egg: once all of them lie on their backs, the hint says aloha and
// plumeria blossoms fall across the coins. Turning one back restores the hint.
function checkAllFlipped() {
  clearTimeout(aloha);
  if (!coins.every((coin) => coin.getAttribute("aria-pressed") === "true")) {
    coinsHint.textContent = coinsHintText;
    return;
  }
  // Wait until the last coin has nearly landed.
  aloha = window.setTimeout(
    () => {
      coinsHint.textContent = coinsHint.dataset.allFlipped!;
      if (reducedMotion.matches) return;
      const box = $<HTMLElement>(".coins");
      const shower = document.createElement("div");
      shower.className = "blossoms";
      shower.setAttribute("aria-hidden", "true");
      shower.style.setProperty("--fall", `${box.offsetHeight + 60}px`);
      for (let count = 0; count < 18; count += 1) {
        const blossom = document.createElement("span");
        blossom.className = "blossom";
        blossom.style.left = `${Math.random() * 96}%`;
        blossom.style.setProperty("--size", `${14 + Math.random() * 10}px`);
        blossom.style.setProperty("--drift", `${Math.random() * 80 - 40}px`);
        blossom.style.setProperty("--spin", `${Math.random() * 540 - 270}deg`);
        blossom.style.animationDelay = `${Math.random() * 0.9}s`;
        blossom.style.animationDuration = `${2.4 + Math.random() * 1.2}s`;
        shower.append(blossom);
      }
      box.append(shower);
      setTimeout(() => shower.remove(), 5000);
    },
    reducedMotion.matches ? 0 : 900,
  );
}
coins.forEach((coin) => {
  // Thin metal discs stacked between the faces show a coin's edge mid-spin;
  // the woven patch is too thin for one.
  // Only parallel layers: a plane across the faces makes Chrome split them.
  const hasEdge = !coin.classList.contains("coin-patch");
  const inner = coin.querySelector(".coin-inner")!;
  for (let layer = 0; hasEdge && layer <= 16; layer += 1) {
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
    checkAllFlipped();
  });
});
coinsHint.hidden = false;

// Clipboard needs a secure context; without it the bio stays selectable text.
const copyBio = $<HTMLButtonElement>(".copy-bio");
if (navigator.clipboard) {
  const label = copyBio.textContent!;
  copyBio.hidden = false;
  copyBio.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#press-bio-text").textContent!.trim());
    } catch {
      return;
    }
    copyBio.textContent = copyBio.dataset.copied!;
    setTimeout(() => {
      copyBio.textContent = label;
    }, 2000);
  });
}
$("#year").textContent = String(new Date().getFullYear());
