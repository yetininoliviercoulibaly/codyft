---
stepsCompleted:
  - "step-01-init"
  - "step-02-discovery"
  - "step-03-core-experience"
  - "step-04-emotional-response"
  - "step-05-inspiration"
  - "step-06-design-system"
  - "step-07-defining-experience"
  - "step-08-visual-foundation"
  - "step-09-design-directions"
  - "step-10-user-journeys"
  - "step-11-component-strategy"
  - "step-12-ux-patterns"
  - "step-13-responsive-accessibility"
  - "step-14-complete"
lastStep: 14
inputDocuments:
  - "c:\\Source\\codyft\\docs\\planning-artifacts\\prd.md"
  - "c:\\Source\\codyft\\docs\\planning-artifacts\\architecture.md"
---

# UX Design Specification Codyft

**Author:** Alex
**Date:** 2026-02-20

---

## Executive Summary

### Project Vision

Codyft est une couche d'orchestration pour agents IA. Son Dashboard Web sert de centre de contrôle (Mission Control), dédié à la supervision de l'historique des tâches asynchrones, à la maîtrise stricte des coûts d'API, et à la configuration des niveaux d'autonomie et de sécurité. L'UX doit inspirer une confiance absolue (Safety-First).

### Target Users

- **L'Indie/Freelance** : Cherche à comprendre rapidement ce qui s'est passé la nuit (succès/échecs) et combien cela a coûté.
- **L'Administrateur** : Cherche à verrouiller les garde-fous (budgets, fichiers protégés) via une interface de configuration claire.

### Key Design Challenges

- Représenter visuellement l'état des garde-fous (Check Gate, Rollback) pour instaurer la confiance.
- Rendre lisibles des données denses (logs d'agents IA, diff de code, métriques de tokens).
- Simplifier la configuration du système d'héritage des règles (Global > Projet > Tâche).

### Design Opportunities

- Thème "Night/Sleep-Coding" : Dark mode premium très soigné, évoquant le travail asynchrone nocturne.
- Expérience "FinOps" : Un affichage de la consommation des tokens API aussi clair qu'un tableau de bord Stripe.

## Core User Experience

### Defining Experience

L'expérience centrale du Dashboard Codyft est l'"Analyse de Confiance" (Trust Analysis). L'utilisateur n'y vient pas pour créer mais pour auditer et valider le travail asynchrone de l'IA. Il doit pouvoir comprendre en moins de 5 secondes si une tâche nocturne a été un succès chirurgical ou si elle a été avortée par un garde-fou.

### Platform Strategy

- **Web App (SaaS) Desktop-First :** L'affichage optimal nécessite de l'espace pour rendre lisibles les _Diffs_ de code (avant/après) et les logs d'exécution.
- **Responsive "Glance" :** Sur mobile, l'interface doit permettre un coup d'œil rapide (Glanceability) sur l'état général (Coûts totaux, Succès/Échecs), sans plonger dans le code.

### Effortless Interactions

- **Configuration Visuelle des Limites :** Sliders dynamiques pour ajuster les "Hard Limits" budgétaires et le timeout.
- **Timeline de l'Agent :** Transformation des logs CLI bruts en une timeline visuelle (ex: "1. Lecture de 5 fichiers -> 2. Écriture du code -> 3. Lancement des tests (Échec) -> 4. Correction -> 5. Validation").

### Critical Success Moments

- **L'audit du "Morning Report" :** Le moment de soulagement où l'utilisateur visualise concrètement le temps humain économisé face au faible coût API.

### Experience Principles

1. **Safety over Speed :** L'UI met toujours en avant les mécanismes de protection (Rollback, plafonds) avant les fonctionnalités.
2. **FinOps Clarity :** Les consommations de tokens doivent ressembler à une facture Stripe, pas à un log serveur.
3. **No Black Box :** Chaque action de l'agent IA doit être traçable et explicable visuellement sur la timeline.

### Key Design Challenges

- Représenter visuellement l'état des garde-fous (Check Gate, Rollback) pour instaurer la confiance.
- Rendre lisibles des données denses (logs d'agents IA, diff de code, métriques de tokens).
- Simplifier la configuration du système d'héritage des règles (Global > Projet > Tâche).

### Design Opportunities

- Thème "Night/Sleep-Coding" : Dark mode premium très soigné, évoquant le travail asynchrone nocturne.
- Expérience "FinOps" : Un affichage de la consommation des tokens API aussi clair qu'un tableau de bord Stripe.
