import { test } from 'node:test';
import assert from 'node:assert/strict';

// Base en mémoire : la variable doit être posée AVANT d'importer db.js/engine.js
// (qui ouvrent la base au chargement du module). D'où les imports dynamiques.
process.env.ELAN_DB_PATH = ':memory:';

const { initSchema } = await import('../src/db.js');
const { seed } = await import('../src/seed.js');
const engine = await import('../src/engine.js');
const { BLOCKERS, STATUSES } = await import('../src/reference.js');

initSchema();
seed();

test('normalize() reconnaît un blocage, avec ou sans accents', () => {
  assert.equal(engine.normalize('je procrastine beaucoup', BLOCKERS), 'procrastination');
  assert.equal(engine.normalize('Manque de méthode', BLOCKERS), 'methode');
  assert.equal(engine.normalize('manque de methode', BLOCKERS), 'methode');
});

test('normalize() ne contamine pas entre listes', () => {
  // « entrepreneur » est une clé de STATUSES, jamais de BLOCKERS.
  assert.equal(engine.normalize('je suis entrepreneur', BLOCKERS), null);
  assert.equal(engine.normalize('je suis entrepreneur', STATUSES), 'entrepreneur');
});

test('normalize() renvoie null sur une entrée vide', () => {
  assert.equal(engine.normalize('', BLOCKERS), null);
  assert.equal(engine.normalize(null, BLOCKERS), null);
});

test('boucle complète : onboarding → reco → micro-action → streak', () => {
  const userId = 'test_user_' + Date.now();
  engine.getOrCreateUser(userId, 'Testeur');

  // Onboarding : 5 étapes
  engine.handleOnboarding(userId, 'Lancer mon projet');
  engine.handleOnboarding(userId, 'Procrastination');
  engine.handleOnboarding(userId, 'Entrepreneur');
  engine.handleOnboarding(userId, 'Pratique');
  const last = engine.handleOnboarding(userId, "L'Exécutant");
  assert.equal(last.done, true);

  const profile = engine.getProfile(userId);
  assert.equal(profile.onboarding_done, 1);
  assert.equal(profile.goal_category, 'entrepreneuriat');
  assert.equal(profile.main_blocker, 'procrastination');

  // Recommandation : une ressource doit être proposée
  const reco = engine.recommend(userId);
  assert.ok(reco.resource, 'une ressource doit être recommandée');

  // Micro-action concrète (non vague) → tâche créée
  const res = engine.anchor(userId, 'Écrire les noms de 3 clients potentiels aujourd’hui');
  assert.equal(res.created, true);
  assert.ok(res.task.task_id);

  // Compléter → 1 action faite, streak ≥ 1
  engine.completeTask(userId, res.task.task_id);
  const stats = engine.getStats(userId);
  assert.equal(stats.tasksDone, 1);
  assert.ok(stats.streak >= 1);
});

test('anchor() refuse une réponse vague', () => {
  const userId = 'vague_' + Date.now();
  engine.getOrCreateUser(userId, 'Vague');
  const r = engine.anchor(userId, 'je vais essayer');
  assert.equal(r.created, false);
});
