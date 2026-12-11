import { SurfaceStage, ladder } from "#surfaces/helpers.tsx";

export default function SurfacesLadderExample() {
  return (
    <SurfaceStage>
      <div className="flex w-full max-w-2xl flex-wrap justify-center gap-x-group gap-y-section">
        {ladder.map(([name, classes, use]) => (
          <div
            key={name}
            className="grid w-32 content-start justify-items-center gap-group"
          >
            <div className={`size-24 rounded-xl ${classes}`} />
            <div className="text-center">
              <div className="font-medium">{name}</div>
              <div className="text-metadata text-muted-foreground">{use}</div>
            </div>
          </div>
        ))}
      </div>
    </SurfaceStage>
  );
}
