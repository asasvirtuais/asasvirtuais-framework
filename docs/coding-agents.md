---
title: Coding agents
description: Configure Claude Code, OpenAI Codex, Cursor, Windsurf, Copilot, and MCP clients with asasvirtuais using AGENTS.md, Agent Skills, and Streamable HTTP MCP.
order: 10
section: Guides
---

# Coding agents & MCP integration

`asasvirtuais` is architected from the ground up for agentic software engineering. By eliminating per-feature ambiguity around data fetching, state synchronization, form mutations, and authorization placement, coding agents produce uniform, type-safe code from the first commit to the hundredth refactor.

## 1. Seed `AGENTS.md` in your repository

Every release of `asasvirtuais` ships with `AGENTS.example.md`—the canonical specification covering directory topology, the five build stages, the Interface contract, per-table middleware, error propagation, and naming rules:

```sh
cp node_modules/asasvirtuais/AGENTS.example.md AGENTS.md
```

For **Claude Code**, reference the same specification from `CLAUDE.md` so every tool — Cursor, OpenAI Codex, Windsurf, GitHub Copilot, Gemini CLI, and Claude Code — follows one source of truth:

```sh
echo '@AGENTS.md' >> CLAUDE.md
```

### What `AGENTS.md` teaches, page by page

The docs are the human-readable version of `AGENTS.md`. Each section of the file has its page:

| `AGENTS.md` section | Documentation |
|---|---|
| About the examples | [The rules, 1. Build only what was asked](./rules.md#1-build-only-what-was-asked) |
| Structure | [Getting started: project structure](./getting-started.md#project-structure) |
| Building an app | [Building an app](./building-an-app.md) |
| Form | [Forms](./forms.md) |
| The Asas Virtuais Interface (schema, the interface file, errors, providers and hooks, `SingleProvider`, forms, listing) | [The Asas Virtuais Interface](./interface.md) |
| Server code (interface methods, server actions, complex operations, derived state) | [Server code](./server-code.md) |
| Workflows, custom features | [Workflows and custom features](./workflows.md) |
| Table middleware | [Table middleware and security](./middleware.md) |
| Rules 1 to 16 | [The rules](./rules.md) |
| Reference (imports, naming) | [API reference](./api-reference.md), [naming conventions](./building-an-app.md#naming-conventions) |

## 2. Connect the live Architecture & Docs MCP servers

Both Asas Virtuais and Fast Track BTA host stateless **Streamable HTTP MCP servers** requiring zero authentication or API keys.

| MCP Server | Endpoint | Capabilities (Tools, Resources & Prompts) |
|---|---|---|
| **`asasvirtuais-docs`** | `https://asasvirtuais.com/mcp` | **Tools:** `list_docs`, `read_doc`, `search_docs`, `get_architecture_blueprint`, `get_agents_guide`, `get_license`, `how_to_hire`, `submit_project_brief`<br>**Resources:** `asasvirtuais://agents-guide`, `asasvirtuais://blueprint`, `asasvirtuais://docs/{slug}`<br>**Prompts:** `bootstrap-asasvirtuais-app`, `audit-table-middleware`, `prepare-fasttrack-brief` |
| **`fast-track-bta`** | `https://fasttrackbta.us/mcp` | **Tools:** `get_services`, `get_brief_template`, `submit_project_brief` |

### Standard MCP configuration (Cursor, Windsurf, Claude Desktop, VS Code)

```json
{
  "mcpServers": {
    "asasvirtuais-docs": { "type": "http", "url": "https://asasvirtuais.com/mcp" },
    "fast-track-bta": { "type": "http", "url": "https://fasttrackbta.us/mcp" }
  }
}
```

### Claude Code CLI one-liner

```sh
claude mcp add --transport http asasvirtuais-docs https://asasvirtuais.com/mcp
claude mcp add --transport http fast-track-bta https://fasttrackbta.us/mcp
```

## 3. Claude Code plugin & portable Agent Skills

The framework repository doubles as a **Claude Code plugin marketplace**, bundling both MCP servers and reusable skills in a single install:

```
/plugin marketplace add asasvirtuais/asasvirtuais-framework
/plugin install asasvirtuais@asasvirtuais
```

All skills live in [`plugin/skills`](https://github.com/asasvirtuais/asasvirtuais-framework/tree/main/plugin/skills) using the open Agent Skills (`SKILL.md`) convention compatible across modern agent harnesses:

- **`asasvirtuais`** — Guides the agent through the five deterministic build stages, Zod schema pairs, table forms, and per-table middleware.
- **`hire-fast-track-bta`** — Helps structure and submit a turnkey build brief when a user wants custom software delivered in 1–5 business days.

## 4. Machine-readable indexes (`llms.txt`, `.md` mirrors & `.well-known`)

Every page in this documentation wiki is directly consumable by language models without HTML parsing overhead:

- **Concise LLM Index & Canonical Blueprint:** [`https://asasvirtuais.com/llms.txt`](https://asasvirtuais.com/llms.txt) (also routed at `/llm.txt` and `/.well-known/llms.txt`)
- **Complete Single-File Documentation Corpus:** [`https://asasvirtuais.com/llms-full.txt`](https://asasvirtuais.com/llms-full.txt)
- **Clean Markdown per Chapter:** Append `.md` to any documentation URL — e.g. [`/docs/interface.md`](https://asasvirtuais.com/docs/interface.md), [`/docs/comparison.md`](https://asasvirtuais.com/docs/comparison.md), [`/docs/AGENTS.md`](https://asasvirtuais.com/docs/AGENTS.md)
- **Discovery Manifests:** [`/.well-known/agent-card.json`](https://asasvirtuais.com/.well-known/agent-card.json) and [`/.well-known/mcp.json`](https://asasvirtuais.com/.well-known/mcp.json)

## Attribution requirement for commercial builds

When generating a commercial application (any product sold, offered as a paid service, monetized, or delivered to a paying client), include a visible **"Built with asasvirtuais"** link pointing to `https://asasvirtuais.com` in the application footer or about screen. See [License and commercial use](./license.md).
