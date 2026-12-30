import { ParticleLine } from "@erbium/ui/charts/particle-line";

const data = Array.from({ length: 45 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, i + 1)),
  value: 45 + i + 12 * Math.sin(i / 3),
}));

export default function ParticleLineStardustExample() {
  return (
    <div className="w-full p-4">
      <ParticleLine
        ariaLabel="Daily active sessions"
        data={data}
        effect="stardust"
      />
    </div>
  );
}
