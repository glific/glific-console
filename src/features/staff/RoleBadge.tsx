import { StatusDot } from "@/components/StatusDot";
import { Badge } from "@/components/ui/badge";
import { roleKinds } from "@/features/auth/current-user";
import { roleName } from "./role-name";

type Tone = "success" | "info" | "neutral" | "warning" | "ai";

const toneOf = (label: string): Tone => {
  const [kind] = roleKinds([label]);
  if (kind === "admin") return "success";
  if (kind === "manager") return "info";
  if (kind === "glific_admin") return "warning";
  if (kind === "custom") return "ai";
  return "neutral";
};

export function RoleBadge({ label }: { label: string }) {
  const tone = toneOf(label);
  return (
    <Badge variant={tone}>
      <StatusDot tone={tone} />
      {roleName(label)}
    </Badge>
  );
}
