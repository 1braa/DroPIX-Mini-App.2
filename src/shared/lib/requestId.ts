/** Новый UUID на каждое намерение игрока. При повторе того же клика используем тот же id. */
export const newRequestId = (): string => crypto.randomUUID();
