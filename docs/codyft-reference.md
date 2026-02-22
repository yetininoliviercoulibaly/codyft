# Codyft — Document de Référence Fondateur

> **"Your code keeps drifting."**
> Skill OpenClaw de codage autonome avec dashboard SaaS.

**Version** : 1.4
**Date** : 20 février 2026
**Auteur** : Yetinin
**Changelog** :
- v1.4 — Trois piliers de revenus : skill gratuit + dashboard SaaS + services (installation auto, setup express, managed hosting)
- v1.3 — Analyse concurrentielle complète, positionnement affiné face aux géants (Copilot Agent, Codex, Devin, Cursor, Kiro)
- v1.2 — Recentrage dogfooding-first, positionnement stratégique, accélération du plan d'exécution
- v1.1 — Intégration du feedback communautaire (mode Review-Only, coûts en €/$, mode Pair, robustesse cc-runner)

---

## Table des matières

1. [Vision Produit](#1-vision-produit)
2. [Architecture Technique](#2-architecture-technique)
3. [Business Model](#3-business-model)
4. [Positionnement Stratégique & Concurrence](#4-positionnement-stratégique)
5. [Plan d'Exécution](#5-plan-dexécution)
6. [Naming & Branding](#6-naming--branding)

---

## 1. Vision Produit

### 1.0 Philosophie — Dogfooding-first (🆕 v1.2)

**Codyft est d'abord un outil construit pour son créateur.** Le fondateur est le premier utilisateur, le premier testeur, et le premier bénéficiaire. Chaque feature est validée par un usage réel sur ses propres projets (Deleggo, Konformiq) avant d'être proposée à quiconque.

**Ce que ça implique concrètement :**
- Le MVP n'est pas un produit à vendre — c'est un outil qui doit marcher toutes les nuits sur le VPS du fondateur
- La priorité n'est pas la landing page, c'est un prototype fonctionnel utilisé en conditions réelles
- La validation ne vient pas d'une waitlist mais de résultats concrets : stories implémentées, temps gagné, PRs mergées
- Si Codyft ne change pas la productivité de son créateur, il ne sera pas proposé aux autres

**Ce que ça n'est pas :**
- Ce n'est pas un projet startup avec ambition de levée de fonds
- Ce n'est pas un produit qui cherche un marché — le marché, c'est le fondateur d'abord, et les devs comme lui ensuite
- Ce n'est pas un exercice théorique — si ça ne tourne pas en production sur Deleggo, rien d'autre ne compte

**Posture assumée** : micro-SaaS lifestyle. L'objectif est un revenu complémentaire significatif (€5-10k MRR) construit sur un outil que le fondateur utilise lui-même quotidiennement. La croissance organique prime sur le growth hacking.

### 1.1 Le problème

L'automatisation du coding par IA existe (Claude Code, Codex, Aider...) mais **l'orchestration autonome reste artisanale**. Chaque développeur qui veut déléguer des tâches de code à un agent IA doit réinventer la roue : scripts bash, cron jobs, gestion d'erreurs, notifications manuelles. La plupart abandonnent avant d'y arriver.

Les freelances et développeurs indépendants ont une ressource rare : leur temps. Chaque heure passée à coder des tâches répétitives ou à implémenter des stories bien définies est une heure non facturée ailleurs (prospection, architecture, spécification, repos).

### 1.2 La solution

**Codyft est un skill OpenClaw qui orchestre du codage autonome** — tu définis les tâches, l'agent code/review/déploie en arrière-plan, et tu reçois un rapport actionnable sur WhatsApp/Telegram quand c'est terminé.

### 1.3 Le pitch

> Codyft transforme ton temps mort en sprint de développement. Définis tes tâches, l'agent code pendant que tu dors, voyages ou travailles sur autre chose. Au réveil, un rapport actionnable t'attend sur ton canal de messagerie préféré.

### 1.4 Personas cibles

| Persona | Description | Pain point principal |
|---|---|---|
| **Freelance solo** | 1 dev, plusieurs projets, veut multiplier sa capacité | Temps limité, trop de projets en parallèle |
| **Petite équipe (2-5 devs)** | Un lead qui veut déléguer les tâches répétitives à l'IA | Pas de DevOps dédié, backlog qui s'accumule |
| **Dev indie / side-project** | Job principal + projets perso le soir | Pas assez d'heures dans la journée |

### 1.5 Tâches autonomes supportées

- **Review-Only (code review nocturne)** — 🆕 use case d'onboarding : l'agent relit les PRs ouvertes et produit un résumé critique au matin, sans modifier le code. Idéal pour les sceptiques et la découverte du produit
- **Implémentation de stories/features** — use case principal
- **Code review et refactoring automatisé** — l'agent relit et améliore le code existant
- **CI/CD : builds, déploiement, monitoring** — orchestration de la chaîne de livraison

### 1.6 Différenciation

| | Script bash artisanal | Claude Code / Cursor | Copilot Agent / Codex / Devin | **Codyft** |
|---|---|---|---|---|
| Async autonome | ❌ fragile | ❌ terminal ouvert | ✅ cloud | ✅ VPS perso |
| Auto-hébergé | ✅ | ✅ | ❌ cloud only | ✅ |
| Agent-agnostique | ⚠️ un seul | ❌ | ❌ vendor lock-in | ✅ |
| Multi-tâches orchestrées | ❌ | ❌ manuel | ⚠️ via issues | ✅ queue priorisée |
| Messaging natif (Telegram) | ❌ | ❌ | ⚠️ Slack/Teams | ✅ |
| Garde-fous configurables | ❌ | ⚠️ basiques | ⚠️ basiques | ✅ 3 niveaux |
| Rapport actionnable | ❌ logs git | ❌ rien | ⚠️ PR notif | ✅ Morning Report |
| Open-source / gratuit | ✅ | ❌ | ❌ $19-500/mois | ✅ |
| Setup | 🔧 des heures | 🔧 manuel | ✅ rapide | ✅ `openclaw skill install codyft` |

### 1.7 Les 3 piliers du produit

1. **Sleep Queue** — Le système de tâches : empile des jobs en langage naturel ou structuré, Codyft les priorise et les exécute séquentiellement avec des garde-fous
2. **Night Engine** — L'orchestrateur : gestion des branches git, exécution de l'agent de coding, self-review, tests automatiques, gestion d'erreurs gracieuse
3. **Morning Report** — Le feedback loop : rapport synthétique au réveil via messagerie, avec des actions en un tap (merge, diff, rollback, relance)

---

## 2. Architecture Technique

### 2.1 Vue d'ensemble

```
┌─────────────────────────────────────────────────────┐
│                    OPENCLAW GATEWAY                   │
│            (VPS utilisateur ou machine locale)        │
├─────────────┬───────────────────────┬───────────────┤
│  Channels   │     Codyft Skill      │   Autres      │
│ ┌─────────┐ │  ┌─────────────────┐  │   Skills      │
│ │Telegram │◄┼──┤ Morning Report  │  │               │
│ │WhatsApp │◄┼──┤ Alert Engine    │  │               │
│ └─────────┘ │  └────────┬────────┘  │               │
│             │  ┌────────┴────────┐  │               │
│             │  │   Sleep Queue    │  │               │
│             │  │  (task parser +  │  │               │
│             │  │   scheduler)     │  │               │
│             │  └────────┬────────┘  │               │
│             │  ┌────────┴────────┐  │               │
│             │  │  Night Engine    │  │               │
│             │  │  ┌────────────┐ │  │               │
│             │  │  │ Git Manager│ │  │               │
│             │  │  │ CC Runner  │ │  │               │
│             │  │  │ Check Gate │ │  │               │
│             │  │  │ Reporter   │ │  │               │
│             │  │  └────────────┘ │  │               │
│             │  └─────────────────┘  │               │
├─────────────┴───────────────────────┴───────────────┤
│                 Filesystem / Config                   │
│            codyft.config.yml + logs + state           │
└─────────────────────────────────────────────────────┘
                          │
                          ▼
              ┌───────────────────────┐
              │    Claude Code CLI    │
              │   (subprocess par     │
              │    tâche, sandboxé)   │
              └───────────────────────┘
```

**Hébergement** : au choix de l'utilisateur — VPS (type Debian) ou machine locale.

**Agent de coding MVP** : Claude Code uniquement. Architecture prévue pour être agent-agnostic en V2+.

### 2.2 Module 1 — Sleep Queue

Le module qui reçoit les instructions et les transforme en tâches exécutables.

```typescript
interface SleepTask {
  id: string;                    // codyft-2026-02-20-001
  source: 'natural_language' | 'yaml' | 'trello' | 'github_issue';
  raw_input: string;             // le message original

  // Parsé par l'IA
  type: 'implement' | 'review' | 'review-only' | 'refactor' | 'cicd';
  description: string;
  repo: string;
  branch_name: string;           // auto-généré ou spécifié

  // Config (merge de global + projet + overrides tâche)
  config: ResolvedTaskConfig;

  // Runtime
  status: 'queued' | 'running' | 'success' | 'partial' | 'failed' | 'skipped';
  priority: number;
  estimated_complexity: 'small' | 'medium' | 'large';

  // Résultats
  result?: TaskResult;
}
```

**Killer feature** : le parsing en langage naturel. L'utilisateur envoie un message comme *"Implémente DELG-042 sur Deleggo, puis review la PR #18 de Konformiq, mode strict pour les deux"* — Codyft parse ça en 2 `SleepTask` avec la bonne config.

### 2.3 Module 2 — Night Engine

L'orchestrateur d'exécution. Pour chaque tâche dans la queue :

#### Mode Review-Only (🆕 funnel de confiance)

Le mode `review-only` est un use case à part entière et le **chemin d'onboarding recommandé**. L'agent ne modifie aucun code — il analyse les PRs ouvertes et produit un résumé critique au matin.

```
├─ 1. PREPARE
│  ├─ git clone/pull le repo
│  ├─ Lister les PRs ouvertes (GitHub API)
│  └─ git checkout chaque branche de PR
│
├─ 2. ANALYSE (read-only)
│  ├─ Lancer Claude Code en mode review sur chaque PR
│  │   claude -p "Analyse cette PR. Identifie : bugs potentiels,
│  │            problèmes de design, suggestions d'amélioration,
│  │            conformité aux conventions du projet."
│  ├─ Pas de git add, pas de commit, pas de push
│  └─ Capture de l'analyse structurée
│
├─ 3. SYNTHÈSE
│  └─ Agréger les reviews en Morning Report formaté
```

**Pourquoi c'est stratégique** : ça crée un funnel de confiance naturel. L'utilisateur commence en review-only (risque zéro), voit que l'agent comprend son code, puis passe progressivement au mode `implement`. C'est aussi un use case autonome pour les leads d'équipe qui reçoivent des PRs de leurs collègues.

#### Mode standard (implement / refactor / cicd)

```
├─ 1. PREPARE
│  ├─ git clone/pull le repo
│  ├─ git checkout -b codyft/{task-id}
│  └─ charger le contexte projet (CLAUDE.md, conventions, etc.)
│
├─ 2. EXECUTE
│  ├─ Lancer Claude Code en subprocess
│  │   claude --dangerously-skip-permissions \
│  │     --model sonnet \
│  │     --max-turns 50 \
│  │     -p "Implémente la story DELG-042..."
│  ├─ Timeout configurable (par défaut 45min par tâche)
│  └─ Capture stdout/stderr + exit code
│
├─ 3. VALIDATE (Check Gate)
│  ├─ npm test / dotnet test (selon le projet)
│  ├─ npm run lint / eslint
│  ├─ npm run typecheck / tsc --noEmit
│  ├─ Self-review : relancer Claude Code en mode review
│  └─ Score de confiance : pass / pass-with-warnings / fail
│
├─ 4. COMMIT & PR
│  ├─ git add + commit (message structuré)
│  ├─ git push origin codyft/{task-id}
│  ├─ Créer PR draft via GitHub API (si configuré)
│  └─ Attacher le rapport de self-review en commentaire PR
│
├─ 5. DECIDE
│  ├─ Si success → tâche suivante
│  ├─ Si fail + on_failure=skip → log, tâche suivante
│  ├─ Si fail + on_failure=stop → arrêter la queue
│  └─ Si fail + on_failure=notify-wait → envoyer alerte, pause
│
└─ 6. LOG
   └─ Écrire dans le state local (durée, tokens, résultat)
```

**Sécurité** : chaque repo est cloné dans un dossier isolé (`/tmp/codyft/{task-id}/`). Les paths protégés sont vérifiés après exécution — si l'agent a touché un fichier interdit, rollback automatique.

### 2.4 Module 3 — Check Gate

```typescript
interface CheckGateConfig {
  required_checks: CheckType[];    // ['tests', 'lint', 'typecheck']
  self_review: boolean;            // relancer Claude en mode review
  protected_paths: string[];       // glob patterns → rollback si touchés
  max_files_changed: number;       // alerte si trop de fichiers modifiés
  custom_scripts: string[];        // scripts perso à lancer
}

interface CheckResult {
  tests: { passed: number; failed: number; skipped: number };
  lint: { errors: number; warnings: number };
  self_review: {
    issues: string[];
    confidence: 'high' | 'medium' | 'low';
  };
  protected_paths_violated: string[];  // → rollback auto
}
```

### 2.5 Module 4 — Morning Report

```typescript
interface MorningReport {
  timestamp: string;
  tasks: TaskSummary[];
  total_tokens: number;
  total_cost_usd: number;          // 🆕 coût réel en $ (calculé via pricing API)
  total_cost_display: string;      // 🆕 ex: "~$4.20 (~€3.90)"
  total_duration: string;
  actions: ReportAction[];         // merge, diff, rollback, relance
}
```

Exemple de rapport reçu le matin :

```
☀️ Rapport Codyft — 7h12

✅ DELG-042 — Implémentée, 4 fichiers modifiés, tests passent (12/12),
   PR prête → [lien]
⚠️ Refactoring PatientService — 80% fait, bloqué sur une dépendance
   circulaire avec PharmacyService. 2 options documentées → [lien]

📊 Tokens : ~45k | Coût : ~$2.80 (~€2.60) | Durée : 2h14

Répondre : "merge 1" · "montre le diff 2" · "abandonne 2"
```

Les actions sont interactives via OpenClaw — répondre "merge 1" déclenche le merge.

### 2.6 Système de configuration (3 niveaux)

#### Niveau 1 — Profil global

```yaml
# codyft.config.yml
defaults:
  autonomy: conservative       # conservative | balanced | yolo
  branch_strategy: feature-branch
  on_failure: skip-and-continue # skip-and-continue | stop-all | notify-and-wait
  merge: never-auto            # never-auto | auto-if-tests-pass | ask-morning
  notifications:
    on_task_complete: false
    on_blocker: true
    on_all_done: true
  limits:
    max_tokens_per_night: 500000
    max_duration_hours: 6
    stop_before: "06:00"
```

#### Niveau 2 — Par projet

```yaml
projects:
  deleggo:
    autonomy: conservative
    merge: never-auto
    required_checks: [tests, lint, type-check]
    protected_paths:
      - src/core/domain/**
      - docker-compose.prod.yml
      - .env*

  mon-side-project:
    autonomy: yolo
    merge: auto-if-tests-pass
    required_checks: [tests]
```

#### Niveau 3 — Par tâche (langage naturel)

L'utilisateur peut override la config au moment de l'envoi :

> *"Cette nuit, implémente DELG-042 mais en mode strict : ne touche pas au module Pharmacy, fais une PR draft, et réveille-moi si tu dépasses 30min dessus"*

#### Presets intégrés

| Preset | Description | Usage |
|---|---|---|
| 🔒 `conservative` | Branches isolées, jamais de merge auto, review humaine obligatoire, paths protégés | Projets clients / production |
| ⚖️ `balanced` | Branches isolées, merge auto si tous les checks passent, notification au matin | Projets perso sérieux |
| 🚀 `yolo` | Merge auto, checks basiques, max de throughput | Prototypes et expérimentations |

L'utilisateur peut créer ses propres presets.

#### Paramètres configurables clés

| Paramètre | Options | Impact |
|---|---|---|
| Stratégie de branches | feature-branch / fork / direct | Workflow git |
| Comportement on failure | stop / skip / notify-wait | Résilience |
| Merge policy | never / auto-if-green / ask | Curseur confiance |
| Paths protégés | glob patterns | Sécurité du domaine critique |
| Budget tokens/nuit | nombre max | Contrôle des coûts API |
| Fenêtre horaire | start/stop | Planification |
| Checks requis | tests, lint, typecheck, custom | Qualité gate |
| Notifications | granularité par événement | Signal vs. bruit |
| Self-review depth | none / basic / thorough | Qualité du code |

### 2.7 Structure du skill OpenClaw

```
codyft/
├── SKILL.md                    # Description pour OpenClaw
├── package.json
├── src/
│   ├── index.ts                # Point d'entrée du skill
│   ├── sleep-queue/
│   │   ├── parser.ts           # NL → SleepTask
│   │   └── scheduler.ts        # Priorisation + cron
│   ├── night-engine/
│   │   ├── orchestrator.ts     # Boucle principale
│   │   ├── git-manager.ts      # Clone, branch, push, PR
│   │   ├── cc-runner.ts        # Wrapper Claude Code CLI
│   │   └── check-gate.ts       # Tests, lint, self-review
│   ├── reporting/
│   │   ├── morning-report.ts   # Génération du rapport
│   │   └── alert-engine.ts     # Notifications temps réel
│   └── config/
│       ├── loader.ts           # Merge global + projet + task
│       └── presets.ts          # conservative, balanced, yolo
├── templates/
│   └── morning-report.md       # Template du rapport
└── codyft.config.yml           # Config par défaut
```

**Stack** : TypeScript — cohérent avec l'écosystème OpenClaw (Node.js).

### 2.8 Sécurité et gestion des secrets (🆕)

Codyft tourne sur l'infrastructure de l'utilisateur (VPS ou local). La gestion des secrets est critique.

**Secrets requis** :
- Clé API Anthropic (pour Claude Code)
- Token GitHub/GitLab (pour clone, push, PRs)
- Credentials OpenClaw (pour les channels de messagerie)

**Approche** : Codyft s'appuie sur le **système de secrets natif d'OpenClaw Gateway** (variables d'environnement chiffrées). Aucun secret n'est stocké dans les fichiers de config Codyft.

**Bonnes pratiques documentées pour l'utilisateur** :
- Utiliser des tokens GitHub à scope minimal (`repo` uniquement, pas `admin`)
- Créer un token Anthropic dédié à Codyft (pour isoler les coûts et pouvoir révoquer)
- Ne jamais exposer le port du Gateway sans reverse proxy + HTTPS
- Rotation régulière des tokens

**Protection intégrée** :
- Les logs de Codyft masquent automatiquement les tokens/secrets (`***`)
- Les Morning Reports ne contiennent jamais de secrets
- Le cc-runner ne transmet pas de variables d'environnement non-whitelistées à Claude Code

### 2.9 Robustesse du cc-runner (🆕)

Le wrapper Claude Code CLI est le composant technique le plus critique. Points de vigilance identifiés :

| Risque | Mitigation |
|---|---|
| Couleurs ANSI dans stdout | Strip ANSI codes avant parsing (`strip-ansi`) |
| Prompts interactifs cachés | Flag `--dangerously-skip-permissions` + `--no-interactive` |
| Encoding (caractères FR/spéciaux) | Forcer UTF-8 sur le subprocess (`LANG=en_US.UTF-8`) |
| Timeouts silencieux | Timeout configurable avec kill signal + cleanup |
| Crash du subprocess | Try/catch + retry (1 fois) + log détaillé |
| Output trop volumineux | Buffer limité + troncature avec conservation début/fin |
| Claude Code mis à jour (breaking changes) | Versionner la CLI attendue, détecter les changements de format |

**Leçons de bmad-runner** : le fondateur a déjà rencontré et résolu la plupart de ces problèmes sur un projet similaire (automation de Claude Code sur VPS Debian). Ce savoir-faire est directement transférable au cc-runner.

### 2.10 Mode Pair — reprise de main (🆕 V2)

Concept : une commande pour dire à Codyft *"arrête l'autonomie, je reprends la main sur cette branche"*.

```
Utilisateur → "pair 2" (tâche #2)
Codyft → Stoppe l'exécution sur la tâche #2
       → Commit le travail en l'état (WIP commit)
       → Envoie le résumé du contexte + ce qui reste à faire
       → L'utilisateur continue dans son IDE
```

**Scope** : V2+ (pas MVP). Pour le MVP, un simple `stop` ou `abandonne` suffit — la branche reste disponible pour que l'utilisateur reprenne manuellement.

**Complexité technique** : la bascule de contexte (transférer l'état de la session Claude Code vers l'IDE de l'utilisateur) nécessite un format de handoff standardisé. À designer en V2.

### 2.11 Flux de données complet

```
[Utilisateur le soir]
    │ "implémente DELG-042 et review PR #18"
    ▼
[Telegram/WhatsApp]
    │
    ▼
[OpenClaw Gateway] → route vers Codyft skill
    │
    ▼
[Sleep Queue] → parse NL → 2 SleepTasks → schedule
    │
    ▼ (cron trigger)
[Night Engine]
    ├─► Tâche 1: git clone → Claude Code → tests ✅ → push + PR
    └─► Tâche 2: git clone → Claude Code review → ⚠️ → push comments
    │
    ▼
[Morning Report] → message formaté → OpenClaw → Telegram
    │
    ▼
[Utilisateur le matin] → "merge 1" → [OpenClaw] → [Codyft] → merge
```

---

## 3. Business Model

### 3.1 Modèle retenu : 3 piliers de revenus (🔄 v1.4)

```
┌──────────────────────────────────────────────────────────────────┐
│                    CODYFT — 3 PILIERS DE REVENUS                 │
├──────────────────┬──────────────────┬────────────────────────────┤
│   PILIER 1       │   PILIER 2       │   PILIER 3                │
│   Skill OSS      │   Dashboard SaaS │   Services                │
│   Gratuit        │   €14/mois       │   €149 → €79/mois         │
│                  │                  │                            │
│   Distribution   │   Rétention      │   Revenus premium         │
│   + adoption     │   + analytics    │   + marge élevée          │
├──────────────────┴──────────────────┴────────────────────────────┤
│   Funnel : OSS gratuit → Dashboard → Setup Express → Managed    │
└──────────────────────────────────────────────────────────────────┘
```

- **Pilier 1 — Le skill Codyft** est gratuit et open-source sur ClawHub → distribution et adoption
- **Pilier 2 — Le dashboard Codyft Cloud** est un SaaS payant à **€14/mois** → rétention et analytics
- **Pilier 3 — Services d'accompagnement** (🆕 v1.4) → installation automatisée, setup express, managed hosting

### 3.2 Ce qui est gratuit vs payant

| Fonctionnalité | Skill gratuit | Dashboard Pro (€14/mois) |
|---|---|---|
| Exécution de tâches autonomes | ✅ | ✅ |
| Morning Report texte (Telegram) | ✅ basique | ✅ détaillé |
| Config YAML | ✅ | ✅ |
| **Dashboard web** | ❌ | ✅ historique, trends, analytics |
| **Actions en un clic** (merge/rollback) | ❌ via texte | ✅ interface web |
| **Sync config** entre machines | ❌ | ✅ |
| **Suivi des coûts** tokens/$ | ❌ | ✅ graphs cumulés |
| **Marketplace de presets** | ❌ | ✅ |
| Support | Community | Email |

### 3.3 Services d'accompagnement (🆕 v1.4)

La friction principale de Codyft n'est pas le skill lui-même — c'est l'installation d'OpenClaw sur un VPS. Pour les devs ou entreprises qui ne veulent pas gérer ça, trois niveaux de service :

#### Tier 1 — Self-Install (gratuit)

Un script Docker automatisé qui installe OpenClaw + Codyft + la config de base en une commande.

```bash
curl -fsSL https://codyft.dev/install.sh | bash
# ou
docker compose up -d  # depuis le repo codyft-stack
```

**Ce que ça fait** :
- Installe OpenClaw Gateway + Codyft skill
- Configure Telegram bot (guide interactif)
- Crée la structure de config YAML par défaut
- Vérifie les prérequis (Node.js, git, clé API Anthropic)
- Lance un healthcheck + première tâche test

**Ce que ça ne fait pas** : provisionner un VPS, configurer un nom de domaine, gérer SSL.

**Stack technique** :
- Script bash + Docker Compose (OpenClaw + Codyft + Redis/state)
- Image Docker multi-arch (amd64 + arm64)
- Testable localement avant déploiement VPS

#### Tier 2 — Setup Express (€149-299 one-shot)

Le fondateur installe et configure tout sur le VPS du client en ~1h.

**Ce qui est inclus** :
- Installation complète OpenClaw + Codyft sur le VPS du client
- Configuration des channels (Telegram et/ou WhatsApp)
- Configuration des repos GitHub/GitLab du client
- Création du fichier `codyft.config.yml` adapté aux projets du client
- 1 exécution test de bout en bout (une vraie tâche sur un vrai repo)
- 30 min de support post-installation (appel ou messagerie)
- Documentation personnalisée du setup

**Pricing** :
- €149 : 1-2 repos, config basique, preset conservative
- €299 : multi-repos, config avancée, presets custom, intégration CI

**Process** :
1. Appel de qualification 15min (gratuit) — identifier les besoins, les repos, le VPS
2. Accès SSH temporaire au VPS du client (ou screen share)
3. Installation + config + test (~1h)
4. Handoff documenté + 30min de support

#### Tier 3 — Managed Codyft (€49-79/mois)

Codyft tourne sur une infra gérée par le fondateur. Le client n'a rien à installer ni à maintenir.

**Ce qui est inclus** :
- VPS dédié provisionné et maintenu (1 VPS par client = isolation totale)
- OpenClaw + Codyft installé, configuré, et mis à jour automatiquement
- Monitoring et alertes (si le service tombe, le fondateur est notifié)
- Mises à jour Codyft appliquées sans interruption
- Support prioritaire (réponse < 24h)
- Backup hebdomadaire de la config

**Ce qui n'est PAS inclus** : les coûts API Anthropic (payés directement par le client avec sa propre clé).

**Pricing** :
- €49/mois : 1-3 repos, usage standard
- €79/mois : repos illimités, presets custom, support prioritaire

**Économie** :
- Coût VPS par client : €5-10/mois (Hetzner CX22 ou équivalent)
- Marge brute : 80-85%
- 10 clients managed = €490-790/mois de MRR avec €50-100 de coûts
- Scalabilité : automatisable via API Hetzner/DigitalOcean pour le provisioning

**Architecture infra managed** :

```
┌─────────────────────────────────────────────┐
│         Infra gérée par le fondateur         │
│                                             │
│  Client A          Client B         Client C│
│  ┌─────────┐      ┌─────────┐     ┌───────┐│
│  │ VPS A   │      │ VPS B   │     │ VPS C ││
│  │ OpenClaw│      │ OpenClaw│     │OpenClaw││
│  │ Codyft  │      │ Codyft  │     │Codyft ││
│  │ isolé   │      │ isolé   │     │isolé  ││
│  └─────────┘      └─────────┘     └───────┘│
│                                             │
│  Monitoring centralisé (UptimeKuma/Grafana) │
│  Scripts de provisioning automatisés        │
│  Backups centralisés                        │
└─────────────────────────────────────────────┘
```

**Pourquoi 1 VPS par client (pas de multi-tenant)** :
- Isolation totale des secrets (clés API Anthropic, tokens GitHub)
- Un client qui casse sa config ne peut pas affecter les autres
- Plus simple à débugger et à maintenir
- Correspond aux attentes de sécurité des devs/entreprises
- Coût marginal faible (€5-10/VPS) vs complexité d'un système multi-tenant

**Phase d'automatisation** (quand >10 clients managed) :
- Script de provisioning via API Hetzner : `codyft-ops provision --client "acme-corp"`
- Ansible/Terraform pour la config standard
- Dashboard d'admin interne pour monitorer tous les clients
- Alertes Telegram automatiques si un VPS client est down

#### Résumé de l'offre services

| Tier | Prix | Effort fondateur | Cible |
|---|---|---|---|
| **Self-Install** (Docker) | Gratuit | ~0 (script automatisé) | Devs techniques qui ont déjà un VPS |
| **Setup Express** | €149-299 one-shot | ~1-2h par client | Devs qui veulent gagner du temps |
| **Managed Codyft** | €49-79/mois | ~15min/mois par client (monitoring) | Devs/entreprises qui ne veulent pas gérer l'infra |

### 3.4 Stack SaaS Dashboard

| Composant | Techno | Justification |
|---|---|---|
| Backend API | NestJS (hexagonal) | Expertise du fondateur |
| Base de données | PostgreSQL | Solide, simple |
| Auth | Clerk ou Auth.js | Rapide à intégrer |
| Paiement | Stripe | Standard, support €, factures auto |
| Frontend | Next.js ou React SPA | Écosystème large |
| Hosting | Railway ou Fly.io | Simple, économique |
| Sync skill → SaaS | Webhook POST | Le skill envoie les résultats au dashboard |

### 3.5 Aperçu du dashboard

```
┌─────────────────────────────────────────────┐
│  Codyft Dashboard                      [Pro] │
├─────────────────────────────────────────────┤
│                                             │
│  📊 Cette semaine                           │
│  ├─ 12 tâches exécutées                    │
│  ├─ 9 ✅ · 2 ⚠️ · 1 ❌                     │
│  ├─ ~340k tokens (~$4.20)                  │
│  └─ 14h de dev "gagnées"                   │
│                                             │
│  🌙 Dernière session                        │
│  ┌──────────────────────────────────────┐  │
│  │ ✅ DELG-042 prescription module      │  │
│  │   4 files · 12/12 tests · PR #34     │  │
│  │   [Voir diff] [Merge] [Rollback]     │  │
│  ├──────────────────────────────────────┤  │
│  │ ⚠️ Refactor PatientService           │  │
│  │   Bloqué: dépendance circulaire      │  │
│  │   [Voir détails] [Relancer]          │  │
│  └──────────────────────────────────────┘  │
│                                             │
│  📈 Trends (30 jours)                       │
│  [graph: taux de succès]                   │
│  [graph: tokens consommés]                 │
│                                             │
└─────────────────────────────────────────────┘
```

### 3.6 Marché cible

- **TAM** : développeurs utilisant des agents de coding IA (millions)
- **SAM** : devs autonomes (freelances, indie, petites équipes) — ~25-30M
- **SOM réaliste Y1** : 500-2000 utilisateurs payants parmi les early adopters OpenClaw + Claude Code

### 3.7 Projection financière Y1 (🔄 v1.4)

| | M1-2 | M3-4 | M5-6 | M7-12 |
|---|---|---|---|---|
| Phase | MVP + dogfooding | Launch + services | Expansion | Scale |
| **Pilier 1 — Skill gratuit** | | | | |
| Users gratuits | 50 | 400 | 1 500 | 4 000+ |
| **Pilier 2 — Dashboard SaaS** | | | | |
| Users dashboard (€14/mois) | 5 | 40 | 120 | 350+ |
| MRR dashboard | €70 | €560 | €1 680 | €4 900+ |
| **Pilier 3 — Services** | | | | |
| Setup Express (one-shot) | 2 × €199 | 4 × €199 | 6 × €249 | 8 × €249 /mois |
| Clients managed (€49-79/mois) | 0 | 3 | 8 | 15+ |
| MRR services | €0 | €150 | €500 | €950+ |
| | | | | |
| **MRR total** | **~€70** | **~€710** | **~€2 180** | **~€5 850+** |
| **Revenus one-shot cumulés** | €398 | €1 194 | €2 688 | €6 672+ |
| Coûts infra | ~€20 | ~€50 | ~€100 | ~€200 |

**Revenus estimés Y1** : ~€5-8k MRR au mois 12 + ~€6-7k de one-shots cumulés.

**Observation clé** : le Pilier 3 (services) génère des revenus dès M3 avec très peu de clients. 15 clients managed à €65/mois moyen = ~€975/mois de MRR récurrent à marge 80%+. C'est le pilier le plus rentable par client.

Break-even infra dès le premier mois. Les services financent l'infra du dashboard.

---

## 4. Positionnement Stratégique & Concurrence (🆕 v1.2, enrichi v1.3)

### 4.1 "Feature or Company?" — La réponse

La question inévitable : pourquoi GitHub Copilot, Cursor, Codex ou Claude Code eux-mêmes ne feront pas exactement ce que fait Codyft ?

**La réalité** : ils le font déjà, en partie. GitHub Copilot Coding Agent est GA depuis début 2026 et propose un workflow async similaire. OpenAI Codex planifie des "Codex Jobs" cloud-based déclenchables par événements git. Cursor a ses Background Agents. AWS a lancé Kiro avec des agents autonomes multi-repos. Devin fait du développement autonome complet depuis 2024.

**Pourquoi Codyft existe quand même** : aucun de ces outils ne coche toutes les cases simultanément. Ils sont tous cloud-only, mono-agent, propriétaires, et ciblés enterprise. Codyft est **self-hosted, agent-agnostique, open-source, et messaging-native** — un positionnement délibérément différent (voir 4.4 pour l'analyse détaillée).

**Réponse courte** : Codyft n'est pas un agent de coding. C'est la couche d'orchestration entre les agents et les workflows du développeur, auto-hébergée et programmable.

**Analogie** : Claude Code est Docker (le runtime). Codyft est Kubernetes (l'orchestrateur). Ils ne sont pas en concurrence — l'un a besoin de l'autre. Plus les agents de coding deviennent puissants, plus Codyft devient utile, parce que l'orchestration d'agents puissants est plus complexe que celle d'agents limités.

**Les agents se battent sur** : la qualité du code généré, la compréhension du contexte, le prix par token.

**Codyft se bat sur** : l'orchestration multi-tâches, les garde-fous configurables, le feedback loop via messagerie, l'intégration dans la vraie vie du développeur (git, PRs, tests, notifications).

**Pourquoi les agents ne remplaceront pas un orchestrateur indépendant** :
- Chaque agent ne supporte que son propre moteur (Copilot = GPT, Codex = GPT, Devin = proprio) — Codyft est agnostique
- L'orchestration est un problème d'intégration (git, CI, messaging, config) — pas un problème d'IA
- Les agents évoluent vite — l'orchestrateur absorbe ces évolutions sans repartir de zéro
- Les solutions cloud ne conviennent pas aux devs qui veulent garder le contrôle de leur infra et de leurs secrets

### 4.2 Moat et défendabilité

Codyft n'a pas de moat technique (le code est open-source). Le moat est ailleurs :

| Type de moat | Description |
|---|---|
| **Écosystème OpenClaw** | Premier skill de coding autonome sur ClawHub. Effet de réseau : presets communautaires, templates, intégrations |
| **Effets d'apprentissage** | Chaque nuit d'utilisation affine les presets, la config, les garde-fous. Le setup de chaque utilisateur devient irremplaçable |
| **Distribution intégrée** | Le Morning Report est un véhicule de growth organique — chaque dev qui partage son rapport fait du marketing gratuit |
| **Communauté de presets** | La marketplace de presets crée un écosystème qui se renforce (comme les plugins VSCode) |

### 4.3 Ce que Codyft n'essaie pas d'être

- **Pas un concurrent de Claude Code / Codex / Cursor** — Codyft les utilise, il ne les remplace pas
- **Pas une plateforme d'IA** — pas de modèle propre, pas de fine-tuning, pas de training
- **Pas une startup VC** — pas d'ambition de levée, pas de course au "winner takes all"
- **Un outil de productivité pour développeurs autonomes** — construit par un dev pour des devs

### 4.4 Paysage concurrentiel (🆕 v1.3)

*État des lieux en février 2026. Ce marché évolue très vite — à mettre à jour régulièrement.*

#### Les géants (cloud, propriétaires, enterprise-first)

| Concurrent | Qui | Ce qu'il fait | Prix | Limites vs Codyft |
|---|---|---|---|---|
| **GitHub Copilot Coding Agent** | Microsoft/GitHub | Assigner des issues à Copilot → PR async en arrière-plan via GitHub Actions | $19-39/mois | Cloud GitHub only, GPT only, Slack/Teams (pas Telegram), pas de config YAML ni presets |
| **OpenAI Codex** | OpenAI | Tâches async depuis mobile/web, intégration Slack, "Codex Jobs" cloud planifiés | $20+/mois | Cloud OpenAI only, GPT only, pas auto-hébergeable, pas open-source |
| **Cursor Background Agents** | Cursor/Anysphere | Agents en arrière-plan dans l'IDE pour tâches longues | $20-60/mois | Lié à l'IDE Cursor, pas de workflow messaging, pas auto-hébergeable |
| **Kiro Autonomous Agent** | AWS | Agent autonome multi-repos, contexte persistant, apprend des code reviews | Kiro Pro+ | Cloud AWS, fermé, pas de messaging natif, enterprise-oriented |
| **Devin** | Cognition Labs | Dev IA autonome complet : code, debug, test, deploy dans une VM dédiée | ~$500/mois | Très cher, cloud only, VM propriétaire, ciblé enterprise |

#### Les outils open-source / communautaires

| Concurrent | Ce qu'il fait | Limites vs Codyft |
|---|---|---|
| **Claude-Flow (Ruflo)** | Framework d'orchestration multi-agents pour Claude, 60+ agents spécialisés | Framework/infra, pas un produit utilisateur. Pas de messaging, pas de presets, complexe |
| **opencode-agents** | Système multi-agents (orchestrator, code implementer, test writer) pour OpenCode | Early stage, pas de workflow nocturne, pas de messaging, pas de Morning Report |
| **SWE-Agent** | Agent open-source qui résout des issues GitHub automatiquement | Orienté benchmark (SWE-bench), pas d'orchestration de workflow, pas de messaging |
| **Scripts bash/bmad-runner artisanaux** | Chaque dev bricole sa propre automatisation Claude Code | C'est exactement le problème que Codyft résout — fragile, non réutilisable, pas de garde-fous |

#### Matrice de différenciation

| Critère | Copilot Agent | Codex | Devin | Cursor BG | Kiro | **Codyft** |
|---|---|---|---|---|---|---|
| Auto-hébergé (ton VPS) | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Agent-agnostique | ❌ GPT | ❌ GPT | ❌ proprio | ⚠️ multi-modèle | ❌ AWS | ✅ |
| Open-source | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Messaging natif (Telegram/WhatsApp) | ⚠️ Slack/Teams | ⚠️ ChatGPT | ⚠️ Slack | ❌ | ❌ | ✅ |
| Config programmable (YAML/presets) | ❌ | ❌ | ❌ | ❌ | ⚠️ | ✅ |
| Gratuit (hors coûts API) | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Morning Report structuré | ⚠️ PR notif | ⚠️ notif | ⚠️ Slack | ❌ | ⚠️ | ✅ |
| Garde-fous configurables | ⚠️ basiques | ⚠️ basiques | ⚠️ | ❌ | ⚠️ | ✅ 3 niveaux |
| Écosystème communautaire (presets) | ❌ | ❌ | ❌ | ❌ | ⚠️ Kiro Powers | ✅ ClawHub |

#### La vraie question : pourquoi quelqu'un choisirait Codyft ?

**Pas pour la puissance de l'agent** — Copilot/Codex/Devin ont de meilleurs agents. Codyft ne se bat pas là-dessus.

**Pour le contrôle** : auto-hébergé, open-source, données qui ne quittent pas ton infra, config fine-grained.

**Pour le coût** : gratuit (tu paies uniquement l'API Anthropic que tu utilises déjà). Vs $19-500/mois pour les alternatives.

**Pour l'écosystème** : si tu es déjà dans OpenClaw (messagerie, VPS, skills), Codyft s'intègre naturellement.

**Pour l'indépendance** : pas de lock-in sur un agent. Claude Code aujourd'hui, Codex demain, un modèle local après-demain.

**Analogie** : Codyft est à Copilot Agent ce que **n8n est à Zapier**, ce que **Plausible est à Google Analytics**, ce que **Gitea est à GitHub**. L'alternative self-hosted, open-source, pour ceux qui veulent garder le contrôle.

### 4.5 Risques concurrentiels identifiés

| Risque | Probabilité | Impact | Mitigation |
|---|---|---|---|
| Copilot/Codex ajoutent config YAML + presets | Élevée | Moyen | Rester agnostique + communauté de presets |
| Un géant lance un mode "self-hosted" | Faible | Élevé | Avance sur l'écosystème OpenClaw + presets marketplace |
| Copilot/Codex ajoutent Telegram/WhatsApp | Faible | Moyen | L'intégration messaging vient d'OpenClaw, pas de Codyft — le moat est l'écosystème |
| Un concurrent open-source émerge sur ClawHub | Moyen | Élevé | Être le premier, dogfooding visible, communauté active |
| Les agents deviennent si bons que l'orchestration devient triviale | Moyen long-terme | Existentiel | Pivoter vers la valeur "review + garde-fous + reporting" plutôt que l'orchestration pure |

---

## 5. Plan d'Exécution

### 5.1 Phase 0 — Prototype & Dogfooding (2-3 semaines) (🔄 v1.2)

**Objectif** : un prototype moche mais fonctionnel qui tourne sur le VPS du fondateur chaque nuit.

**Principe directeur** : *stop designing, start shipping.* La validation ne vient pas d'une waitlist mais de résultats concrets sur Deleggo.

**Semaine 1-2 : Prototype minimal**
- Script TypeScript basique : 1 tâche YAML → git clone → Claude Code → tests → commit → push → notification Telegram
- Pas de UI, pas de dashboard, pas de multi-tâches, pas d'erreurs gracieuses
- Ça peut être moche et fragile — l'important c'est que ça tourne
- **Cible : une story Deleggo implémentée automatiquement la première nuit**

**Semaine 3 : Dogfooding intensif**
- Utiliser le prototype chaque nuit pendant 5-7 jours sur Deleggo
- Noter chaque friction, chaque crash, chaque surprise
- Itérer sur les problèmes bloquants uniquement
- **Kill criterion** : si après 7 nuits le fondateur n'utilise plus l'outil → repenser l'approche

**Ce qui vient APRÈS (et seulement si le dogfooding est concluant) :**
- Landing page `codyft.dev` avec screenshots de vrais Morning Reports
- Partage des résultats réels sur Discord OpenClaw / Reddit
- Les Morning Reports authentiques deviennent le meilleur marketing

### 5.2 Phase 1 — MVP Skill propre (4-6 semaines)

**Scope MVP strict :**

| ✅ In (MVP) | ❌ Out (V2+) |
|---|---|
| 1 tâche par nuit (implement **ou review-only** 🆕) | Multi-tâches, queue |
| Config YAML uniquement | Parsing langage naturel |
| Claude Code uniquement | Multi-agents |
| Preset `conservative` uniquement | Presets custom |
| Morning Report texte simple (avec coût en €/$ 🆕) | Actions interactives |
| Telegram uniquement | WhatsApp, Discord |
| Tests check seulement | Lint, typecheck, self-review |
| GitHub uniquement | GitLab, Bitbucket |
| Stop/abandonne basique | Mode Pair (reprise de main) 🆕 |

**Sprint breakdown :**

| Semaine | Focus |
|---|---|
| S1 | Scaffolding skill OpenClaw + git-manager (clone, branch, push) |
| S2 | cc-runner (wrapper Claude Code CLI + timeout + capture output) |
| S3 | check-gate basique (run tests + exit code) + commit logic + **mode review-only** 🆕 |
| S4 | morning-report (template Telegram, **inclut coût en €/$** 🆕) + cron scheduling |
| S5 | Config loader + preset conservative + intégration bout-en-bout |
| S6 | Tests, polish, README, démo vidéo, **script self-install Docker** 🆕, publication ClawHub |

**Milestone** : dogfooding stable sur Deleggo depuis 2+ semaines (Phase 0) → packager en skill propre + landing page + publication ClawHub.

### 5.3 Phase 2 — SaaS Dashboard + Services (4-6 semaines, en parallèle)

**Dashboard :**
- Backend NestJS + PostgreSQL
- Auth (Clerk) + Paiement (Stripe)
- Frontend dashboard avec historique, trends, actions
- Webhook de sync skill → dashboard
- Déploiement sur Railway/Fly.io

**Services (🆕 v1.4) :**
- Documenter le process Setup Express (checklist, scripts, FAQ)
- Créer la page pricing sur codyft.dev (3 tiers)
- Préparer les scripts de provisioning managed (Ansible ou bash + API Hetzner)
- Proposer les premiers Setup Express aux utilisateurs du skill gratuit qui galèrent à l'installation

### 5.4 Phase 3 — Growth + Features (mois 3-6)

| Mois | Milestone |
|---|---|
| M3 | Multi-tâches (Sleep Queue complète), parsing NL, presets custom |
| M4 | Self-review, lint/typecheck dans Check Gate, WhatsApp support |
| M5 | Actions interactives Telegram (merge/rollback en un tap), GitLab, **mode Pair** 🆕 |
| M6 | Marketplace de presets communautaires, tier Team, **automatisation provisioning managed** 🆕 |

### 5.5 Go-to-market

**Canal #0 — Dogfooding public (🆕 v1.2)**

Le go-to-market commence avant le lancement. Dès que le prototype tourne sur Deleggo, le fondateur partage ses vrais Morning Reports (succès et échecs) sur les réseaux. C'est le meilleur contenu marketing possible : authentique, spécifique, et impossible à simuler.

**Canal principal : communauté OpenClaw**
- ClawHub listing avec README soigné + démo GIF
- Post sur Discord OpenClaw (15k+ membres)
- Thread X/Twitter avec démo vidéo

**Canaux secondaires :**
- Reddit : r/ClaudeAI, r/OpenClaw, r/SideProject, r/DevTools
- Dev.to / Hashnode : article "How I 2x'd my output as a freelance dev"
- YouTube : tutoriel setup 10 min
- Hacker News : Show HN quand stable

**Avantage unique** : dogfooding quotidien sur Deleggo = contenu authentique et viral. Chaque matin, un Morning Report réel à partager.

**Stratégie d'onboarding (🆕 funnel de confiance)** :
1. L'utilisateur commence en **Review-Only** (risque zéro, valeur immédiate)
2. Il constate que l'agent comprend son code et ses conventions
3. Il passe en mode **implement** sur un side-project (preset `yolo`)
4. Il gagne confiance → mode `balanced` puis `conservative` sur ses projets clients

### 5.6 Timeline résumé

```
Fév-Mars 2026       Mars-Avril          Mai-Juin            Juillet→
     │                  │                   │                  │
     ▼                  ▼                   ▼                  ▼
 [Phase 0]          [Phase 1]          [Phase 2]          [Phase 3]
 Prototype          MVP Skill          Dashboard           Growth
 Dogfooding         Open-source         SaaS Pro           Features
 Deleggo/nuit       ClawHub publish    Stripe live         Scale
 Itération          Landing page       Go-to-market        Community
```

**Rythme** : en parallèle des projets existants (Deleggo, etc.), progression progressive.

**Principe** : chaque phase est débloquée par les résultats de la précédente. Pas de Phase 1 sans dogfooding concluant. Pas de Phase 2 sans utilisateurs du skill.

---

## 6. Naming & Branding

### 6.1 Le nom

| | |
|---|---|
| **Nom** | **Codyft** |
| **Prononciation** | "co-drift" |
| **Étymologie** | Code + Drift (le code qui avance tout seul, comme un courant) |
| **Domaine cible** | `codyft.dev` |
| **Disponibilité** | ✅ Vérifié le 20/02/2026 — aucune marque, aucun repo, aucune app existante |

### 6.2 Pourquoi ce nom fonctionne

- **Court** : 6 lettres, punchy
- **Mémorable** : sonorité unique, facile à retenir
- **Concept riche** : "drift" évoque le mouvement fluide, sans effort, continu
- **Pas limité à la nuit** : fonctionne pour du codage autonome à tout moment
- **Universel** : compris en anglais, "drift" est utilisé en français (culture auto, gaming)
- **SEO propre** : aucune collision avec des produits existants

### 6.3 Taglines possibles

- **"Your code keeps drifting."** — tagline principal
- "Set it. Drift it. Ship it."
- "Code that flows while you don't."
- "Autonomous coding, delivered."

### 6.4 Direction branding

- **Logo** : lettre "C" stylisée avec un mouvement de flux/vague
- **Palette** : tons bleu nuit + accents lumineux (code qui brille dans l'obscurité)
- **Mascotte** : optionnel — pourrait s'ancrer dans l'écosystème OpenClaw (homard)
- **Ton** : professionnel mais accessible, orienté développeur

---

## Annexe A — Workflow utilisateur type (implement)

### Le soir (2 min)

L'utilisateur envoie un message à son OpenClaw :

> *"Cette nuit : implémente la story DELG-042 sur la branche feat/prescription-module, et fais un refactoring du service PatientService pour extraire la logique de validation"*

### Pendant l'exécution (autonome)

Codyft orchestre :
1. Parse les tâches et les priorise
2. Clone/pull le repo, crée les branches
3. Exécute chaque tâche via Claude Code
4. Après chaque tâche : tests, lint, self-review
5. Si bloquant → s'arrête, documente, passe à la suivante
6. Commit sur branches dédiées (jamais sur main)

Tout est configurable par niveau (global, projet, tâche) et par preset (conservative, balanced, yolo).

### Le matin (au réveil)

Rapport reçu sur Telegram/WhatsApp :

```
☀️ Rapport Codyft — 7h12

✅ DELG-042 — Implémentée, 4 fichiers modifiés,
   tests passent (12/12), PR prête → [lien]
⚠️ Refactoring PatientService — 80% fait,
   bloqué sur dépendance circulaire.
   2 options documentées → [lien]

📊 Tokens : ~45k | Coût : ~$2.80 (~€2.60) | Durée : 2h14

Répondre : "merge 1" · "diff 2" · "abandonne 2"
```

### Action (depuis le téléphone)

L'utilisateur répond "merge 1" → Codyft exécute le merge via OpenClaw.

---

*Document généré le 20 février 2026. Mis à jour en v1.4 avec offre de services. Ce document sert de référence fondatrice pour le projet Codyft et sera itéré au fur et à mesure de l'avancement.*

---

## Annexe B — Workflow Review-Only (🆕)

### Le soir (1 min)

L'utilisateur envoie :

> *"Cette nuit : review les PRs ouvertes sur Deleggo, concentre-toi sur la qualité du code et les edge cases"*

### Pendant l'exécution (autonome, read-only)

Codyft orchestre :
1. Liste les PRs ouvertes via GitHub API
2. Clone le repo, checkout chaque branche de PR
3. Lance Claude Code en mode analyse (aucune modification)
4. Produit une review structurée par PR

### Le matin (au réveil)

Rapport reçu sur Telegram :

```
☀️ Rapport Codyft (Review-Only) — 7h08

📝 3 PRs analysées sur Deleggo

PR #34 — feat/prescription-module (par @junior-dev)
   ⚠️ 2 bugs potentiels identifiés
   → Race condition dans PrescriptionService.create()
   → Validation manquante sur le champ dosage (accepte les négatifs)
   💡 3 suggestions d'amélioration
   Verdict : À retravailler avant merge

PR #35 — fix/patient-search (par @collègue)
   ✅ Propre, bien testé
   💡 1 suggestion mineure (nommage de variable)
   Verdict : Prêt à merger

PR #38 — refactor/pharmacy-module (par @junior-dev)
   ⚠️ 1 problème de design
   → Couplage fort avec OrderService, viole le SRP
   💡 Proposition d'architecture alternative documentée
   Verdict : Discussion nécessaire

📊 Tokens : ~18k | Coût : ~$1.10 (~€1.00) | Durée : 32min
```

### Action (depuis le téléphone)

L'utilisateur arrive en daily standup avec une review détaillée de toutes les PRs, sans avoir lu une ligne de code.
