import { Avatar, AvatarFallback } from "@erbium/ui/components/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@erbium/ui/components/card";
import {
  Editable,
  EditableInput,
  EditableLabel,
  EditablePreview,
} from "@erbium/ui/components/editable";
import { useState } from "react";

const details = [
  { key: "role", label: "Job title", inputMode: "text" },
  { key: "email", label: "Email", inputMode: "email" },
  { key: "phone", label: "Phone", inputMode: "tel" },
  { key: "website", label: "Website", inputMode: "url" },
] as const;

type Detail = (typeof details)[number]["key"];

const initialContact: Record<Detail, string> = {
  role: "Head of Operations",
  email: "maya.okafor@example.com",
  phone: "",
  website: "northwind.example",
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

export default function EditableDetailsExample() {
  const [name, setName] = useState("Maya Okafor");
  const [contact, setContact] = useState(initialContact);

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <div className="flex items-center gap-group">
          <Avatar>
            <AvatarFallback>{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <CardTitle>
              <EditableLabel
                label="Contact name"
                maxLength={80}
                value={name}
                onRename={setName}
              />
            </CardTitle>
            <CardDescription>Customer at Northwind</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-tight">
          {details.map(({ key, label, inputMode }) => (
            <div key={key} className="flex items-center gap-related">
              <dt className="w-20 shrink-0 text-muted-foreground">{label}</dt>
              <dd className="flex min-w-0 flex-1 rounded-md px-2 py-1 outline-ring transition-colors focus-within:bg-accent focus-within:outline-2 hover:bg-accent">
                <Editable
                  className="w-full text-caption"
                  placeholder="Add"
                  value={contact[key]}
                  onValueChange={(value) => {
                    setContact((current) => ({
                      ...current,
                      [key]: value.trim(),
                    }));
                  }}
                >
                  <EditablePreview />
                  <EditableInput
                    aria-label={label}
                    autoComplete="off"
                    inputMode={inputMode}
                    maxLength={120}
                  />
                </Editable>
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
