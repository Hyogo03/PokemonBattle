import "./AttackButton.css";

export const AttackButton = ({ onAttack, onMove, disabled }) => {
  return (
    <>
      {onMove.map((move, i) => (
        <button
          key={i}
          onClick={() => onAttack(move)}
          disabled={disabled}
          className="attackButton"
        >
          {move}
        </button>
      ))}
    </>
  );
};
