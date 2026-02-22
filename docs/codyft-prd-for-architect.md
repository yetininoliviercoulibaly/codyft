# Codyft — Product Requirements Document (PRD)

> **Document destiné à l'agent Architecture**
> Contient toute l'information nécessaire pour produire un Architecture Decision Document aligné avec la vision produit.

**Projet** : Codyft
**Date** : 20 février 2026
**Auteur** : Yetinin (Senior freelance developer, 17 ans d'expérience .NET, spécialiste NestJS/hexagonal/AI)

---

## 1. Résumé exécutif

**Codyft** est un skill OpenClaw open-source qui orchestre du codage autonome. L'utilisateur définit des tâches (via Telegram/WhatsApp ou YAML), un agent IA (Claude Code) les exécute en arrière-plan (pendant la nuit ou en parallèle du travail), et un rapport actionnable est livré sur messagerie au matin.

**Tagline** : *"Your code keeps drifting."*

**Ce n'est PAS un agent IA** — c'est la couche d'orchestration entre les agents de coding existants et les workflows du développeur. Analogie : Claude Code = Docker (runtime), Codyft = Kubernetes (orchestrateur).

---

## 2. Philosophie fondatrice — LIRE EN PREMIER

### 2.1 Dogfooding-first

Codyft est **d'abord un outil construit pour son créateur**. Le fondateur est le premier utilisateur. Chaque feature est validée par un usage réel sur ses projets (Deleggo, Konformiq) avant d'être proposée.

**Implications architecturales directes :**
- Le MVP doit tourner sur le VPS Debian du fondateur chaque nuit — pas dans le cloud
- Le runner local est le produit core. Le SaaS est optionnel
- La Phase 0 est un prototype moche mais fonctionnel en 2-3 semaines, pas un système distribué propre

### 2.2 Micro-SaaS lifestyle, pas startup VC

Objectif : €5-10k MRR de revenu complémentaire. Pas de levée de fonds, pas de course au "winner takes all".

**Implication** : l'architecture doit être maintenable par 1 personne. Pas d'over-engineering.

### 2.3 Self-hosted first, SaaS second

Le positionnement stratégique est celui de l'alternative self-hosted/open-source face aux géants cloud (GitHub Copilot Agent, OpenAI Codex, Devin). Comme n8n vs Zapier, Plausible vs Google Analytics.

**Implication** : le runner DOIT fonctionner de manière totalement autonome sans le SaaS. Le SaaS enrichit l'expérience mais ne la conditionne pas.

---

## 3. Architecture Dual-Mode (DÉCISION STRATÉGIQUE CRITIQUE)

L'architecture repose sur deux modes d'exécution pour le runner local :

### Mode Standalone (priorité 1, MVP)

- Le runner CLI s'exécute localement sur le VPS/machine de l'utilisateur
- L'utilisateur fournit ses propres clés API (Anthropic, GitHub)
- OpenClaw gère les triggers messaging (Telegram/WhatsApp) et la distribution du skill
- Le runner est 100% autonome — pas de dépendance au SaaS
- Peut envoyer des webhooks au SaaS dashboard si l'utilisateur le configure (optionnel)
- **C'est le mode par défaut et le premier à implémenter**

### Mode Gateway (priorité 2, Phase 2+)

- Le runner bascule en mode managé
- Plus besoin de clé API locale ("Zero-Secret")
- Les requêtes LLM transitent par la Gateway SaaS (.NET 10)
- La Gateway applique les limites de budget (Cost-Cap), le FinOps, et la sécurité
- Authentification via OAuth 2.0 Device Authorization Grant
- **Ce mode est pour les équipes/entreprises qui achètent le service Managed**

### Implémentation dans le code

La séparation doit être claire dans la structure du runner :
```
codyft-runner/src/modes/
├── standalone.ts   # Appels LLM directs via clés locales
└── gateway.ts      # Appels LLM via SaaS Codyft.Api (Zero-Secret)
```
Le Night Engine ne doit pas savoir dans quel mode il tourne — il appelle une interface abstraite.

---

## 4. Les 3 piliers du produit

### Pilier A — Sleep Queue (système de tâches)

Reçoit les instructions et les transforme en tâches exécutables.

**Input** : message Telegram en langage naturel OU fichier YAML structuré
**Output** : liste ordonnée de `SleepTask`

```typescript
interface SleepTask {
  id: string;                    // codyft-2026-02-20-001
  source: 'natural_language' | 'yaml' | 'github_issue';
  raw_input: string;
  type: 'implement' | 'review' | 'review-only' | 'refactor' | 'cicd';
  description: string;
  repo: string;
  branch_name: string;
  config: ResolvedTaskConfig;    // merge de global + projet + overrides tâche
  status: 'queued' | 'running' | 'success' | 'partial' | 'failed' | 'skipped';
  priority: number;
  estimated_complexity: 'small' | 'medium' | 'large';
  result?: TaskResult;
}
```

**MVP** : YAML uniquement, 1 tâche par nuit. Parsing NL en V2.

### Pilier B — Night Engine (orchestrateur d'exécution)

Pour chaque tâche dans la queue :

**Mode Review-Only (use case d'onboarding, risque zéro) :**
1. PREPARE → git clone/pull, lister PRs ouvertes via GitHub API
2. ANALYSE → Claude Code en mode review (read-only, aucune modification)
3. SYNTHÈSE → Agréger les reviews en Morning Report

**Mode Implement/Refactor (mode standard) :**
1. PREPARE → git clone/pull, checkout nouvelle branche `codyft/{task-id}`, charger contexte (CLAUDE.md)
2. EXECUTE → Lancer Claude Code en subprocess (wrapper cc-runner), timeout configurable (défaut 45min)
3. VALIDATE (Check Gate) → tests, lint, typecheck, self-review, vérification paths protégés
4. COMMIT & PR → git add/commit/push, créer PR draft sur GitHub
5. DECIDE → success → suivant / fail+skip → suivant / fail+stop → arrêt / fail+notify → pause
6. LOG → écrire dans le state local (durée, tokens, coût en $, résultat)

**Sécurité critique :**
- Chaque repo cloné dans un dossier isolé (`/tmp/codyft/{task-id}/`)
- Paths protégés vérifiés après exécution → rollback automatique si violés
- Jamais de push sur `main` — toujours sur des branches `codyft/`

**Le cc-runner (wrapper Claude Code CLI) est le composant le plus critique :**

| Risque | Mitigation requise |
|---|---|
| Couleurs ANSI dans stdout | Strip ANSI codes avant parsing |
| Prompts interactifs cachés | `--dangerously-skip-permissions` + `--no-interactive` |
| Encoding FR/spéciaux | Forcer UTF-8 (`LANG=en_US.UTF-8`) |
| Timeouts silencieux | Timeout configurable + kill signal + cleanup |
| Crash subprocess | Try/catch + retry (1x) + log détaillé |
| Output trop volumineux | Buffer limité + troncature début/fin |

### Pilier C — Morning Report (feedback loop)

```typescript
interface MorningReport {
  timestamp: string;
  tasks: TaskSummary[];
  total_tokens: number;
  total_cost_usd: number;          // coût réel en $ calculé
  total_cost_display: string;      // ex: "~$4.20 (~€3.90)"
  total_duration: string;
  actions: ReportAction[];         // merge, diff, rollback, relance
}
```

**Livré via OpenClaw → Telegram/WhatsApp**. Actions interactives : répondre "merge 1" déclenche le merge.

Exemple :
```
☀️ Rapport Codyft — 7h12

✅ DELG-042 — Implémentée, 4 fichiers modifiés, tests passent (12/12),
   PR prête → [lien]
⚠️ Refactoring PatientService — 80% fait, bloqué sur une dépendance
   circulaire. 2 options documentées → [lien]

📊 Tokens : ~45k | Coût : ~$2.80 (~€2.60) | Durée : 2h14

Répondre : "merge 1" · "montre le diff 2" · "abandonne 2"
```

### Module transversal — Check Gate

```typescript
interface CheckGateConfig {
  required_checks: CheckType[];    // ['tests', 'lint', 'typecheck']
  self_review: boolean;
  protected_paths: string[];       // glob patterns → rollback si touchés
  max_files_changed: number;       // alerte si trop de fichiers modifiés
  custom_scripts: string[];
}
```

---

## 5. Système de configuration (3 niveaux)

### Niveau 1 — Profil global (`codyft.config.yml`)

```yaml
defaults:
  autonomy: conservative       # conservative | balanced | yolo
  branch_strategy: feature-branch
  on_failure: skip-and-continue
  merge: never-auto
  notifications:
    on_task_complete: false
    on_blocker: true
    on_all_done: true
  limits:
    max_tokens_per_night: 500000
    max_duration_hours: 6
    stop_before: "06:00"
```

### Niveau 2 — Par projet (dans le même fichier)

```yaml
projects:
  deleggo:
    autonomy: conservative
    merge: never-auto
    required_checks: [tests, lint, type-check]
    protected_paths:
      - src/core/domain/**
      - .env*
  mon-side-project:
    autonomy: yolo
    merge: auto-if-tests-pass
    required_checks: [tests]
```

### Niveau 3 — Par tâche (override en langage naturel ou YAML inline)

### Presets intégrés

| Preset | Comportement | Cible |
|---|---|---|
| 🔒 `conservative` | Branches isolées, jamais merge auto, review humaine, paths protégés | Production/clients |
| ⚖️ `balanced` | Branches isolées, merge auto si checks passent, notif au matin | Projets perso sérieux |
| 🚀 `yolo` | Merge auto, checks basiques, max throughput | Prototypes |

---

## 6. Business Model — 3 piliers de revenus

| Pilier | Quoi | Prix |
|---|---|---|
| **1. Skill OSS** | Runner CLI open-source sur ClawHub | Gratuit |
| **2. Dashboard SaaS** | Web UI : historique, trends, analytics, actions en un clic | €14/mois |
| **3. Services** | Self-install Docker (gratuit), Setup Express (€149-299), Managed Hosting (€49-79/mois) | Variable |

**Implications architecturales :**
- Le runner (Pilier 1) est un package npm/skill OpenClaw indépendant
- Le dashboard SaaS (Pilier 2) est une app séparée (Next.js + .NET API)
- Le managed hosting (Pilier 3) nécessite un script d'installation automatisé + Docker Compose

---

## 7. Contraintes techniques NON-NÉGOCIABLES

### 7.1 OpenClaw est central, pas un plugin

OpenClaw n'est pas juste un proxy. C'est l'écosystème qui fournit :
- Les canaux de communication (Telegram, WhatsApp)
- La distribution du skill (ClawHub)
- Le système de secrets (variables d'environnement chiffrées)
- Le framework d'interaction (messages entrants → skill → messages sortants)

Le runner Codyft **est** un skill OpenClaw. Il s'installe via `openclaw skill install codyft`.

### 7.2 Le runner est le produit core

Dans la hiérarchie des composants :
1. `codyft-runner` — LE produit. Tout commence et finit ici.
2. `codyft-web` + `codyft-api` — Enrichissement optionnel (dashboard SaaS).

Le SaaS ne doit JAMAIS être un prérequis pour utiliser le runner.

### 7.3 Agent-agnostique

MVP : Claude Code CLI uniquement.
Architecture : prévue pour supporter d'autres agents (Codex, Aider, modèles locaux) via une interface abstraite.

```typescript
interface AgentRunner {
  execute(task: SleepTask, config: AgentConfig): Promise<AgentResult>;
  review(paths: string[], config: ReviewConfig): Promise<ReviewResult>;
  abort(): Promise<void>;
}
```

Le cc-runner (Claude Code) est une implémentation de cette interface.

### 7.4 Secrets JAMAIS dans la config

Les clés API (Anthropic, GitHub) passent par le système de secrets d'OpenClaw (env vars chiffrées) en mode standalone, ou par le SaaS Gateway en mode gateway. Jamais dans `codyft.config.yml`.

### 7.5 Jamais sur main

Codyft ne push JAMAIS directement sur `main` ou `master`. Toujours sur des branches `codyft/{task-id}`. C'est une règle absolue, quel que soit le preset.

---

## 8. Stack technique validée

### Runner (Pilier 1) — TypeScript / Node.js

- **Langage** : TypeScript strict mode
- **Runtime** : Node.js (cohérent avec l'écosystème OpenClaw)
- **CLI** : Commander.js
- **Subprocess** : child_process (pour Claude Code CLI)
- **Git** : simple-git ou isomorphic-git
- **Scheduler** : node-cron
- **Distribution** : npm package + skill OpenClaw sur ClawHub

### SaaS Backend (Pilier 2) — .NET 10

- **Framework** : ASP.NET Core (.NET 10)
- **Architecture** : Hexagonale stricte (Domain/Application/Infrastructure/Api)
- **ORM** : Entity Framework Core 10 (Fluent API uniquement, JAMAIS d'annotations dans le Domain)
- **Base de données** : PostgreSQL
- **Real-time** : SignalR (WebSockets) pour les statuts en temps réel
- **Bus** : Redis Pub/Sub pour l'ingestion async des signaux des runners
- **Auth** : ASP.NET Core Identity + JWT (dashboard) + OAuth 2.0 Device Code Flow (CLI gateway mode)
- **API** : RESTful, OpenAPI 3.1 comme source de vérité
- **Erreurs** : RFC 7807 (Problem Details) strict
- **Observabilité** : OpenTelemetry + Serilog (logs structurés)
- **Naming** : C# PascalCase, JSON/TS camelCase, PostgreSQL snake_case (via EFCore.NamingConventions)

### SaaS Frontend (Pilier 2) — Next.js 15

- **Framework** : Next.js 15 (App Router, React Server Components)
- **Styling** : Tailwind CSS v4 + shadcn/ui
- **State** : Zustand pour l'état local interactif
- **Types** : Générés automatiquement depuis OpenAPI 3.1
- **Hébergement** : Vercel

### Infrastructure

- **CI/CD** : GitHub Actions
- **Containers** : Docker / Docker Compose (runner self-install + API .NET)
- **Hébergement SaaS** : Vercel (frontend) + Railway/Fly.io (API .NET)

---

## 9. Structure du runner (produit core)

```text
codyft-runner/                      # Le Produit Core
├── SKILL.md                        # Description pour OpenClaw / ClawHub
├── package.json
├── codyft.config.yml               # Config par défaut
├── src/
│   ├── index.ts                    # Point d'entrée du skill OpenClaw
│   ├── sleep-queue/
│   │   ├── parser.ts               # YAML (MVP) / NL (V2) → SleepTask
│   │   └── scheduler.ts            # Priorisation + cron
│   ├── night-engine/
│   │   ├── orchestrator.ts         # Boucle principale d'exécution
│   │   ├── git-manager.ts          # Clone, branch, push, PR (GitHub API)
│   │   ├── check-gate.ts           # Tests, lint, self-review, protected paths
│   │   └── agents/
│   │       ├── agent-runner.ts     # Interface abstraite AgentRunner
│   │       └── cc-runner.ts        # Implémentation Claude Code CLI
│   ├── reporting/
│   │   ├── morning-report.ts       # Génération du rapport formaté
│   │   └── alert-engine.ts         # Notifications temps réel si bloquant
│   ├── config/
│   │   ├── loader.ts               # Merge global + projet + task overrides
│   │   └── presets.ts              # conservative, balanced, yolo
│   ├── modes/
│   │   ├── standalone.ts           # Appels LLM directs via clés locales
│   │   └── gateway.ts              # Appels LLM via SaaS (Zero-Secret)
│   └── logger/
│       └── audit-logger.ts         # Traces d'audit locales (.codyft/run.log)
├── templates/
│   └── morning-report.md           # Template du rapport Telegram
└── docker/
    └── docker-compose.yml          # Self-install stack (OpenClaw + Codyft)
```

---

## 10. Structure SaaS (optionnel)

```text
codyft-api/                         # Backend SaaS Optionnel (.NET 10)
├── src/
│   ├── Codyft.Domain/              # Entités POCO NUES, Interfaces (ILLMProvider, etc.)
│   ├── Codyft.Application/         # Logique métier, Cost-Cap Engine, CQRS
│   ├── Codyft.Infrastructure/      # EF Core Fluent API, Redis, OpenTelemetry
│   └── Codyft.Api/                 # Controllers, SignalR Hubs, OpenAPI 3.1
├── tests/
│   ├── Codyft.Domain.UnitTests/
│   └── Codyft.Api.IntegrationTests/
└── Codyft.sln

codyft-web/                         # Frontend SaaS (Next.js 15)
├── src/
│   ├── app/                        # App Router (Dashboard, Login, Settings, Morning Report viewer)
│   ├── components/
│   │   ├── finops/                 # Widgets FinOps (Budget, Coût, Trends)
│   │   └── review/                 # Diff viewer, Agent Timeline
│   ├── lib/
│   │   ├── auth/                   # Session & permissions
│   │   └── store/                  # Zustand
│   └── types/                      # Types TS générés depuis OpenAPI
└── middleware.ts
```

---

## 11. Flux de données complet

```
[Utilisateur le soir]
    │ "implémente DELG-042 et review PR #18"
    ▼
[Telegram/WhatsApp]
    │
    ▼
[OpenClaw Gateway] → route vers Codyft skill (runner local)
    │
    ▼
[Sleep Queue] → parse → SleepTasks → schedule (cron ou immédiat)
    │
    ▼ (exécution)
[Night Engine]
    ├─► Tâche 1: git clone → cc-runner (Claude Code) → Check Gate ✅ → push + PR
    └─► Tâche 2: git clone → cc-runner (review-only) → ⚠️ → push comments
    │
    ├─► [Mode Standalone] Appels LLM directs (clé locale)
    └─► [Mode Gateway]   Appels LLM via SaaS .NET (Zero-Secret + Cost-Cap)
    │
    ▼
[Morning Report] → message formaté → OpenClaw → Telegram
    │
    ├─► [Optionnel] Webhook → SaaS Dashboard (historique, trends)
    │
    ▼
[Utilisateur le matin] → "merge 1" → [OpenClaw] → [Codyft] → merge
```

---

## 12. Diagramme Zero-Secret (Mode Gateway uniquement)

```
Developer (CLI Runner)                    Codyft SaaS (.NET API)              LLM (OpenAI/Anthropic)
        │                                        │                                   │
        │── 1. `codyft login` (Device Code) ───>│                                   │
        │<── 2. Prompt Web Login ───────────────│                                   │
        │── 3. Auth via browser ────────────────>│                                   │
        │<── 4. Refresh Token ──────────────────│                                   │
        │                                        │                                   │
        │   ── Execution d'une tâche ──          │                                   │
        │                                        │                                   │
        │── 5. Request short-lived JWT ─────────>│                                   │
        │<── 6. Access Token (5 min) ───────────│                                   │
        │── 7. Send prompt + context + JWT ─────>│                                   │
        │                                        │── 8. Call LLM (secure key) ──────>│
        │                                        │<── 9. Stream response ────────────│
        │<── 10. Stream to CLI ─────────────────│                                   │
```

---

## 13. MVP Scope (Phase 0 — prototype 2-3 semaines)

### IN (MVP strict)

- 1 tâche par nuit (implement OU review-only)
- Config YAML uniquement (pas de parsing NL)
- Claude Code uniquement (pas d'autres agents)
- Preset `conservative` uniquement
- Morning Report texte simple (avec coût en €/$)
- Telegram uniquement
- Tests check seulement (pas lint/typecheck/self-review)
- GitHub uniquement
- Mode Standalone uniquement (pas de Gateway SaaS)
- Stop/abandonne basique

### OUT (V2+)

- Multi-tâches (Sleep Queue complète)
- Parsing langage naturel
- Multi-agents
- Presets custom
- Actions interactives Telegram
- WhatsApp, Discord
- Lint, typecheck, self-review
- GitLab, Bitbucket
- Mode Gateway (SaaS)
- Mode Pair (reprise de main)

---

## 14. Contexte du fondateur

- **Profil** : Senior freelance, 17 ans de .NET, certifié Generative AI
- **Projets actuels** : Deleggo (pharma CRM), Konformiq (compliance packaging), Facture BTP Pro
- **Expérience pertinente** : bmad-runner (automation Claude Code sur VPS Debian — a déjà résolu les problèmes d'encoding, ANSI, timeouts)
- **Environnement** : Windows (dev) + Debian/Ubuntu VPS (production)
- **Dogfooding cible** : Deleggo (NestJS, hexagonal architecture, Telegram bot)

---

## 15. Règles pour l'agent Architecture

### À FAIRE

- Prioriser le runner local comme composant principal
- Respecter l'architecture Dual-Mode (standalone par défaut, gateway optionnel)
- Garder OpenClaw comme couche centrale de messaging et distribution
- Maintenir la séparation claire entre le runner (TypeScript) et le SaaS (.NET 10)
- Prévoir l'interface abstraite AgentRunner pour l'agnosticité
- Vérifier que le MVP est atteignable en 2-3 semaines (prototype) puis 4-6 semaines (skill propre)
- Appliquer l'architecture hexagonale stricte côté .NET (POCO nues, Fluent API, pas d'annotations)

### À NE PAS FAIRE

- Ne pas rendre le SaaS obligatoire pour utiliser le runner
- Ne pas réduire OpenClaw à un simple plugin/proxy
- Ne pas designer un système distribué complexe pour le MVP
- Ne pas mélanger les responsabilités runner/SaaS
- Ne pas oublier le Check Gate dans la structure du runner
- Ne pas oublier le Morning Report en mode standalone (c'est OpenClaw qui l'envoie, pas le SaaS)
- Ne pas utiliser d'annotations EF dans le projet Domain .NET

---

*Ce document est la source de vérité pour l'architecture de Codyft. En cas de conflit avec d'autres documents, ce PRD prévaut.*
