import { useState, useEffect, useLayoutEffect } from "react";
import { AttackButton } from "../../Parts/Button/AttackButton";
import { BackButton } from "../../Parts/Button/BackButton";
import { loadBattleProgress, saveBattleProgress } from "../../../battleStorage";
import "./BattleArea.css";

export const BattleArea = ({ playerPokemon, cpuPokemon, onBattleEnd }) => {
  // 各ステータス取得
  const getPokemonStats = (pokemon) => {
    return pokemon.stats.reduce((acc, stat) => {
      acc[stat.stat.name] = stat.base_stat;
      return acc;
    }, {});
  };

  const playerStats = getPokemonStats(playerPokemon);
  const cpuStats = getPokemonStats(cpuPokemon);
  const playerPokemonImg = playerPokemon.sprites.back_default;
  const cpuPokemonImg = cpuPokemon.sprites.front_default;
  const playerPokemonJN = playerPokemon.japaneseName;
  const cpuPokemonJN = cpuPokemon.japaneseName;

  const [progress, setProgress] = useState(() => loadBattleProgress() ?? {
    playerHp: playerStats.hp,
    cpuHp: cpuStats.hp,
    log: [`${playerPokemonJN} vs ${cpuPokemonJN}のバトル開始！`],
    turn: null,
    finishAt: null,
  });
  const { playerHp, cpuHp, log, turn, finishAt } = progress;
  const [playerMoves, setPlayerMoves] = useState([]);
  const [cpuMoves, setCpuMoves] = useState([]);

  const getJapaneseMoveNames = async (pokemon) => {
    const moves = pokemon.moves.slice(0, 4);
    const movePromises = moves.map(async (move) => {
      const res = await fetch(move.move.url);
      if (!res.ok) {
        return move.move.name;
      }
      const data = await res.json();
      const japaneseNameData = data.names.find((name) =>
        name.language.name.startsWith("ja")
      );
      return japaneseNameData ? japaneseNameData.name : move.move.name;
    });
    return Promise.all(movePromises);
  };

  useEffect(() => {
    const defaultPlayerMoves = playerPokemon.moves
      .slice(0, 4)
      .map((move) => move.move.name);
    const defaultCpuMoves = cpuPokemon.moves
      .slice(0, 4)
      .map((move) => move.move.name);
    setPlayerMoves(defaultPlayerMoves);
    setCpuMoves(defaultCpuMoves);

    const fetchJapaneseMoveNames = async () => {
      try {
        const [playerJapanese, cpuJapanese] = await Promise.all([
          getJapaneseMoveNames(playerPokemon),
          getJapaneseMoveNames(cpuPokemon),
        ]);
        setPlayerMoves(playerJapanese);
        setCpuMoves(cpuJapanese);
      } catch (error) {
        console.error("技名の取得に失敗しました", error);
      }
    };

    fetchJapaneseMoveNames();
  }, [playerPokemon, cpuPokemon]);

  useLayoutEffect(() => {
    saveBattleProgress(progress);
  }, [progress]);

  useEffect(() => {
    if (finishAt !== null) {
      const winner = cpuHp <= 0 ? "player" : "cpu";
      const timer = setTimeout(
        () => onBattleEnd(winner),
        Math.max(0, finishAt - Date.now()),
      );
      return () => clearTimeout(timer);
    }

    if (!turn) return;

    if (turn.retaliateAt !== null) {
      const timer = setTimeout(() => {
        const nextPlayerHp = Math.max(0, playerHp - turn.damage);
        const defeated = nextPlayerHp <= 0;
        setProgress((current) => ({
          ...current,
          playerHp: nextPlayerHp,
          log: [
            ...current.log,
            `CPU：${cpuPokemonJN}の${turn.move}！ ${turn.damage}のダメージ！`,
          ],
          turn: defeated ? null : { ...turn, retaliateAt: null },
          finishAt: defeated ? turn.retaliateAt + 1000 : null,
        }));
      }, Math.max(0, turn.retaliateAt - Date.now()));
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      setProgress((current) => ({ ...current, turn: null }));
    }, Math.max(0, turn.availableAt - Date.now()));
    return () => clearTimeout(timer);
  }, [cpuHp, cpuPokemonJN, finishAt, onBattleEnd, playerHp, turn]);

  useEffect(() => {
    const boxLog = document.querySelector(".battle-log");
    if (log) {
      boxLog.scrollTop = boxLog.scrollHeight;
    }
  }, [log]);

  const handleAttack = (selectedMove) => {
    if (turn || finishAt !== null) return;

    const now = Date.now();
    const damage = Math.floor(
      (playerStats.attack / cpuStats.defense) * (Math.random() * 10 + 1),
    );
    const nextCpuHp = Math.max(0, cpuHp - damage);
    const defeated = nextCpuHp <= 0;
    const nextTurn = defeated ? null : {
      damage: Math.floor(
        (cpuStats.attack / playerStats.defense) * (Math.random() * 10 + 1),
      ),
      move: cpuMoves[Math.floor(Math.random() * cpuMoves.length)],
      retaliateAt: now + 1500,
      availableAt: now + 2000,
    };

    setProgress((current) => ({
      ...current,
      cpuHp: nextCpuHp,
      log: [
        ...current.log,
        `自分：${playerPokemonJN}の${selectedMove}！ ${damage}のダメージ！`,
      ],
      turn: nextTurn,
      finishAt: defeated ? now + 1000 : null,
    }));
  };

  return (
    <div>
      <div className="battle-area">
        {/* CPU側の表示 */}
        <div className="pokemon-stats">
          <img src={cpuPokemonImg} alt={cpuPokemonJN} />
          <div className="hpWrapper">
            <h2>{cpuPokemonJN}</h2>

            <div className="hpContainer">
              <div
                className="hpBar"
                style={{
                  width: `${(cpuHp / cpuStats.hp) * 100}%`,
                }}
              />
              <p>{cpuHp}/{cpuStats.hp}</p>
            </div>
          </div>
        </div>

        {/* ユーザー側の表示 */}
        <div className="pokemon-stats">
          <img src={playerPokemonImg} alt={playerPokemonJN} />
          <div className="hpWrapper">
            <h2>{playerPokemonJN}</h2>
            <div className="hpContainer">
              <div
                className="hpBar"
                style={{
                  width: `${(playerHp / playerStats.hp) * 100}%`,
                }}
              />
              <p>{playerHp}/{playerStats.hp}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="battle-controls">
        <div className="moves">
          <p>技を選択：</p>
          <AttackButton
            onAttack={handleAttack}
            onMove={playerMoves}
            disabled={turn !== null || finishAt !== null}
          />
        </div>
      </div>
      <div className="battle-log">
        {log.map((message, i) => (
          <p key={i} className="battle-log-message">
            {message}
          </p>
        ))}
      </div>
      <BackButton />
    </div>
  );
};
