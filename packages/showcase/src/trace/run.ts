import { useCallback, useEffect, useState } from "react";

/*
 * A stand-in for an agent run, so trace examples play without a server. Each delay is how long
 * one step takes before the next starts. In an app the steps come from your agent's events.
 */
const useScriptedRun = (delays: readonly number[]) => {
  // Each replay is a new run, so rows remount and drop the open state the reader gave them.
  const [run, setRun] = useState(0);
  const [step, setStep] = useState(0);
  const done = step >= delays.length;

  useEffect(() => {
    // After the last step this sets the same value, which React skips.
    const timer = setTimeout(() => {
      setStep((current) => Math.min(current + 1, delays.length));
    }, delays[step] ?? 0);

    return () => {
      clearTimeout(timer);
    };
  }, [delays, step]);

  const replay = useCallback(() => {
    setStep(0);
    setRun((current) => current + 1);
  }, []);

  return { done, replay, run, step };
};

export { useScriptedRun };
