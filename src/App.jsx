import { useEffect, useState } from "react";
import { PokemonSelect } from "./components/pages/PokemonSelect/PokemonSelect";
import { BattleArea } from "./components/pages/BattleArea/BattleArea";
import { clearBattleProgress, getBattleStorage } from "./battleStorage";
import "./App.css";
import "../src/ress.css";
import { Navigate, Routes, Route, useNavigate } from "react-router-dom";
import { Loading } from "./components/pages/Loading/Loading";
import { BattleResult } from "./components/pages/BattleResult/BattleResult";

const savePokemon = (storage, player, cpu) => {
  storage.setItem("playerPokemon", JSON.stringify(player));
  storage.setItem("cpuPokemon", JSON.stringify(cpu));
};

const loadPokemon = (storage) => {
  const player = storage.getItem("playerPokemon");
  const cpu = storage.getItem("cpuPokemon");

  if (player && cpu) {
    return {
      player: JSON.parse(player),
      cpu: JSON.parse(cpu),
    };
  }
  return { player: null, cpu: null };
};

export function App() {
  const navigate = useNavigate();
  const battleStorage = getBattleStorage();
  const [initialData] = useState(() => loadPokemon(battleStorage));
  const [playerPokemon, setPlayerPokemon] = useState(initialData.player);
  const [cpuPokemon, setCpuPokemon] = useState(initialData.cpu);
  const [isLoading, setIsLoading] = useState(true);
  const [selectionError, setSelectionError] = useState(null);
  const [battleResult, setBattleResult] = useState(() => {
    const winner = battleStorage.getItem("battleResult");
    return winner === "player" || winner === "cpu" ? winner : null;
  });

  useEffect(() => {
    setTimeout(() => {
      setIsLoading(false);
    }, 2000);
  }, []);

  const PokemonSelectWrapper = () => {
    const getPokemonWithJapaneseName = async (pokemonUrl) => {
      // ポケモンの詳細データを取得
      const pokemonRes = await fetch(pokemonUrl);
      if (!pokemonRes.ok) {
        throw new Error(`CPUのポケモン詳細の取得に失敗しました (${pokemonRes.status})`);
      }
      const pokemonData = await pokemonRes.json();

      // 種族データを取得
      const speciesRes = await fetch(pokemonData.species.url);
      if (!speciesRes.ok) {
        throw new Error(`CPUの種族データの取得に失敗しました (${speciesRes.status})`);
      }
      const speciesData = await speciesRes.json();

      // 日本語名を見つけて、データに追加
      const japaneseNameData = speciesData.names.find((name) =>
        name.language.name.startsWith("ja"),
      );
      const japaneseName = japaneseNameData
        ? japaneseNameData.name
        : pokemonData.name;
      return {
        ...pokemonData,
        japaneseName: japaneseName,
      };
    };

    const handleSelectPokemon = async (selectedPokemon) => {
      setSelectionError(null);
      setIsLoading(true);

      const randomId = Math.floor(Math.random() * 151) + 1;
      const cpuPokemonUrl = `https://pokeapi.co/api/v2/pokemon/${randomId}`;

      try {
        // CPUのポケモンデータのみを非同期で取得
        const cpuData = await getPokemonWithJapaneseName(cpuPokemonUrl);

        // プレイヤーとCPUのデータを一度にステートにセット
        clearBattleProgress();
        battleStorage.removeItem("battleResult");
        setBattleResult(null);
        setPlayerPokemon(selectedPokemon);
        setCpuPokemon(cpuData);
        savePokemon(battleStorage, selectedPokemon, cpuData);

        setTimeout(() => {
          setIsLoading(false);
          navigate("/battle");
        }, 2000);
      } catch (error) {
        console.error("Failed to fetch pokemon data:", error);
        setSelectionError("対戦相手を取得できませんでした。もう一度ポケモンを選んでください。");
        setIsLoading(false);
      }
    };

    return (
      <>
        {selectionError && <p className="error" role="alert">{selectionError}</p>}
        <PokemonSelect onSelect={handleSelectPokemon} />
      </>
    );
  };

  // ★バトル終了時の処理
  const handleBattleEnd = (winner) => {
    setBattleResult(winner);
    battleStorage.setItem("battleResult", winner);
    navigate("/result", { replace: true });
  };

  // ★リセット用
  const handleRestartBattle = () => {
    battleStorage.removeItem("battleResult");
    battleStorage.removeItem("playerPokemon");
    battleStorage.removeItem("cpuPokemon");
    clearBattleProgress();
    setBattleResult(null);
    setPlayerPokemon(null);
    setCpuPokemon(null);

    navigate("/");
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 2000);
  };

  return (
    <div className="app">
      <Routes>
        <Route
          path="/"
          element={isLoading ? <Loading /> : <PokemonSelectWrapper />}
        />
        <Route
          path="/battle"
          element={
            playerPokemon && cpuPokemon ? (
              <BattleArea
                playerPokemon={playerPokemon}
                cpuPokemon={cpuPokemon}
                onBattleEnd={handleBattleEnd}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/result"
          element={
            battleResult ? (
              <BattleResult
                winner={battleResult}
                onRestart={handleRestartBattle}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
