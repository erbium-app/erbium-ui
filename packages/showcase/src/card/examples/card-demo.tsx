import { Badge } from "@erbium/ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@erbium/ui/components/card";
import { FieldGroup } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { Separator } from "@erbium/ui/components/separator";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { createContext, use, useMemo } from "react";

import { isExampleEmail } from "#lib/email-validation";

const providers = [
  { id: "google", name: "Google" },
  { id: "github", name: "GitHub" },
] as const;

type Provider = (typeof providers)[number];

type ProviderId = Provider["id"];

/** Read from storage in an app, where the last sign-in saved it. */
const lastUsedProvider: ProviderId = "github";

interface AuthResult {
  error?: { message?: string } | null;
}

interface CardDemoProps {
  authClient?: {
    signIn: {
      email: (input: {
        email: string;
        password: string;
      }) => Promise<AuthResult>;
      social: (input: { provider: ProviderId }) => Promise<AuthResult>;
    };
    signUp: {
      email: (input: {
        email: string;
        name: string;
        password: string;
      }) => Promise<AuthResult>;
    };
  };
}

const Email = Schema.String.check(
  Schema.makeFilter((value) =>
    isExampleEmail(value) ? undefined : "Enter a valid email address."
  )
);

const Name = Schema.Trim.check(
  Schema.isNonEmpty({ message: "Enter your name." })
);

const Password = Schema.String.check(
  Schema.isNonEmpty({ message: "Enter your password." })
);

const NewPassword = Schema.String.check(
  Schema.isMinLength(8, { message: "Use at least 8 characters." })
);

const authError = async (request: () => Promise<AuthResult>) => {
  try {
    const { error } = await request();

    return error ? (error.message ?? "Authentication failed.") : undefined;
  } catch {
    return "Unable to reach the authentication server.";
  }
};

/** Each provider is a form of its own, so its error shows below its button. */
const ProviderButton = ({
  authClient,
  lastUsed,
  provider: { id, name },
}: CardDemoProps & { lastUsed: boolean; provider: Provider }) => {
  const form = useAppForm({
    defaultValues: {},
    validators: {
      onSubmitAsync: async () =>
        authClient
          ? await authError(
              async () => await authClient.signIn.social({ provider: id })
            )
          : `${name} sign-in is unavailable in this preview.`,
    },
  });

  return (
    <Form form={form} className="flex flex-col gap-group">
      <form.SubmitButton variant="outline" className="w-full">
        <Icon name={id} data-icon="inline-start" />
        Continue with {name}
        {lastUsed ? <Badge variant="secondary">Last used</Badge> : null}
      </form.SubmitButton>
      <form.FormError />
    </Form>
  );
};

const AuthCard = ({
  authClient,
  registering,
}: CardDemoProps & { registering: boolean }) => {
  const form = useAppForm({
    defaultValues: { email: "", name: "", password: "" },
    validators: {
      onSubmitAsync: async ({
        value: { email, name, password },
      }): Promise<string | undefined> =>
        authClient
          ? await authError(async () =>
              registering
                ? await authClient.signUp.email({
                    email,
                    password,
                    name: name.trim(),
                  })
                : await authClient.signIn.email({ email, password })
            )
          : undefined,
    },
  });

  const action = registering ? "Create account" : "Sign in";

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <h2 className="text-subtitle">
          {registering ? "Create an account" : "Sign in"}
        </h2>
        <CardDescription>
          {registering
            ? "Use a provider or register with your email."
            : "Use a provider or sign in with your email."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-section">
        <div className="flex flex-col gap-related">
          {providers.map((provider) => (
            <ProviderButton
              key={provider.id}
              authClient={authClient}
              lastUsed={!registering && provider.id === lastUsedProvider}
              provider={provider}
            />
          ))}
        </div>
        <Separator>Or</Separator>
        <Form form={form}>
          <FieldGroup>
            {registering && (
              <form.AppField
                name="name"
                validators={{ onDynamic: Schema.toStandardSchemaV1(Name) }}
              >
                {(field) => (
                  <field.TextField label="Name" autoComplete="name" required />
                )}
              </form.AppField>
            )}
            <form.AppField
              name="email"
              validators={{ onDynamic: Schema.toStandardSchemaV1(Email) }}
            >
              {(field) => (
                <field.TextField
                  label="Email"
                  type="email"
                  autoComplete="username"
                  required
                />
              )}
            </form.AppField>
            <form.AppField
              name="password"
              validators={{
                onDynamic: Schema.toStandardSchemaV1(
                  registering ? NewPassword : Password
                ),
              }}
            >
              {(field) => (
                <field.PasswordField
                  label="Password"
                  autoComplete={
                    registering ? "new-password" : "current-password"
                  }
                  required
                />
              )}
            </form.AppField>
            <form.FormError />
            <form.SubmitButton
              successLabel={registering ? "Account created" : "Signed in"}
            >
              {action}
            </form.SubmitButton>
            <form.Subscribe selector={(state) => state.isSubmitSuccessful}>
              {(submitted) =>
                submitted &&
                !authClient && (
                  <output className="text-center text-muted-foreground">
                    Submission simulated in this preview.
                  </output>
                )
              }
            </form.Subscribe>
          </FieldGroup>
        </Form>
        <p className="text-center text-caption text-muted-foreground">
          {registering ? "Already have an account?" : "Don’t have an account?"}{" "}
          <Link to={registering ? "/" : "/sign-up"} className="inline-link">
            {registering ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
};

const AuthClientContext = createContext<CardDemoProps["authClient"]>(undefined);

const SignInPage = () => (
  <AuthCard authClient={use(AuthClientContext)} registering={false} />
);

const SignUpPage = () => (
  <AuthCard authClient={use(AuthClientContext)} registering />
);

const rootRoute = createRootRoute({ component: Outlet });

const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: SignInPage,
});

const signUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-up",
  component: SignUpPage,
});

const routeTree = rootRoute.addChildren([signInRoute, signUpRoute]);

export const defaultProps = {} satisfies CardDemoProps;

export default function CardExample({
  authClient,
}: CardDemoProps = defaultProps) {
  const router = useMemo(
    () =>
      createRouter({
        routeTree,
        history: createMemoryHistory({ initialEntries: ["/"] }),
      }),
    []
  );

  return (
    <AuthClientContext value={authClient}>
      <RouterProvider router={router} />
    </AuthClientContext>
  );
}
