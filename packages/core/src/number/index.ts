/* Arithmetic that sliders and number inputs share. */

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

/** How many digits a number has after its decimal point, also when it prints as `1.5e-7`. */
const decimals = (value: number) => {
  const [mantissa = "", exponent = "0"] = String(value).split("e-");

  return (mantissa.split(".")[1]?.length ?? 0) + Number(exponent);
};

export { clamp, decimals };
