/** Checks the same simple address shape used in the form examples in linear time. */
const isExampleEmail = (value: string) => {
  const at = value.indexOf("@");

  if (at <= 0 || value.includes("@", at + 1) || /\s/u.test(value)) {
    return false;
  }

  const dot = value.indexOf(".", at + 2);

  return dot !== -1 && dot < value.length - 1;
};

export { isExampleEmail };
