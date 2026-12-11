# 09 — Agent tooling and platforms

Public direction: [Roadmap](../packages/content/roadmap.md).

- [ ] Define the package boundary for agent session compositions before implementing them ([20](./20-chat-experience.md)).
- [ ] Add OpenUI support and MCP-UI integration; define adapters, interaction contracts and host expectations first.
- [ ] Extend agent skills with integration and composition guidance instead of duplicating the existing installation skill.
- [ ] Define shared API contracts for React Native alongside React, documenting platform differences, then release React Native components.

Base UI owns primitive behavior; Erbium owns design, composition and documented API decisions. Keep integrations composable and avoid app-specific session persistence or routing in UI primitives.
