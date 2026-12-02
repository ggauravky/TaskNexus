import { AuthenticatedAppShell, useEmbeddedAppShell } from "./AppShell";

export default function AuthenticatedLayout({ children }) {
  const embedded = useEmbeddedAppShell();
  const content = <div className="authenticated-shell min-h-screen" data-authenticated-shell>{children}</div>;
  return embedded ? content : <AuthenticatedAppShell>{content}</AuthenticatedAppShell>;
}
