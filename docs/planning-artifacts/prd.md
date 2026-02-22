---
workflowId: "create-prd"
stepsCompleted:
  - "step-01-init"
  - "step-02-discovery"
  - "step-02b-vision"
  - "step-02c-executive-summary"
  - "step-03-success"
  - "step-06-innovation"
  - "step-07-project-type"
  - "step-08-scoping"
  - "step-09-functional"
  - "step-10-nonfunctional"
  - "step-11-polish"
inputDocuments: []
documentCounts:
  briefCount: 0
  researchCount: 0
  brainstormingCount: 0
  projectDocsCount: 0
---

# Product Requirements Document

## 1. Executive Summary

Codyft est une couche d'orchestration auto-hébergée conçue pour les développeurs indépendants et les petites équipes. Il permet de déléguer des tâches de code à des agents IA agissant en autonomie (ex: Claude Code) pendant les "temps morts" (nuits, focus time).
**Differentiator:** Contrairement aux solutions cloud propriétaires (Copilot Agent, Devin), Codyft est auto-hébergé, agent-agnostique et utilise une interface de messagerie native (Telegram/WhatsApp). L'intégration "Review-Only" résout le problème de confiance en l'IA liée aux modifications arbitraires du code.

## 2. Success Criteria

**User Success:**

- Gain de temps direct via la délégation asynchrone (orchestration manuelle éliminée).
- Confiance établie via les garde-fous (rollback auto, review-only, isolation).
- L'utilisateur commence sa journée avec la simple validation de Pull Requests finalisées.

**Business Success:**

- **Mois 1-2 (MVP):** Break-even infrastructure, 200 utilisateurs gratuits, 20 payants.
- **Mois 12 (Scale):** MRR ≥ 7 000 €, >500 utilisateurs payants, >5 000 gratuits.
- **Acquisition:** Croissance organique via le partage de "Morning Reports" sur les réseaux.

**Technical Success:**

- Gestion gracieuse des erreurs de l'agent CLI (timeouts, output volumineux, boucles).
- Isolation totale des secrets via OpenClaw Gateway.
- Protection stricte de l'intégrité du code (Check Gate, rollback automatique).

**Measurable Outcomes:**

- Dogfooding: 1 story implémentée avec succès par nuit sur le projet "Deleggo" (Semaine 1-3).
- Palier financier: 2 800 € de MRR à 6 mois.

## 3. Product Scope & Phased Development

**MVP Strategy:** "Dogfooding-first" & Micro-SaaS. Validation par l'usage réel du fondateur (1 développeur full-stack).

**Phase 1 (MVP):**

- **Core:** Délégation nocturne de tâches complexes ; mode "Review-Only" pour l'onboarding.
- **Features:** Sleep Queue (NLP parsing), Night Engine (cc-runner, Git manager), Check Gate (Tests, Rollback), Morning Report (Telegram), SaaS Dashboard (ASP.NET Core 10).

**Phase 2 (Growth):**

- Offres "Setup Express" et "Managed Hosting" (Services).
- Actions interactives Telegram (Merge, Diff, Rollback en 1-clic).
- Check Gate avancée (Self-review IA, Linter, Typechecker).
- Script d'installation Docker automatisé.

**Phase 3 (Scale):**

- **Mode Pair:** Handoff transparent (IDE ↔ Agent).
- **Agnosticisme:** Intégration de modèles locaux et d'autres agents.
- **Marketplace:** Partage de "presets" et heuristiques via ClawHub.

## 4. User Journeys

**1. L'Indie Hacker (Parcours Principal):**
À 23h30, l'utilisateur crée l'issue "Implémenter Stripe" et envoie "Lance #42" sur Telegram. La _Sleep Queue_ prend le relais. La nuit, le _Night Engine_ exécute l'IA, passe les tests et pousse une PR. À 7h, un _Morning Report_ est reçu (Coût: 0,45$). L'utilisateur valide la PR.

**2. La Freelance (Garde-fous & Edge Case):**
L'agent IA casse le build et part en boucle infinie d'erreurs. Codyft détecte l'anomalie, stoppe l'agent, force un `git reset --hard` et notifie la Freelance du plafond de coût atteint (2,00$). Le code est sain et le budget préservé.

**3. L'Administrateur Ops (Dashboard SaaS):**
Suite à une forte consommation API inexpliquée en auto-hébergé, l'Ops utilise le dashboard web pour plafonner le "Projet B" à 1,50$/tâche, applique le preset `conservative` et exige une approbation humaine avant les `git push`.

**4. Intégration B2B (API/Webhook):**
Un outil de gestion de projet externe déclenche une requête API lorsqu'un ticket passe en "To Do - AI". Codyft parse le webhook, l'ajoute à la file d'attente et notifie l'utilisateur via Telegram de la nouvelle tâche automatisée.

