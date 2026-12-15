// Update DEPLOYED_PROJECT_JSON_URL with the hosted/raw GitHub projects.json URL when deploying.
// When empty, development mode reads directly from ../PortfolioProjectManager/projects.json.
// const DEPLOYED_PROJECT_JSON_URL = "https://raw.githubusercontent.com/Rohiyaa/crispy-waffle/main/projects.json";
const DEPLOYED_PROJECT_JSON_URL = "https://rohiyaa.github.io/crispy-waffle/projects.json";
const DEV_PROJECT_JSON_URL = "../PortfolioProjectManager/projects.json";
const FALLBACK_ICON_URL = "assets/img/code-icon.svg";
const INITIAL_VISIBLE_PROJECTS = 6;
const DEBUG = false;
const cacheBuster = `?v=${Date.now()}`;

function normalizeGitHubRawUrl(rawUrl) {
    const trimmed = (rawUrl || "").trim();
    if (!trimmed) return "";

    // Convert GitHub web UI blob/raw URLs into direct raw.githubusercontent.com asset URLs.
    const ghMatch = trimmed.match(
        /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/i
    );
    if (ghMatch) {
        const [, owner, repo, rest] = ghMatch;
        const cleanRest = rest.replace(/[?&]raw=true$/i, "");
        return `https://raw.githubusercontent.com/${owner}/${repo}/${cleanRest}`;
    }

    return trimmed;
}

const PROJECT_JSON_URL =
    normalizeGitHubRawUrl(DEPLOYED_PROJECT_JSON_URL) || DEV_PROJECT_JSON_URL;

function createSafeLink(label, url) {
    const link = document.createElement("a");
    link.textContent = label;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
}

function createProjectCard(item) {
    const name = item["project-name"] || item.project_name || "Untitled Project";
    const desc = item.desc || "No description provided.";
    const onGit = Boolean(item["on-git"] ?? item.on_git);
    const isDeployed = Boolean(item.is_deployed);
    const gitUrl = (item.git_url || "").trim();
    const deployUrl = (item.deployement_url || item.deployment_url || "").trim();
    const iconUrl = normalizeGitHubRawUrl(item.icon_url);

    const card = document.createElement("article");
    card.className = "card project-card";

    const top = document.createElement("div");

    const titleRow = document.createElement("div");
    titleRow.className = "project-title-row";

    const iconWrap = document.createElement("span");
    iconWrap.className = "project-icon-wrap";

    const img = document.createElement("img");
    img.alt = `${name} icon`;
    img.decoding = "async";

    if (iconUrl) {
        img.className = "project-icon";
        img.referrerPolicy = "no-referrer";
        img.src = iconUrl;
        img.addEventListener(
            "error",
            () => {
                if (img.dataset.fallbackApplied) return;
                img.dataset.fallbackApplied = "true";
                img.classList.add("project-icon--fallback");
                img.removeAttribute("referrerpolicy");
                img.src = FALLBACK_ICON_URL;
            },
            { once: true }
        );
    } else {
        img.className = "project-icon project-icon--fallback";
        img.src = FALLBACK_ICON_URL;
    }

    iconWrap.appendChild(img);
    titleRow.appendChild(iconWrap);

    const heading = document.createElement("h3");
    heading.textContent = name;
    titleRow.appendChild(heading);
    top.appendChild(titleRow);

    const descEl = document.createElement("p");
    descEl.className = "project-desc";
    descEl.textContent = desc;
    top.appendChild(descEl);

    card.appendChild(top);

    const bottom = document.createElement("div");

    const badges = document.createElement("div");
    badges.className = "project-badges";
    if (isDeployed) {
        const liveBadge = document.createElement("span");
        liveBadge.className = "badge";
        liveBadge.textContent = "Live";
        badges.appendChild(liveBadge);
    }
    if (badges.childElementCount > 0) {
        bottom.appendChild(badges);
    }

    const links = document.createElement("div");
    links.className = "project-links";
    if (onGit && gitUrl) {
        links.appendChild(createSafeLink("GitHub Repo", gitUrl));
    }
    if (isDeployed && deployUrl) {
        links.appendChild(createSafeLink("Live Demo", deployUrl));
    }
    if (links.childElementCount > 0) {
        links.style.marginTop = "10px";
        bottom.appendChild(links);
    }

    card.appendChild(bottom);
    return card;
}

