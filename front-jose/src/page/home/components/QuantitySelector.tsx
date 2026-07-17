import React from "react";

interface Props {
  cantidad: number;
  aumentar: () => void;
  disminuir: () => void;
}

export default function QuantitySelector({
  cantidad,
  aumentar,
  disminuir,
}: Props) {

  return (

    <div className="flex items-center gap-10 mt-2">

      <button
        onClick={disminuir}
        className="w-8 h-8 rounded-lg bg-orange-50 hover:bg-orange-100"
      >
        −
      </button>

      <strong>

        {cantidad}

      </strong>

      <button
        onClick={aumentar}
        className="w-8 h-8 rounded-lg bg-orange-50 hover:bg-orange-100"
      >
        +
      </button>

    </div>

  );
}