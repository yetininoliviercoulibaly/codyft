---
stepsCompleted:
  - "step-01-init"
  - "step-02-context"
  - "step-03-starter"
  - "step-04-decisions"
  - "step-05-patterns"
  - "step-06-structure"
  - "step-07-validation"
inputDocuments:
  - "c:\\Source\\codyft\\docs\\planning-artifacts\\prd.md"
workflowType: "architecture"
project_name: "Codyft"
user_name: "Alex"
date: "2026-02-20"
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Project Context Analysis

### Requirements Overview

### Requirements Overview

**Functional Requirements:**

- **Orchestration & Automation:** Execution of local AI agents configured by CLI.
- **Workflow Triggers:** Native messaging integration (Telegram, WhatsApp) via **OpenClaw**.
- **Control & Rollback:** Safe execution environment with automatic destructive rollbacks upon failure.
- **Dual-Mode Operation:**
  - _Standalone Mode:_ Fully self-hosted, local API keys, true to the "n8n/Zapier" autonomous vision.
  - _Gateway Mode:_ Managed SaaS backend providing Cost-Cap, FinOps ("Morning Report"), and Zero-Secret security.

**Non-Functional Requirements:**

- **Strategic Independence:** Codyft is an OpenClaw skill first. It must be able to run independently without the SaaS.
- **Security ("Zero-Secret" in Gateway Mode):** When connected to SaaS, local agents request keys dynamically through the API to protect budgets.
- **Absolute State Reliability:** Changes must never corrupt a user's local repository. Operations result strictly in "Review-Only" PRs.
- **UX performance:** Dynamic cost caps and rapid code diff rendering in the SaaS dashboard.

**Scale & Complexity:**

