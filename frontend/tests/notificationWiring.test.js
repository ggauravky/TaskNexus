import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readSource = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

test("the common route shell owns notifications for authenticated public and protected routes", () => {
  const shell = readSource("../src/components/layout/AppShell.jsx");
  const app = readSource("../src/App.jsx");
  const layout = readSource("../src/components/layout/AuthenticatedLayout.jsx");
  const team = readSource("../src/components/teams/TeamShell.jsx");

  assert.equal([...shell.matchAll(/<NotificationProvider>/g)].length, 1);
  assert.match(shell, /<NotificationProvider><WorkspaceShell>\{children\}<\/WorkspaceShell><\/NotificationProvider>/);
  assert.match(app, /function ShellRoute[\s\S]*?<Outlet \/>[\s\S]*?isAuthenticated \? <AuthenticatedAppShell>/);
  assert.match(app, /<Route element=\{<ShellRoute \/>\}>[\s\S]*?path="\/opportunities"[\s\S]*?path="\/notifications"/);
  assert.match(layout, /return embedded \? content : <AuthenticatedAppShell>/);
  assert.match(team, /if \(embedded\) return children/);
});

test("realtime notification events reconcile through the API instead of mutating the bounded cache", () => {
  const source = readSource("../src/context/NotificationContext.jsx");

  assert.match(source, /const onRealtimeEvent[\s\S]*?scheduleRecentRefresh\(\)/);
  assert.doesNotMatch(source, /type:\s*["']receive["']/);
});

test("notification history ignores responses from superseded requests", () => {
  const source = readSource("../src/pages/NotificationsPage.jsx");

  assert.match(source, /historyRequestGuardRef/);
  assert.match(source, /historyRequestGuardRef\.current\.isCurrent\(requestGeneration\)/);
});
