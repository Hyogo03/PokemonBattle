const storageKey = "battleProgress";
const migrationKey = "pokemonBattleSessionInitialized";

export function getBattleStorage() {
  if (!sessionStorage.getItem(migrationKey)) {
    // 旧バージョンの保存データを、このタブに一度だけ引き継ぐ。
    for (const key of ["playerPokemon", "cpuPokemon", "battleResult", storageKey]) {
      const previousValue = localStorage.getItem(key);
      if (previousValue !== null && sessionStorage.getItem(key) === null) {
        sessionStorage.setItem(key, previousValue);
      }
    }
    sessionStorage.setItem(migrationKey, "true");
  }
  return sessionStorage;
}

export function loadBattleProgress() {
  try {
    const progress = JSON.parse(getBattleStorage().getItem(storageKey));
    if (!progress) return null;
    return {
      ...progress,
      playerHp: Math.max(0, progress.playerHp),
      cpuHp: Math.max(0, progress.cpuHp),
    };
  } catch {
    return null;
  }
}

export function saveBattleProgress(progress) {
  try {
    getBattleStorage().setItem(storageKey, JSON.stringify(progress));
  } catch (error) {
    console.error("対戦中のデータを保存できませんでした", error);
  }
}

export function clearBattleProgress() {
  getBattleStorage().removeItem(storageKey);
}
