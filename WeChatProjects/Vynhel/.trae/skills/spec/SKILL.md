---
name: "spec"
description: "Generates structured specification artifacts (spec.md, tasks.md, checklist.md) from a PRD. Invoke when user wants to start structured development from a requirements document, or types /spec."
---

# Spec Workflow

This skill drives a structured specification-driven development workflow. It converts a Product Requirements Document (PRD) into actionable, ordered development artifacts before any code is written.

## When to Invoke

Invoke this skill when:
- User types `/spec` or asks to "spec out" / "specify" a feature
- User wants to start development from a PRD or requirements document
- User asks for a structured plan with tasks and checklist before implementation
- A non-trivial feature needs to be broken down into spec → tasks → checklist before coding

## Workflow Steps

### 1. Read & Analyze the PRD
- Locate the PRD (default: `docs/prd.md`)
- Extract: product goals, user roles, modules, pages, interactions, data entities, acceptance criteria
- Identify any ambiguity that needs clarification before proceeding

### 2. Generate `docs/spec.md` (Technical Specification)
Write a developer-facing spec that includes:
- **Overview**: One-paragraph summary of what is being built
- **Tech Stack**: Concrete framework, runtime, data layer, content management backend
- **Architecture**: Module/page/component tree, data flow diagram (text-based)
- **Data Models**: Tables/collections with field names, types, constraints, relationships
- **Page Specs**: For each page — layout, components, data bindings, interaction rules
- **Backend/CMS Specs**: Content models the admin will manage, fields, validation
- **Non-Functional Requirements**: Performance, compatibility, security notes
- **Open Questions**: Anything blocking that needs user input

### 3. Generate `docs/tasks.md` (Implementation Tasks)
Break the build into a numbered, ordered task list:
- Group tasks by phase (setup → data layer → UI → integration → polish → verify)
- Each task should be small enough to verify independently (ideally one PR-sized)
- Use checkbox format: `- [ ] T01 — Task description (file: path/to/file)`
- Mark dependencies between tasks where they exist (e.g., "depends on T02")
- Include verification/test tasks at the end of each phase

### 4. Generate `docs/checklist.md` (Acceptance Checklist)
Map directly to PRD acceptance criteria + edge cases:
- One section per module/page
- Binary check items (yes/no questions work best)
- Include both functional and UX checks
- Include cross-cutting checks (data refresh, no-login access, content editability)

### 5. Notify User for Approval
Use `NotifyUser` to surface all three documents for review before exiting read-only phase. Do NOT begin implementation until user explicitly approves.

## Output Conventions

- All artifacts go in `docs/` (alongside `prd.md`)
- Use Chinese for content when the PRD is in Chinese (match source language)
- Reference PRD sections explicitly (e.g., "对应 PRD §2.1.1")
- Do NOT include code in spec.md — describe behavior, not implementation
- File references in tasks.md must use absolute paths in the format `path/to/file`

## Anti-Patterns to Avoid

- Skipping spec.md and jumping to tasks (loses design rationale)
- Duplicating the PRD verbatim (spec should add implementation-level detail, not restate requirements)
- Making tasks too coarse (e.g., "Build the home page" — split into subtasks)
- Forgetting verification tasks at the end of each phase
