import { projects, sampleJob, skills } from "./data.js";
import { hasAgenticIntent, rankItems } from "./match.js";

const headerOffset = 108;

function initClock() {
  const node = document.querySelector("[data-clock]");
  if (!node) return;
  const format = () =>
    new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(new Date());
  const paint = () => {
    node.textContent = `Jaipur · IST ${format()}`;
  };
  paint();
  window.setInterval(paint, 30000);
}

function initNav() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const links = document.querySelector("[data-nav]");
  if (!toggle || !links) return;

  const close = () => {
    links.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  };

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  links.addEventListener("click", (event) => {
    if (event.target.closest("a")) close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  const sections = [...document.querySelectorAll("main section[id]")];
  const navAnchors = [...links.querySelectorAll("a[href^='#']")];

  const mark = () => {
    const y = window.scrollY + headerOffset + 24;
    let current = "";
    for (const section of sections) {
      if (section.offsetTop <= y) current = section.id;
    }
    for (const anchor of navAnchors) {
      const active = current !== "" && anchor.getAttribute("href") === `#${current}`;
      if (active) anchor.setAttribute("aria-current", "true");
      else anchor.removeAttribute("aria-current");
    }
  };

  mark();
  window.addEventListener("scroll", mark, { passive: true });
}

function renderProjects() {
  const grid = document.querySelector("[data-projects]");
  if (!grid) return;
  grid.innerHTML = projects
    .map(
      (project) => `
      <article class="project" data-filter="${project.filter}">
        <header>
          <h3>${project.title}</h3>
          <span class="domain">${project.domain}</span>
        </header>
        <p class="domain">${project.client}</p>
        <p>${project.summary}</p>
        <ul class="stack">
          ${project.stack.map((item) => `<li>${item}</li>`).join("")}
        </ul>
      </article>`
    )
    .join("");
}

function initFilters() {
  const buttons = [...document.querySelectorAll("[data-filter-btn]")];
  const cards = () => [...document.querySelectorAll("[data-projects] .project")];
  const status = document.querySelector("[data-filter-status]");

  const apply = (filter) => {
    let shown = 0;
    for (const card of cards()) {
      const visible = filter === "all" || card.dataset.filter === filter;
      card.hidden = !visible;
      if (visible) shown += 1;
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filterBtn === filter));
    }
    if (status) {
      const label = filter === "all" ? "all domains" : filter;
      status.textContent = `Showing ${shown} project${shown === 1 ? "" : "s"} in ${label}.`;
    }
  };

  for (const button of buttons) {
    button.addEventListener("click", () => apply(button.dataset.filterBtn));
  }
  apply("all");
}

function strength(score, max) {
  if (!max || score <= 0) return 0;
  return Math.max(12, Math.round((score / max) * 100));
}

function initMatcher() {
  const form = document.querySelector("[data-match-form]");
  const input = document.querySelector("[data-job]");
  const output = document.querySelector("[data-match-results]");
  const sample = document.querySelector("[data-sample]");
  if (!form || !input || !output) return;

  const paint = (jobDescription) => {
    const text = jobDescription.trim();
    if (!text) {
      output.innerHTML = `<p class="note">Paste a role and this page will highlight the closest shipped work and skills. The comparison stays in your browser.</p>`;
      return;
    }

    const rankedProjects = rankItems(text, projects).filter((item) => item.score > 0).slice(0, 3);
    const rankedSkills = rankItems(text, skills).filter((item) => item.score > 0);
    const projectMax = Math.max(1, ...rankedProjects.map((item) => item.score));
    const agentic = hasAgenticIntent(text);

    const skillHtml = rankedSkills.length
      ? `<div class="hits">${rankedSkills
          .map((item) => `<span class="hit">${item.name}</span>`)
          .join("")}</div>`
      : `<p class="note">No direct skill names were found. The production work below is still the closest background.</p>`;

    const projectHtml = rankedProjects.length
      ? rankedProjects
          .map(
            (item) => `
            <article class="result">
              <strong>${item.title}</strong>
              <p class="note">${item.summary}</p>
              <div class="score" aria-hidden="true"><span style="width:${strength(item.score, projectMax)}%"></span></div>
              <div class="hits">${item.hits.map((hit) => `<span class="hit">${hit}</span>`).join("")}</div>
            </article>`
          )
          .join("")
      : `<p class="note">None of the shipped products use those exact terms. The skill match above is the better signal.</p>`;

    const agenticNote = agentic
      ? `<p class="note">This role asks for agentic or LLM work. That practice is how I build now — Claude, Cursor, prompting, and service design for tools and retrieval. The cards below are the production systems that practice sits on.</p>`
      : "";

    output.innerHTML = `
      ${agenticNote}
      <h3>Skills in this description</h3>
      ${skillHtml}
      <h3>Closest shipped work</h3>
      ${projectHtml}
    `;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    paint(input.value);
  });

  sample?.addEventListener("click", () => {
    input.value = sampleJob;
    paint(sampleJob);
    input.focus();
  });

  paint("");
}

async function copyText(value) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return;
    }
  } catch {
    // Some browsers expose clipboard but reject the write. Fall through.
  }
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("copy failed");
}

function initCopy() {
  const status = document.querySelector("[data-copy-status]");
  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.dataset.copy === "url" ? window.location.href : button.dataset.copy;
      try {
        await copyText(value);
        if (status) status.textContent = "Copied.";
      } catch {
        if (status) status.textContent = `Copy is blocked here. Select this link: ${value}`;
      }
    });
  });
}

initClock();
renderProjects();
initFilters();
initNav();
initMatcher();
initCopy();
