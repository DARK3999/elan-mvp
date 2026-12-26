import { ELAN_SYSTEM_PROMPT, buildContext } from './prompt.js';

/**
 * Intégration LLM d'ÉLAN — branchée UNIQUEMENT sur l'étape d'ancrage
 * (transformer la réponse de l'utilisateur en une micro-action concrète).
 *
 * Principes :
 *  - Optionnel : sans ANTHROPIC_API_KEY, isLLMEnabled() renvoie false et le
 *    moteur à règles prend le relais (le produit marche sans clé API).
 *  - Dégradation : toute erreur (réseau, refus, sortie vide) renvoie null,
 *    et l'appelant retombe sur le comportement à règles. Jamais d'erreur visible.
 *  - Modèle configurable via ELAN_LLM_MODEL. Défaut : claude-opus-5-6.
 *    Pour ce cas d'usage (transformation courte, fort volume), claude-haiku-5-5
 *    est bien moins cher — à décider par l'équipe (voir README).
 */

const MODEL = process.env.ELAN_LLM_MODEL || 'claude-opus-5-6';

export function isLLMEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function llmModel() {
  return MODEL;
}

// Client chargé paresseusement : le SDK n'est importé que si une clé existe,
// et son absence (paquet non installé) n'empêche pas le serveur de tourner.
let _clientPromise = null;
async function getClient() {
  if (!_clientPromise) {
    _clientPromise = import('@anthropic-ai/sdk')
      .then((mod) => new mod.default())
      .catch(() => null);
  }
  return _clientPromise;
}

/** Nettoie la sortie du modèle en une seule ligne exploitable comme titre de tâche. */
function cleanOneLine(text) {
  if (!text) return null;
  let line = String(text).split('\n').map((l) => l.trim()).find((l) => l.length > 0) || '';
  line = line.replace(/^[-*•\d.)\s]+/, '');          // puces / numérotation
  line = line.replace(/^[«"'`]+|[»"'`]+$/g, '').trim(); // guillemets
  return line.length ? line.slice(0, 180) : null;
}

/**
 * Transforme la réponse libre de l'utilisateur en UNE micro-action concrète.
 * @returns {Promise<string|null>} le titre de la micro-action, ou null si indisponible.
 */
export async function generateMicroAction({ profile, resource, userText }) {
  if (!isLLMEnabled()) return null;
  const client = await getClient();
  if (!client) return null;

  const context = buildContext({
    profile,
    recentActivities: [],
    currentTask: null,
    currentResource: resource,
  });

  const system = `${ELAN_SYSTEM_PROMPT}

CONTRAINTE DE SORTIE : réponds UNIQUEMENT par la micro-action, en une seule
phrase à l'impératif, concrète et réalisable aujourd'hui en 5 minutes maximum.
Pas de préambule, pas de guillemets, pas d'explication. Maximum 15 mots.`;

  const userPrompt = `${context}

=== DEMANDE ===
Après avoir consulté une capsule, l'utilisateur a écrit : « ${userText} »

Formule la plus petite action concrète qu'il peut faire aujourd'hui pour avancer,
adaptée à son blocage et à ses moyens réels. Une seule action, un seul verbe d'action.`;

  try {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 1024, // marge : la réflexion (toujours active sur opus-5-6) consomme des tokens
      output_config: { effort: 'low' }, // tâche simple : effort minimal
      system,
      messages: [{ role: 'user', content: userPrompt }],
    });

    if (resp.stop_reason === 'refusal') return null; // → repli règles

    const text = resp.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join(' ')
      .trim();

    return cleanOneLine(text);
  } catch {
    return null; // réseau, quota, etc. → repli règles
  }
}
