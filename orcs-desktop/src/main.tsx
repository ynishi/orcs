import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { theme } from './theme';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { SessionProvider } from './context/SessionContext';
import { TabProvider } from './context/TabContext';
import { AIProvider, GeminiProvider } from './ai';
import { LauncherApp } from './components/launcher/LauncherApp';

// Check if this is the launcher window
const isLauncherWindow = window.location.pathname === '/launcher';

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <MantineProvider theme={theme}>
      {isLauncherWindow ? (
        <LauncherApp />
      ) : (
        <>
          <Notifications position="top-right" />
          <AIProvider provider={new GeminiProvider()}>
            <WorkspaceProvider>
              <SessionProvider>
                <TabProvider>
                  <App />
                </TabProvider>
              </SessionProvider>
            </WorkspaceProvider>
          </AIProvider>
        </>
      )}
    </MantineProvider>
  </React.StrictMode>,
);
