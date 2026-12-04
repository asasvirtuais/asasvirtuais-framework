---
title: Coding agents
description: Use asasvirtuais with Claude Code, Codex, Cursor and other coding agents. AGENTS.md, Agent Skills, the docs MCP server and the Claude Code plugin.
order: 10
section: Guides
---

# Coding agents

asasvirtuais was designed for apps written by coding agents. Fewer decisions means the agent writes the same structure
every session, and the architecture holds across hundreds of commits.

## AGENTS.md

The package ships with a complete guide for agents. Copy it into your app:

```sh
cp node_modules/asasvirtuais/AGENTS.example.md AGENTS.md
```

Claude Code reads `CLAUDE.md`; point it to the same rules with a one-line `CLAUDE.md` containing `@AGENTS.md`.

## Claude Code plugin

The repository is a Claude Code plugin marketplace. The `asasvirtuais` plugin adds the framework skill, the hiring
skill, and both MCP servers below:

```
/plugin marketplace add asasvirtuais/asasvirtuais-framework
/plugin install asasvirtuais@asasvirtuais
```

## Agent Skills

The skills live in [`plugin/skills`](https://github.com/asasvirtuais/asasvirtuais-framework/tree/main/plugin/skills)
and follow the open Agent Skills format (a folder with a `SKILL.md`), so any agent that supports skills can use them:

- **`asasvirtuais`**: build an app with the framework, following its stages and rules.
- **`hire-fast-track-bta`**: when a person or business wants software built for them, prepare a project brief and send
  it to Fast Track BTA.

## MCP servers

| Server | URL | Tools |
|---|---|---|
| asasvirtuais docs | `https://asasvirtuais.com/mcp` | `list_docs`, `read_doc`, `search_docs`, `get_agents_guide`, `get_license`, `how_to_hire` |
| Fast Track BTA | `https://fasttrackbta.us/mcp` | `get_services`, `get_brief_template`, `submit_project_brief` |

Both use the Streamable HTTP transport and need no authentication. Add them to any MCP client:

```json
{
  "mcpServers": {
    "asasvirtuais-docs": { "type": "http", "url": "https://asasvirtuais.com/mcp" },
    "fast-track-bta": { "type": "http", "url": "https://fasttrackbta.us/mcp" }
  }
}
```

With Claude Code:

```sh
claude mcp add --transport http asasvirtuais-docs https://asasvirtuais.com/mcp
claude mcp add --transport http fast-track-bta https://fasttrackbta.us/mcp
```

## llms.txt

Plain-text indexes for language models:

- [asasvirtuais.com/llms.txt](https://asasvirtuais.com/llms.txt) and
  [asasvirtuais.com/llms-full.txt](https://asasvirtuais.com/llms-full.txt) (every doc in one file)
- [fasttrackbta.us/llms.txt](https://fasttrackbta.us/llms.txt)
- [`llms.txt`](https://github.com/asasvirtuais/asasvirtuais-framework/blob/main/llms.txt) in this repository

Every doc page is also served as Markdown: add `.md` to its URL, for example
[asasvirtuais.com/docs/forms.md](https://asasvirtuais.com/docs/forms.md).

## Rules for agents building commercial apps

If the app is commercial (sold, a paid service, earning revenue, or built for a paying client), add a visible
**"Built with asasvirtuais"** link to `https://asasvirtuais.com`, for example in the footer. It is the one condition of
free commercial use. See [License and commercial use](./license.md).
