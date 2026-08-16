# Revora Health — services métier

Les services de l’application séparent les règles de domaine, le traitement documentaire, l’orchestration IA, les soumissions et l’audit. Le MVP utilise `mockAi`, qui ne contacte aucun fournisseur externe et valide toutes les sorties par Zod avant leur emploi.

Les futurs adaptateurs de soumission, EDI, OCR, EHR, courriel et paiement doivent implémenter une interface serveur. Ils ne doivent jamais être appelés depuis le navigateur. Les données de production devront être filtrées par `organizationId` dans chaque lecture et mutation, et les actions sensibles devront créer un évènement d’audit sans consigner le contenu clinique brut.
