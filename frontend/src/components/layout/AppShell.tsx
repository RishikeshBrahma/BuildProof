import type { ReactNode } from 'react'
import { Badge } from '../ui/Badge'
import { Icon } from '../ui/Icon'
import type { WorkbenchMode } from '../../features/workbench/types'

export function AppShell({ children, mode }: { children: ReactNode; mode: WorkbenchMode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="app-shell">
        <aside className="sidebar" aria-label="Workspace sidebar">
          <a className="brand" href="#workbench" aria-label="BuildProof workbench">
            <span className="brand__mark"><Icon name="brand" /></span>
            <span className="brand__name">BuildProof<span className="brand__caption">Research. Decide. Build.</span></span>
          </a>

          <nav className="workspace-nav" aria-label="Workspace">
            <p className="nav-label">Workspace</p>
            <a className="nav-link nav-link--current" href="#workbench" aria-current="page">
              <Icon name="grid" /><span>Workbench</span><span className="nav-link__dot" />
            </a>
            <a className="nav-link" href="#saved-briefs">
              <Icon name="bookmark" /><span>Saved briefs</span>
            </a>
          </nav>

          <nav className="section-nav" aria-label="On this page">
            <p className="nav-label">On this page</p>
            <a className="nav-link" href="#decision-context"><Icon name="compass" /><span>Decision context</span></a>
            <a className="nav-link" href="#evidence"><Icon name="layers" /><span>Evidence space</span></a>
            <a className="nav-link" href="#decision-brief"><Icon name="file" /><span>Decision brief</span></a>
          </nav>

          <div className="sidebar__bottom">
            <div className="sidebar-note">
              <span className="sidebar-note__symbol" aria-hidden="true">[ b. ]</span>
              <p>Big ideas.<br /><strong>Real-world constraints.</strong></p>
              <span>A clearer next step for your student AI project.</span>
            </div>
            <a className="nav-link guide-link" href="#how-it-works"><Icon name="info" /><span>How it works</span><Icon name="arrowUp" /></a>
            <div className="sidebar__footer"><span>BuildProof</span><span className="mono">UI / 0.1</span></div>
          </div>
        </aside>

        <div className="workspace">
          <header className="topbar">
            <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" /><span>Research workbench</span></div>
            <div className="topbar__status">
              <Badge tone={mode === 'demo' ? 'amber' : 'cyan'}>
                {mode === 'live' ? 'Live research' : mode === 'demo' ? 'Local demo' : 'Ready'}
              </Badge>
              <span className="guest-label">Guest workspace</span>
            </div>
          </header>
          <main id="main-content" tabIndex={-1}>{children}</main>
        </div>
      </div>
    </>
  )
}
