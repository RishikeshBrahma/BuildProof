import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Panel } from '../../components/ui/Panel'
import { loadLibrary, updateLibrary } from './storage'
import type { DemoBrief, SavedBrief } from './types'

export function useBriefLibrary() {
  const [library, setLibrary] = useState(loadLibrary)
  const [failure, setFailure] = useState<'save' | 'delete' | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    function refresh() {
      setLibrary(loadLibrary())
      setNotice('')
      setFailure(null)
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  function change(request: Parameters<typeof updateLibrary>[0]) {
    setNotice('')
    try {
      setLibrary(updateLibrary(request))
      setFailure(null)
      if ('remove' in request) setNotice('Brief deleted from this browser.')
      return true
    } catch {
      setFailure('save' in request ? 'save' : 'delete')
      return false
    }
  }

  return {
    ...library, notice,
    saveError: failure === 'save' ? 'Could not save this brief. Check storage permissions and available space.' : '',
    deleteError: failure === 'delete' ? 'Could not delete this brief. Check browser storage permissions.' : '',
    save: (brief: DemoBrief) => change({ save: { brief, savedAt: Date.now() } }),
    remove: (id: string) => change({ remove: id }),
    clearMessages() {
      setFailure(null)
      setNotice('')
    },
  }
}

type Props = {
  entries: SavedBrief[]
  message: string
  error: string
  onOpen: (brief: DemoBrief) => void
  onRemove: (id: string) => boolean
}

export function SavedBriefs({ entries, message, error, onOpen, onRemove }: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null)

  function remove(id: string) {
    if (confirmId !== id) {
      setConfirmId(id)
    } else if (onRemove(id)) {
      setConfirmId(null)
      document.getElementById('saved-briefs')?.focus()
    }
  }

  return (
    <Panel id="saved-briefs" title="Saved briefs" eyebrow="In this browser"
      accessory={<Badge icon="bookmark">Demo data</Badge>} className="saved-briefs">
      <p role="status" className="library-message">{message}</p>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {entries.length === 0
        ? <p className="panel-caption">No saved briefs to show. Open a demo brief and choose “Save brief” to keep a copy here.</p>
        : <ul>
            {entries.map(({ brief, savedAt }) => {
              const confirming = confirmId === brief.brief_id
              return (
                <li key={brief.brief_id}>
                  <div>
                    <h3>{brief.title}</h3>
                    <p>Illustrative demo data · Saved {new Date(savedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="saved-actions">
                    <button type="button" className="button button--secondary"
                      aria-label={`Load demo brief: ${brief.title}`}
                      onClick={() => { setConfirmId(null); onOpen(brief) }}>Load demo brief</button>
                    <button type="button" className="text-action delete-action"
                      aria-label={`${confirming ? 'Confirm delete' : 'Delete'} ${brief.title}`}
                      onClick={() => remove(brief.brief_id)}>
                      {confirming ? 'Confirm delete' : 'Delete'}
                    </button>
                    {confirming && <button type="button" className="text-action" onClick={() => setConfirmId(null)}>Cancel</button>}
                  </div>
                </li>
              )
            })}
          </ul>}
    </Panel>
  )
}
