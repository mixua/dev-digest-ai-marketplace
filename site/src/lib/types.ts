// Mirrors the index builder contract (scripts/build-index.mjs) exactly.
export type ArtifactKind = 'skill' | 'agent' | (string & {}); // extensible (future commands, hooks, MCP)

export interface Person { name: string; url?: string }

export interface PluginEntry {
  id: string; name: string; version: string; description: string | null;
  author: Person | null;
  keywords: string[];
  dependencies: { name: string; range: string }[];
  requiredBy: string[];
  installCommand: string;
  githubUrl: string;
  compatibilityPath: string | null;
  compatibilityMin: string | null;
  readmePath: string | null; changelogPath: string | null;
  artifactIds: string[];
  searchText: string;
}

export interface ArtifactEntry {
  id: string;
  kind: ArtifactKind;
  name: string; plugin: string; pluginVersion: string; description: string;
  invocation: string;
  manualOnly: boolean;
  model: string | null;
  tools: string[] | null;
  bodyPath: string;
  githubUrl: string;
  searchText: string;
}

export interface IndexJson {
  schemaVersion: 1;
  marketplace: { name: string; owner: Person | null; description: string | null; repoUrl: string };
  plugins: PluginEntry[];
  artifacts: ArtifactEntry[];
}

export interface Release {
  plugin: string; version: string; date: string | null; notesMarkdown: string | null;
  tag: string | null; tagUrl: string | null;
}
export interface ReleasesJson { releases: Release[] }

export interface StatsJson {
  plugins: number; skills: number; agents: number; releases: number;
  commit: string | null; generatedAt: string;
}