- Primary domain: **Hybrid Ecosystem** (Autonomous OpenClaw Node CLI, optional public C#/PgSQL SaaS API, Next.js Dashboard).
- Complexity level: **High** (Dual-mode execution, ecosystem integration, local sandboxing).

### Technical Constraints & Dependencies

- **Deployment Agnosticism:** The SaaS platform runs in the Cloud, but the Local Runner must execute reliably on heterogeneous user hardware via Docker/CLI scripts.
- **Third-Party Integrations:** Telegram Bot API for interaction, LLM APIs (OpenAI, Anthropic) via OpenClaw Gateway.

### Cross-Cutting Concerns Identified

- **Immutable Audit Trails:** Essential for accurate FinOps tracking (token usage, duration, prompt costs).

## Starter Template Evaluation

### Primary Technology Domain

Hybrid Full-Stack (SaaS Web App + API) & CLI Tools, basé sur l'analyse des besoins du projet.

### Starter Options Considered

1.  **Frontend (SaaS Dashboard):** `create-next-app` (Next.js 15) avec Tailwind CSS et `shadcn/ui`.
2.  **Backend (SaaS API):** `dotnet new webapi` (**.NET 10**) structuré en **Architecture Hexagonale (Clean Architecture)** avec OpenAPI 3.1 et Entity Framework Core 10.
3.  **Local Runner (CLI):** `create-ts-cli-app` ou `cli-typescript-starter` (Node.js + TypeScript).

### Selected Starters: Official Next.js, .NET 10 Web API, and TS CLI Starter

**Rationale for Selection:**
Ces starters officiels ou communautaires majeurs correspondent exactement aux spécifications du PRD, en misant sur l'avenir avec .NET 10.

- **.NET 10 (Backend) :** Le backend sera conçu avec une **Architecture Hexagonale**. Cela est vital pour garantir que le moteur de base de SikaFlow/Codyft soit agnostique vis-à-vis des fournisseurs d'IA. Ainsi, qu'il s'agisse d'OpenAI, d'Anthropic, ou de modèles open-source futurs, ils ne seront que des "Adapters" implémentant un "Port" défini par notre domaine. .NET 10 apporte d'énormes gains de performances et de sécurité.
- **Next.js 15 (Frontend) :** Offre un support stable de React 19 et du routage App Router, idéal pour un dashboard interactif interactif nécessitant un rendu rapide des diffs de code.
- **Local Runner (TS CLI) :** Permet de structurer proprement l'agent local (Typage fort, Commander.js, bundling natif).

**Initialization Commands:**

```bash
# 1. Frontend (Next.js 15 + shadcn/ui)
npx create-next-app@latest codyft-web --typescript --tailwind --eslint --app
cd codyft-web && npx shadcn@latest init

# 2. Backend (.NET 10 Web API - Base Hexagonale)
# Assurez-vous d'avoir installé le SDK .NET 10 Preview/RC
dotnet new sln -n Codyft
# Création des couches Clean Architecture
dotnet new classlib -n Codyft.Domain
dotnet new classlib -n Codyft.Application
dotnet new classlib -n Codyft.Infrastructure
dotnet new webapi -n Codyft.Api -f net10.0
# + Ajout des références de projets...

# 3. Local Runner (Node.js TS CLI)
npx @canseyran/create-ts-cli-app codyft-runner
```

**Architectural Decisions Provided by Starters:**

- **Language & Runtime:** TypeScript (Strict Mode) pour le Frontend et le Runner ; C# 14 (**.NET 10**) pour le Backend.
- **Styling Solution:** Tailwind CSS v4 intégré par défaut côté Next.js, prêt à accueillir les composants abstraits de `shadcn/ui`.
- **Code Organization:** Architecture Hexagonale stricte pour le backend (Domaine isolé, Dépendances vers l'intérieur uniquement).
- **Development Experience:** Hot-reloading natif sur les 3 environnements, Swagger/OpenAPI 3.1 pré-configuré sur .NET 10 pour la documentation de l'API SaaS.

## Core Architectural Decisions

### Decision Priority Analysis

**Critical Decisions (Block Implementation):**

- Execution Strategy: **Dual-Mode Runner** (Standalone OpenClaw Skill vs Managed SaaS Gateway).
- Messaging Layer: OpenClaw serves as the core distribution and messaging engine (Telegram, etc.), not just a proxy plugin.

**Important Decisions (Shape Architecture):**

- API Pattern: RESTful avec contrats OpenAPI 3.1 pour le SaaS.
- Frontend State: Next.js Server Actions + Zustand pour le Dashboard SaaS.
- Infrastructure: Backend SaaS Dockerisé + Frontend Vercel. Runner distribué via NPM (OpenClaw).

### Architecture "Dual-Mode" (Le Cœur Stratégique)

Codyft est avant tout un outil d'automatisation "dogfooding-first" pour le développeur. Il est construit sur l'écosystème **OpenClaw**.

1. **Mode Standalone (La Vision Originelle) :**
   Le runner CLI s'exécute localement. L'utilisateur fournit sa propre clé API (OpenAI/Anthropic). OpenClaw gère directement les triggers externes (Telegram) et la distribution des tâches. Le runner est autonome. S'il le souhaite, il peut juste envoyer des webhooks au SaaS pour alimenter le dashboard. C'est l'approche pure "Open Source & Auto-hébergé".

2. **Mode Gateway (Le SaaS Premium) :**
   Le runner bascule en mode managé. Il ne nécessite plus de clé API locale ("Zero-Secret"). Toutes les requêtes LLM d'OpenClaw transitent par la Gateway SaaS (.NET 10). La Gateway applique les limites de budget (Cost-Cap) et relaie les réponses.

### Data Architecture (SaaS)

La persistance principale du SaaS se fait sur **PostgreSQL** via EF Core 10.
L'ingestion asynchrone passe par un bus **Redis Pub/Sub** pour relayer les statuts en temps réel au Dashboard Web via **SignalR** (WebSockets), garantissant une Timeline fluide.

### Authentication & Security (SaaS Gateway)

- **SaaS Dashboard:** Protégé par **ASP.NET Core Identity + JWT**.
- **CLI Runner (Mode Gateway):** Utilise le **OAuth 2.0 Device Authorization Grant**. Le développeur se loggue via son navigateur, obtient un Refresh Token, et demande des Access Tokens courts pour valider ses appels LLM via le backend .NET.

### API & Communication Patterns

L'API .NET expose des endpoints **RESTful classiques**, documentés nativement via **OpenAPI 3.1**. Ces spécifications OpenAPI servent de source de vérité pour générer automatiquement les clients et le typage TypeScript dans Next.js et le CLI Node.js, assurant une conformité parfaite de bout en bout.

### Frontend & Infrastructure

Le dashboard exploite la puissance des **React Server Components (RSC)** de Next.js pour réduire le code client, avec **Zustand** gérant l'état local interactif.
L'infrastructure est modulaire : **Vercel** pour le Frontend, **Conteneurs Docker** orchestrés pour l'API .NET, et une pipeline unifiée gérée par **GitHub Actions**.

## Local Runner Internal Architecture (The Core Product)

Le Runner s'architecture autour de 3 piliers principaux et d'un module de sécurité.

### Pilier A - Sleep Queue (Task System)

Reçoit les instructions (YAML pour le MVP Phase 0, NLP via Telegram en V2) et les transforme en liste d'exécution ordonnée.

### Pilier B - Night Engine (Execution Orchestrator)

Orchestre le cycle de vie de chaque tâche isolée :

1. **PREPARE :** Git clone isolé dans `/tmp/codyft/{task-id}/`, checkout branch.
2. **EXECUTE :** Lancement de l'agent en sous-process (ex: `cc-runner` pour Claude Code).
3. **VALIDATE (Check Gate) :** Module de sécurité critique validant les tests, le lint, et garantissant l'intégrité des **Protected Paths** (rollback automatique si violés).
4. **COMMIT & PR :** Push sur `codyft/{task-id}` (JAMAIS sur `main`).
5. **LOG :** Audit local transactionnel.

L'Exécution est "Agent-Agnostic" via l'interface abstraite `AgentRunner`. L'implémentation par défaut exploite Claude Code CLI, enveloppée de mitigations strictes (Strip ANSI, non-interactive mode, UTF-8 forcé, timeouts de 45min).

### Pilier C - Morning Report (Feedback Loop)

Génération d'un rapport structuré livré au matin via OpenClaw (Telegram). Inclut le statut des PRs, les blocages, le nombre de tokens et le **Coût réel en USD**.

### Configuration System (3 Levels)

- **Niveau 1 Global :** `codyft.config.yml` (Defaults).
- **Niveau 2 Projet :** Surcharges par projet défini.
- **Niveau 3 Tâche :** Overrides instantanés.
  L'exécution repose sur des Presets (ex: `conservative` pour la prod nécessitant review humaine, `yolo` pour les prototypes persos). Les **Secrets** n'existent jamais dans cette config, ils résident dans le Vault OpenClaw.

### MVP Scope (Phase 0) Constraints

L'architecture Phase 0 restreint le scope pour garantir un release "Dogfooding-First" en 3 semaines : **1 seule tâche/nuit**, Config **YAML**, Agent **Claude Code** pur, preset **Conservative**, Notification **Telegram**, Check de **Tests uniquement**, Git **GitHub**, en mode **Standalone obligatoire**.

## Implementation Patterns & Consistency Rules

### Pattern Categories Defined

**Critical Conflict Points Identified:**
3 areas where AI agents could make different choices (Naming, Error Formatting, Data Persistence).

### Naming Patterns

**Database & API Naming Conventions:**

- **C# Backend:** `PascalCase` pour les classes, méthodes et propriétés.
- **API JSON & TypeScript:** `camelCase` strict de bout en bout.
- **PostgreSQL:** `snake_case` (géré par une convention EF Core globale, ex: `EFCore.NamingConventions`).
- **Fichiers TypeScript/Next.js:** `kebab-case` pour les fichiers (ex: `user-profile.tsx`) et `PascalCase` pour les composants React.

### Format Patterns

**API Response Formats (Erreurs):**

- Utilisation stricte du standard **RFC 7807 (Problem Details)** pour toutes les erreurs d'API.
- `{ "type": "...", "title": "...", "status": 400, "detail": "..." }`
- Géré nativement par le middleware `.NET 10`.

**Architecture Hexagonale (Règles Fondamentales):**

- **Entités de Domaine Nues (Naked Entities) :** Aucune annotation Entity Framework (pas de `[Table]`, `[Column]`, `[Key]`, ni de références à `System.ComponentModel.DataAnnotations`) n'est autorisée dans le projet `Domain`. Les entités doivent être de purs objets C# (POCO).
- **Mapping d'Infrastructure :** Tout le schéma de base de données et le mapping ORM DOIVENT être définis dans le projet `Infrastructure` via l'API Fluent d'EF Core (implémentations de `IEntityTypeConfiguration<T>`).

### Process & Infrastructure Patterns

**Local Runner Logs & State:**

- Les exécutions de l'agent local doivent persister un fichier de log local (ex: `.codyft/run.log`) de façon transactionnelle en plus du stream distant.
- Cela garantit une trace d'audit inaltérable côté client, essentielle pour justifier les requêtes de facturation (FinOps), même en cas de crash réseau avant l'envoi au backend SaaS.

**Observabilité Backend :**

- **OpenTelemetry & Logs Structurés :** Le backend API doit intégrer une observabilité complète (Traces, Metrics, Logs structurés via _Serilog_) pour surveiller les performances, retracer les appels LLM (Gateway "Zero-Secret") et auditer l'activité asynchrone des 10k runners.

### Enforcement Guidelines

**All AI Agents MUST:**

- Use explicit Fluent API configurations for every database entity residing in the Infrastructure layer.
- Always implement the Problem Details RFC for API failures and validations.
- Ensure the Local Runner securely logs its actions to disk before attempting network operations.

## Project Structure & Boundaries

### Complete Project Directory Structure

```text
codyft-monorepo/
├── codyft-api/                 # Backend SaaS Optionnel (.NET 10 Hexagonal)
│   ├── src/
│   │   ├── Codyft.Domain/          # Entités POCO NUES, Interfaces
│   │   ├── Codyft.Application/     # Cost-Cap Engine, Logique métier SaaS
│   │   ├── Codyft.Infrastructure/  # EF Core (Fluent API), OpenTelemetry
│   │   └── Codyft.Api/             # Controllers, SignalR Hubs, OpenAPI 3.1
│   └── Codyft.sln
│
├── codyft-web/                 # Frontend SaaS Manager (Next.js 15)
│   ├── src/
│   │   ├── app/                    # Configuration des agents, Morning Report
│   │   └── components/             # Dashboard UI (shadcn)
│   └── middleware.ts
│
└── codyft-runner/                      # Skill OpenClaw + CLI standalone
    ├── SKILL.md                        # Manifeste OpenClaw (requis pour ClawHub)
    ├── package.json                    # "openclaw-skill", pointe vers index.ts (bin: cli.ts)
    ├── codyft.config.yml               # Defaults
    └── src/
        ├── index.ts                    # Entry point OpenClaw skill (PRIMARY)
        ├── cli.ts                      # Entry point CLI standalone (SECONDARY)
        │
        ├── sleep-queue/                # Pilier A: Gestion de la file d'attente
        │   ├── parser.ts               # Parse le YAML (Phase 0) ou NLP (V2)
        │   └── scheduler.ts            # Produit les SleepTasks
        │
        ├── engine/                     # Pilier B: Night Engine (cœur métier, agnostique)
        │   ├── orchestrator.ts
        │   ├── git-manager.ts
        │   ├── check-gate.ts
        │   └── agents/
        │       ├── agent-runner.ts     # Interface abstraite
        │       └── cc-runner.ts        # Implémentation Claude Code
        │
        ├── adapters/                   # Couche d'adaptation (ports sortants)
        │   ├── openclaw-adapter.ts     # Messaging IN/OUT via OpenClaw channels
        │   ├── standalone-adapter.ts   # Messaging via console/fichiers (mode CLI)
        │   └── saas-webhook.ts         # Envoi optionnel vers dashboard SaaS
        │
        ├── modes/
        │   ├── standalone.ts           # Clés API locales
        │   └── gateway.ts              # API via SaaS (Zero-Secret)
        │
        ├── reporting/
        │   ├── morning-report.ts
        │   └── alert-engine.ts
        │
        ├── config/
        │   ├── loader.ts
        │   └── presets.ts
        │
        └── logger/
            └── audit-logger.ts
```

### Architectural Boundaries & Integration Points

**Le Cœur du Produit : Codyft Runner (Hexagonal Architecture)**
L'évolution majeure réside dans l'application de l'architecture hexagonale au sein même du Runner. Le `Night Engine` (cœur métier) est totalement agnostique de son mode de déclenchement ou de distribution.

- **Deux Entry Points Explicites :**
  - `index.ts` (Primaire) : Construit pour l'écosystème OpenClaw (trigger via Telegram, variables injectées par le ClawHub).
  - `cli.ts` (Secondaire) : Exécution manuelle pour les workflows locaux traditionnels.
- **Les Adapters (Ports Sortants) :** La communication, qu'elle soit entrante (commandes Mettre en pause, Lancer) ou sortante (Morning Report), passe par des interfaces. L'`openclaw-adapter.ts` enverra le rapport sur Telegram, tandis que le `standalone-adapter.ts` l'écrira dans la console ou dans un fichier.

**La Frontière SaaS (Gateway Mode) :**
Lorsque le mode Gateway est activé pour les équipes ou clients managés, la frontière s'établit via `gateway.ts`. Ce module intercepte les requêtes LLM du moteur et les envoie à la Gateway SaaS `.NET 10` avec un JWT éphémère. C'est ici que le "Zero-Secret" et le FinOps prennent vie.

**Frontend ↔ Backend:**
La communication est strictement régie par les contrats générés par OpenAPI 3.1 du SaaS.

## Architecture Validation Results

### Coherence Validation ✅

**Decision Compatibility:**
Le basculement vers une architecture **Dual-Mode** résout parfaitement la friction stratégique précédente. La stack .NET 10 / Next.js 15 est maintenue pour le SaaS (Pilier 2 et 3), tandis que le runner CLI Node.js reste un produit open-source autonome et fédérateur basé sur OpenClaw (Pilier 1). Les deux mondes cohabitent sans conflit technologique.

**Structure Alignment:**
La séparation claire entre `standalone.ts` et `gateway.ts` dans le Runner garantit que le produit peut démarrer comme un prototype simple (ugly but functional) et évoluer vers le SaaS managé sans réécriture majeure du moteur d'exécution (Night Engine).

### Requirements Coverage Validation ✅

**Strategic & Functional Coverage:**

- **Vision Originelle (Self-hosted) :** Préservée. OpenClaw redevient le centre nerveux du messaging (Telegram) et de l'exécution autonome.
- **FinOps & Zero-Secret :** Accessibles via le Mode Gateway (SaaS API). Les utilisateurs peuvent choisir entre la gratuité absolue (clés locales) et la gestion d'équipe sécurisée (SaaS).
- **Control & Rollback :** Garanti par l'isolation du Night Engine.

### Implementation Readiness Validation ✅

L'architecture est revenue à un scope réaliste pour un lancement "Dogfooding-First". Le développement peut commencer uniquement par le **Local Runner en mode Standalone** pour valider la valeur centrale, en repoussant le développement lourd du backend SaaS à la phase 2.

### Architecture Readiness Assessment

**Overall Status:** READY FOR IMPLEMENTATION

**Confidence Level:** HIGH. L'architecture est désormais alignée avec le business model (OSS + SaaS + Hosted) et la philosophie du créateur solo.

**Key Strengths:**

- Modèle Dual-Mode très flexible.
- Retour aux fondamentaux Open-Source et OpenClaw.
- MVP rapidement atteignable (Standalone local CLI).

### Implementation Handoff

**First Implementation Priority:**
Développer le CLI `codyft-runner` en Mode Standalone avec l'intégration OpenClaw native, et construire le "Night Engine" pour automatiser un premier workflow Git local de bout en bout.
