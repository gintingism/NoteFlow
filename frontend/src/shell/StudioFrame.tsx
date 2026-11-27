'use client';

import React from 'react';
import { WorkspaceHeader } from './WorkspaceHeader';

/**
 * Primary studio workspace column offset by the live sidebar width (`--rail`).
 * Hosts the sticky editorial WorkspaceHeader above the active page viewport.
 */
const MainContent: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <main
    className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-canvas"
    style={{ marginLeft: 'var(--rail)' }}
  >
    <WorkspaceHeader />
    <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
  </main>
);

export default MainContent;
