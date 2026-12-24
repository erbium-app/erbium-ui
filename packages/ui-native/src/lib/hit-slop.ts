/** The least height a finger hits reliably, from both platforms' guidelines. */
const touchTarget = 44;

/** Room around a control that still counts as touching it, so a small one is easy to hit. */
const hitSlopFor = (height: number, square = false) => {
  const room = Math.max(0, (touchTarget - height) / 2);

  return {
    bottom: room,
    left: square ? room : 0,
    right: square ? room : 0,
    top: room,
  };
};

export { hitSlopFor };
