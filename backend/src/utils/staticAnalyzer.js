export function generateStaticAnalysis(meta, files, fileTree) {
  // 1. Tech Stack Detection
  const extensionMap = {
    ".js": "JavaScript", ".jsx": "React (JSX)", ".ts": "TypeScript", ".tsx": "React (TSX)",
    ".py": "Python", ".go": "Go", ".rs": "Rust", ".java": "Java", ".cpp": "C++", ".c": "C",
    ".rb": "Ruby", ".php": "PHP", ".html": "HTML", ".css": "CSS", ".vue": "Vue", ".svelte": "Svelte",
    ".json": "JSON", ".yml": "YAML", ".md": "Markdown", ".sh": "Shell"
  };

  const counts = {};
  for (const f of fileTree) {
    if (f.role === "directory") continue;
    const ext = "." + f.path.split('.').pop()?.toLowerCase();
    if (extensionMap[ext]) {
      counts[extensionMap[ext]] = (counts[extensionMap[ext]] || 0) + 1;
    }
  }

  const stackItems = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({
      name,
      category: name.includes("React") || name === "Vue" || name === "Svelte" ? "framework" :
                ["JSON", "YAML", "Markdown"].includes(name) ? "tool" : "language",
      confidence: 1
    }));

  if (stackItems.length === 0) stackItems.push({ name: "Unknown", category: "language", confidence: 0.5 });


  // 2. Summary
  const langStr = stackItems.map(i => i.name).slice(0, 3).join(", ");
  const text = meta.description
    ? `This is a repository mainly utilizing ${langStr}. The author describes it as: "${meta.description}". It contains ${fileTree.length} files.`
    : `This repository acts as a ${langStr} project. It is currently un-documented at the GitHub description level, but contains a structure of ${fileTree.length} tracked files.`;

  // 3. Architecture
  // Best-effort mapping from top-level folders
  const topLevelDirs = new Set(fileTree.map(f => f.path.split('/')[0]).filter(p => !p.includes('.')));
  const layers = Array.from(topLevelDirs).slice(0, 5).map(dir => ({
    name: `${dir} Layer`,
    role: `Matches the top-level directory '${dir}' indicating a structural boundary.`,
    files: [dir]
  }));
  if (layers.length === 0) layers.push({ name: "Root Layer", role: "Flat structure without top-level segmenting.", files: ["/"] });

  // 4. Skill Level
  const hasTests = fileTree.some(f => f.path.includes("test") || f.path.includes("spec"));
  const hasDocs = fileTree.some(f => f.path.toLowerCase().includes("readme"));
  const hasCI = fileTree.some(f => f.path.includes(".github/workflows") || f.path.includes(".gitlab-ci"));

  const signals = [];
  if (hasTests) signals.push("Implementation includes automated tests.");
  if (hasDocs) signals.push("Contains documentation files.");
  if (hasCI) signals.push("Uses Continuous Integration pipelines.");
  if (!hasTests && !hasDocs) signals.push("Lacks basic documentation and testing.");

  const level = (hasTests && hasCI) ? "senior" : (hasTests || hasDocs) ? "mid" : "junior";

  // 5. Quality
  let score = 50;
  if (hasTests) score += 20;
  if (hasCI) score += 15;
  if (hasDocs) score += 10;
  
  const strengths = [];
  const concerns = [];
  if (hasTests) strengths.push("Test coverage is present."); else concerns.push("No standardized test suite detected.");
  if (hasCI) strengths.push("Strong CI/CD hygiene."); else concerns.push("Missing CI/CD pipelines.");
  if (hasDocs) strengths.push("Basic documentation provided."); else concerns.push("Lacks a descriptive README or docs.");

  // 6. Improvements
  const improvements = [];
  if (!hasTests) improvements.push({ title: "Add Unit Tests", detail: "The project would greatly benefit from a testing framework.", priority: "high" });
  if (!hasCI) improvements.push({ title: "Setup CI/CD", detail: "Automate linting and testing via Actions.", priority: "medium" });
  if (!hasDocs) improvements.push({ title: "Improve Documentation", detail: "Add a README.md explaining the setup and goal of the project.", priority: "medium" });
  if (improvements.length === 0) improvements.push({ title: "Refactor architecture boundaries", detail: "Assess the folder structures to ensure minimal cross-domain bleeding.", priority: "low" });

  return {
    summary: { text },
    architecture: {
      text: "The static analysis parsed the directory boundaries to estimate the architectural scope.",
      layers
    },
    techStack: { items: stackItems },
    skillLevel: {
      level,
      reasoning: "Deterministic static analysis based on topological signals rather than abstract intuition.",
      signals
    },
    quality: {
      score,
      strengths,
      concerns
    },
    improvements: { items: improvements }
  };
}
