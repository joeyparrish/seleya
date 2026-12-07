import { useEffect, useState } from "react";
import { Alert, AppShell, Center, Image, Group, Loader, Tabs, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getTabs } from "./api";
import { TabPanel } from "./components/TabPanel";
import { RefreshControls } from "./components/RefreshControls";

function readHash(): string | null {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function App() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["tabs"], queryFn: getTabs });
  const [reloadWhenReady, setReloadWhenReady] = useState(false);
  const [active, setActive] = useState<string | null>(readHash);

  // Seed the refresh-status cache from the tabs response. Loading the tabs is
  // what triggers an on-open refresh, so this is the one report guaranteed to
  // reflect that just-started refresh, letting RefreshControls begin polling.
  useEffect(() => {
    if (data?.refreshStatus) qc.setQueryData(["refreshStatus"], data.refreshStatus);
  }, [data?.refreshStatus, qc]);

  // Keep the active tab in sync with the URL hash (e.g. browser back/forward).
  useEffect(() => {
    const onHashChange = () => setActive(readHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const tabs = data?.tabs ?? [];
  const names = tabs.map((t) => t.name);
  // The hash holds the tab name. Fall back to the first tab if it no longer exists.
  const current = active && names.includes(active) ? active : (names[0] ?? null);

  return (
    <AppShell header={{ height: 56 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group justify="flex-start" gap="xs" h="100%">
            <Image h="100%" w="auto" fit="contain" src="favicon.svg" />
            <Title order={1}>Seleya</Title>
          </Group>
          <RefreshControls
            reloadWhenReady={reloadWhenReady}
            onReloadWhenReadyChange={setReloadWhenReady}
          />
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        {isLoading ? (
          <Center p="xl">
            <Loader />
          </Center>
        ) : error ? (
          <Alert color="red" title="Failed to load tabs">
            {String(error)}
          </Alert>
        ) : tabs.length === 0 ? (
          <Text c="dimmed">No tabs yet — a refresh may be in progress. This view updates when it finishes.</Text>
        ) : (
          // Each tab is a real link to its hash, so it can be opened in a new
          // browser tab. The hash is the source of truth: a plain click
          // navigates to it and the hashchange listener switches tabs. There is
          // no onChange, because Mantine also calls it on a modified click
          // (e.g. ctrl+click), which should not switch the current page's tab.
          <Tabs value={current} keepMounted={false}>
            <Tabs.List>
              {tabs.map((t) => (
                <Tabs.Tab
                  key={t.index}
                  value={t.name}
                  component="a"
                  renderRoot={(props) => <a {...props} href={`#${encodeURIComponent(t.name)}`} />}
                >
                  {t.name}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {tabs.map((t) => (
              <Tabs.Panel key={t.index} value={t.name} pt="md">
                <TabPanel index={t.index} />
              </Tabs.Panel>
            ))}
          </Tabs>
        )}
      </AppShell.Main>
    </AppShell>
  );
}