function createShowAllButton(remainingCount, onExpand) {
    const actions = document.createElement("div");
    actions.className = "projects-actions";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn projects-show-all-btn";
    btn.setAttribute("aria-expanded", "false");

    const label = document.createElement("span");
    label.textContent = `Show All (${remainingCount} more)`;

    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.setAttribute("class", "show-all-arrow");
    arrow.setAttribute("width", "16");
    arrow.setAttribute("height", "16");
    arrow.setAttribute("viewBox", "0 0 24 24");
    arrow.setAttribute("fill", "none");
    arrow.setAttribute("stroke", "currentColor");
    arrow.setAttribute("stroke-width", "2");
    arrow.setAttribute("stroke-linecap", "round");
    arrow.setAttribute("stroke-linejoin", "round");
    arrow.setAttribute("aria-hidden", "true");

    const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    line.setAttribute("d", "M12 5v14");
    const head = document.createElementNS("http://www.w3.org/2000/svg", "path");
    head.setAttribute("d", "M19 12l-7 7-7-7");
    arrow.append(line, head);

    btn.append(label, arrow);
    btn.addEventListener("click", () => {
        btn.disabled = true;
        btn.setAttribute("aria-expanded", "true");
        onExpand(actions);
    });

    actions.appendChild(btn);
    return actions;
}

function renderProjects(projects, container) {
    container.innerHTML = "";
    const existingActions = container.parentElement?.querySelector(".projects-actions");
    if (existingActions) {
        existingActions.remove();
    }

    if (!Array.isArray(projects) || projects.length === 0) {
        const empty = document.createElement("p");
        empty.className = "status-text";
        empty.textContent = "No projects found in projects.json.";
        container.appendChild(empty);
        return;
    }

    const visibleProjects =
        projects.length > INITIAL_VISIBLE_PROJECTS
            ? projects.slice(0, INITIAL_VISIBLE_PROJECTS)
            : projects;

    for (const item of visibleProjects) {
        container.appendChild(createProjectCard(item));
    }

    if (projects.length > INITIAL_VISIBLE_PROJECTS) {
        const remainingProjects = projects.slice(INITIAL_VISIBLE_PROJECTS);
        const actions = createShowAllButton(remainingProjects.length, (actionsEl) => {
            const fragment = document.createDocumentFragment();
            remainingProjects.forEach((item, index) => {
                const card = createProjectCard(item);
                card.classList.add("project-card--entering");
                card.style.animationDelay = `${Math.min(index * 45, 420)}ms`;
                fragment.appendChild(card);
            });
            container.appendChild(fragment);

            actionsEl.classList.add("is-hidden");
            window.setTimeout(() => actionsEl.remove(), 220);
        });
        container.insertAdjacentElement("afterend", actions);
    }
}

async function fetch_projects() {
    const container = document.getElementById("projects-container");
    const sourceLabel = document.getElementById("projects-source");
    if (!container) return;

    if (sourceLabel && DEBUG) {
        sourceLabel.textContent = `Source: ${PROJECT_JSON_URL}`;
    }

    try {
        const response = await fetch(PROJECT_JSON_URL+cacheBuster, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }
        const rawProjects = await response.json();
        const activeProjects = Array.isArray(rawProjects)
            ? rawProjects.filter((item) => !item.is_archived)
            : [];
        renderProjects(activeProjects, container);
    } catch (error) {
        container.innerHTML = "";
        const err = document.createElement("p");
        err.className = "status-text";
        if (window.location.protocol === "file:" && !/^https?:\/\//i.test(PROJECT_JSON_URL)) {
            err.textContent =
                "Unable to fetch ../PortfolioProjectManager/projects.json over file://. " +
                "Serve the root Portfolio folder with a local server (e.g., `python -m http.server 8000`) " +
                "and open http://localhost:8000/portfolio/.";
        } else {
            err.textContent = `Failed to load projects from ${PROJECT_JSON_URL}: ${error.message}`;
        }
        container.appendChild(err);
    }
}

document.addEventListener("DOMContentLoaded", fetch_projects);
