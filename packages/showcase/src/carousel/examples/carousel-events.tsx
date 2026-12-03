import { Card, CardContent } from "@erbium/ui/components/card";
import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselSlides,
} from "@erbium/ui/components/carousel";
import type { CarouselChangeReason } from "@erbium/ui/components/carousel";
import * as React from "react";

interface CarouselEvent {
  value: number;
  reason: CarouselChangeReason;
}

export default function CarouselEventsExample() {
  const [event, setEvent] = React.useState<CarouselEvent | null>(null);

  return (
    <div className="mx-auto flex max-w-40 flex-col items-center gap-group sm:max-w-xs">
      <Carousel
        aria-label="Numbers"
        className="w-full"
        onValueChange={(value, { reason }) => {
          setEvent({ reason, value });
        }}
      >
        <CarouselSlides>
          {Array.from({ length: 5 }, (_, index) => (
            <CarouselSlide key={index}>
              <Card className="aspect-square">
                <CardContent className="flex min-h-0 flex-1 items-center justify-center">
                  <span className="text-display font-semibold">
                    {index + 1}
                  </span>
                </CardContent>
              </Card>
            </CarouselSlide>
          ))}
        </CarouselSlides>
        <CarouselPrevious />
        <CarouselNext />
        <CarouselIndicator />
      </Carousel>
      <p className="text-control-sm text-muted-foreground" aria-live="polite">
        {event
          ? `Slide ${event.value + 1} via ${event.reason}`
          : "Move the carousel"}
      </p>
    </div>
  );
}