## 5. Functional Requirements

**Task Orchestration & Scheduling:**

- **FR1:** Les utilisateurs peuvent créer une tâche de codage en langage naturel via la messagerie.
- **FR2:** Les utilisateurs peuvent spécifier le dépôt cible et la branche.
- **FR3:** Le système peut mettre en file d'attente de multiples tâches.
- **FR4:** Les utilisateurs peuvent différer l'exécution d'une tâche (ex: horaire de nuit).

**Agent Execution & Isolation:**

- **FR5:** Le système exécute un agent dans un processus isolé et autonome.
- **FR6:** Le système limite le temps d'exécution (timeout) selon la configuration.
- **FR7:** Le système plafonne le coût API par exécution (Cost-Cap).
- **FR8:** Le système exécute l'agent en mode "Review-Only".
- **FR9:** Le système exécute l'agent en mode "Implement".
- **FR10:** Le système détecte et interrompt les boucles infinies de l'agent.

**Quality & Safety Validation:**

- **FR11:** Le système exécute des tests automatisés sur le code modifié.
- **FR12:** Le système exécute des outils d'analyse statique (linters, typecheckers).
- **FR13:** Le système demande à l'agent de critiquer ses propres modifications.
- **FR14:** Le système annule (rollback automatique) les modifications si la validation échoue.
- **FR15:** Le système détecte les modifications sur des chemins protégés et force le rollback.
- **FR16:** Le système crée une Pull Request distante en cas de succès des étapes précédentes.

**User Interaction & Notification:**

- **FR17:** Les utilisateurs reçoivent un "Morning Report" résumant le statut, coûts, et résultats.
- **FR18:** Les utilisateurs peuvent déclencher la fusion d'une PR depuis la messagerie.
- **FR19:** Les utilisateurs peuvent annuler une PR via la messagerie.
- **FR20:** Les utilisateurs peuvent demander le diff textuel d'une tâche via la messagerie.
- **FR21:** Les utilisateurs peuvent forcer l'arrêt manuel d'une exécution en cours.

**Analytics & Administration:**

- **FR22:** Les utilisateurs consultent l'historique de leurs tâches sur le dashboard web.
- **FR23:** Les utilisateurs visualisent les métriques d'usage API et coûts induits.
- **FR24:** Les utilisateurs définissent des configurations de projet (budgets, timeouts).
- **FR25:** Les utilisateurs appliquent des "presets" de comportement à un projet.

**Programmatic Integration:**

- **FR26:** Des systèmes externes déclenchent des tâches via des endpoints API.
- **FR27:** Le système extrait les paramètres de tâche à partir d'un payload de webhook externe.

## 6. Non-Functional Requirements

- **Performance (Dashboard):** Affiche la vue récapitulative principale en moins de 1.5s (95ème centile).
- **Performance (Webhooks):** Accuse réception des requêtes asynchrones en moins de 500ms.
- **Security (Zero-Secret):** Aucune clé API stockée en clair; injection à la volée via OpenClaw Gateway.
- **Security (Isolation):** L'agent est contraint dans un environnement réseau-restreint protégeant les fichiers projet inaccessibles au scope de la tâche.
- **Security (Audit):** Toute facturation de jeton est immuablement tracée dans la base de données.
- **Reliability:** En cas de crash agent, le processus rétablit l'état Git et signale l'erreur asynchrone au backend SaaS.
- **Scalability:** Le backend ASP.NET Core gère simultanément les signaux d'au moins 10 000 Runners actifs sans dégradation des temps de réponse.

## 7. Innovation Analysis

- **Développement Asynchrone:** Transformer le temps mort en temps de traitement. Mettre fin au Pair-Programming synchrone pour faire place à l'Orchestration.
- **Interface Messaging-Native:** Muter l'IA hors du Terminal complexe vers Telegram/WhatsApp pour un flux friction-zero.
- **Review-Only Onboarding:** Bâtir la confiance via une évaluation incrémentale du code par l'IA avant des modifications non supervisées.

## 8. Project-Type Requirements (Developer Tool)

- **Agnosticisme:** Pattern Decorator/Adaptateur dans `cc-runner` pour brancher d'autres outils CLI.
- **Language Matrix:** Node.js/TypeScript (Agent local), ASP.NET Core 10 & PostgreSQL (Backend SaaS Clean Architecture), Next.js & Tailwind (Dashboard).
- **Configuration YAML:** `codyft.config.yml` avec 3 niveaux d'héritage d'autonomie (Global > Projet > Tâche).
- **Distribution:** Script automatisé Docker pour le Runner auto-hébergé afin de garantir des exécutions déterministes.
