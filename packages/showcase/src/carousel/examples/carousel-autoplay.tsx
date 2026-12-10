import { Card, CardContent } from "@erbium/ui/components/card";
import {
  Carousel,
  CarouselAutoplay,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselSlides,
} from "@erbium/ui/components/carousel";

export default function CarouselAutoplayExample() {
  return (
    <Carousel aria-label="Numbers" loop className="w-full max-w-40 sm:max-w-xs">
      <CarouselSlides>
        {Array.from({ length: 5 }, (_, index) => (
          <CarouselSlide key={index}>
            <Card className="aspect-square">
              <CardContent className="flex min-h-0 flex-1 items-center justify-center">
                <span className="text-display font-semibold">{index + 1}</span>
              </CardContent>
            </Card>
          </CarouselSlide>
        ))}
      </CarouselSlides>
      <CarouselPrevious />
      <CarouselNext />
      <div className="mt-4 flex items-center justify-center gap-related">
        <CarouselAutoplay delay={2000} />
        <CarouselIndicator className="mt-0 w-fit" />
      </div>
    </Carousel>
  );
}
