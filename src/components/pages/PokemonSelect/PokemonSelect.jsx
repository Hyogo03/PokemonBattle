import { useState, useEffect } from "react";
import "./PokemonSelect.css";

export function PokemonSelect({ onSelect }) {
  const [pokemons, setPokemons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPokemons = async () => {
      try {
        const res = await fetch("https://pokeapi.co/api/v2/pokemon?limit=151");
        if (!res.ok) {
          throw new Error(`ポケモン一覧の取得に失敗しました (${res.status})`);
        }
        const data = await res.json();

        const fetchedPokemons = await Promise.all(
          data.results.map(async (pokemon) => {
            const pokemonRes = await fetch(pokemon.url);
            if (!pokemonRes.ok) {
              throw new Error(
                `ポケモン詳細の取得に失敗しました: ${pokemon.name}`,
              );
            }
            const pokemonData = await pokemonRes.json();

            const speciesRes = await fetch(pokemonData.species.url);
            if (!speciesRes.ok) {
              throw new Error(
                `種族データの取得に失敗しました: ${pokemon.name}`,
              );
            }
            const speciesData = await speciesRes.json();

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
          }),
        );

        setPokemons(fetchedPokemons);
      } catch (fetchError) {
        console.error(fetchError);
        setError(
          fetchError.message || "データの取得中にエラーが発生しました。",
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchPokemons();
  }, []);

  if (isLoading) {
    return (
      <div>
        <h1 className="pokemon-title"></h1>
        <p>読み込み中...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <h1 className="pokemon-title"></h1>
        <p className="error">エラー: {error}</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="pokemon-title"></h1>
      <div className="pokemon-list">
        {pokemons.map((pokemon) => (
          <button
            key={pokemon.name}
            type="button"
            className="pokemon-card"
            onClick={() => onSelect(pokemon)}
          >
            <img
              src={pokemon.sprites.front_default}
              alt=""
              className={"pokemon-sprite"}
            />
            <span>{pokemon.japaneseName}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
