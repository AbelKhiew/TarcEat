'use client';

import { useRef, type ReactNode } from 'react';

export default function NavigationSidebar({ children }: { children: ReactNode }) {
  const sidebar = useRef<HTMLDialogElement>(null);

  return (
    <>
      <header className="tarceat-header">
        <button type="button" className="sidebar-toggle" aria-label="Open navigation" aria-haspopup="dialog"
          onClick={() => sidebar.current?.showModal()}>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
        <span className="tarceat-header-title">TarcEAT</span>
      </header>
      <dialog ref={sidebar} className="navigation-sidebar" aria-label="Navigation"
        onClick={event => {
          const target = event.target;
          if (target === event.currentTarget || (target instanceof Element && target.closest('a'))) {
            sidebar.current?.close();
          }
        }}>
        <div className="sidebar-content">
          <button type="button" className="sidebar-close" aria-label="Close navigation"
            onClick={() => sidebar.current?.close()}>×</button>
          {children}
        </div>
      </dialog>
    </>
  );
}
