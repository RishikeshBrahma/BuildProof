import { useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { Workbench } from '../features/workbench/Workbench'
import type { WorkbenchMode } from '../features/workbench/types'

export function App() {
  const [mode, setMode] = useState<WorkbenchMode>('intake')

  return (
    <AppShell mode={mode}>
      <Workbench onModeChange={setMode} />
    </AppShell>
  )
}
