import { Button } from "@erbium/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@erbium/ui/components/card";
import { Icon } from "@erbium/ui/components/icon";

const scopes = [
  "See your name and email",
  "Read your projects",
  "Add comments as you",
];

export default function CardConsentExample() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="justify-items-center text-center">
        <Icon name="plug-01" className="size-6 text-muted-foreground" />
        <h2 className="text-subtitle">Connect Relay to your account?</h2>
        <CardDescription>
          Signed in as sam@example.com. You can disconnect it in settings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul
          aria-label="What Relay can do"
          className="flex flex-col gap-related text-caption"
        >
          {scopes.map((scope) => (
            <li key={scope} className="flex items-center gap-related">
              <Icon name="check" className="size-4 text-muted-foreground" />
              {scope}
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="gap-related *:flex-1">
        <Button variant="outline">Cancel</Button>
        <Button>Connect</Button>
      </CardFooter>
    </Card>
  );
}
