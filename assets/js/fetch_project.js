// Update DEPLOYED_PROJECT_JSON_URL with the hosted/raw GitHub projects.json URL when deploying.
// When empty, development mode reads directly from ../PortfolioProjectManager/projects.json.
// const DEPLOYED_PROJECT_JSON_URL = "https://raw.githubusercontent.com/RohitSingh-04/crispy-waffle/main/projects.json";
const DEPLOYED_PROJECT_JSON_URL = "https://rohiyaa.github.io/crispy-waffle/projects.json";
const DEV_PROJECT_JSON_URL = "../PortfolioProjectManager/projects.json";
const FALLBACK_ICON_URL = "assets/img/code-icon.svg";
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

function renderProjects(projects, container) {
    container.innerHTML = "";

    if (!Array.isArray(projects) || projects.length === 0) {
        const empty = document.createElement("p");
        empty.className = "status-text";
        empty.textContent = "No projects found in projects.json.";
        container.appendChild(empty);
        return;
    }

    for (const item of projects) {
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
        container.appendChild(card);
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
