# asasvirtuais docs

These Markdown files are the source of the documentation published at
**[asasvirtuais.com/docs](https://asasvirtuais.com/docs)**.

## Start here

- [For AI assistants](./ai-assistants.md)
- [Introduction](./introduction.md)
- [Why this framework?](./why.md)
- [Limitations](./limitations.md)
- [Getting started](./getting-started.md)
- [Comparison](./comparison.md)

## Core concepts

- [Forms](./forms.md)
- [The Asas Virtuais Interface](./interface.md)
- [Server code](./server-code.md)
- [Table middleware and security](./middleware.md)
- [Workflows and custom features](./workflows.md)
- [The rules](./rules.md)
- [Adapters](./adapters.md)

## Guides

- [Building an app](./building-an-app.md)
- [Coding agents](./coding-agents.md)

## Reference

- [API reference](./api-reference.md)
- [FAQ](./faq.md)

## Company

- [Hire & consulting](./hire.md)
- [License and commercial use](./license.md)
- [Ecosystem & sponsorship](./support.md)

## Writing docs

Each page starts with front matter (`title`, `description`, `order`, `section`). Links between pages are relative
(`./forms.md`), so they work on GitHub and on the site. After changing a page here, run `pnpm sync-docs` in the
[asasvirtuais.com repository](https://github.com/asasvirtuais/asasvirtuais) to publish it.
