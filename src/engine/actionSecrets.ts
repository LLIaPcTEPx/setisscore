import { AURA_MAP } from '../data/auras';
import { SECRETS } from '../data/secrets';
import { GameState, SecretDef } from '../types/game';

// Секреты-действия (88–99): не вводятся с клавиатуры, а выполняются в игре.
export const ACTION_SECRET_DEFS: SecretDef[] = SECRETS.filter(
  (s) => s.actionId && s.actionId !== 'grand'
);

export function actionSecretConditionMet(
  actionId: string,
  s: GameState,
  flags: Record<string, boolean>
): boolean {
  switch (actionId) {
    case 'konami':
      return Boolean(flags['konami']);
    case 'setiss_typed':
      return Boolean(flags['setiss_typed']);
    case 'escape_settings':
      return Boolean(flags['escape_settings']);
    case 'shadow_dot':
      return Boolean(flags['shadow_dot']);
    case 'muted_visit':
      return Boolean(flags['muted_visit']);
    case 'overcharge_crystal':
      return Boolean(flags['overcharge_crystal']);
    case 'exact_prestige':
      return Boolean(flags['exact_prestige']);
    case 'max_bulk5':
      return Boolean(flags['max_bulk5']);
    case 'skip_mythic':
      return Boolean(flags['skip_mythic']);
    case 'manual_save':
      return Boolean(flags['manual_save']);
    case 'elixir_trio':
      return (
        s.coreSurgeRemaining > 0 &&
        s.luckPotionRemaining > 0 &&
        s.quantumStormRemaining > 0
      );
    case 'equip_common': {
      const equipped = s.equippedAuraId ? AURA_MAP[s.equippedAuraId] : null;
      if (!equipped || equipped.rarity > 2) return false;
      return Object.keys(s.discoveredAuras).some(
        (id) => (AURA_MAP[id]?.rarity ?? 0) >= 1000
      );
    }
    default:
      return false;
  }
}
