import { useEffect, useRef, useState } from 'react'

import { X } from 'lucide-react'

import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

import { useClientSearchQuery } from '../api/usePipelineQueries'
import type { LinkedClient } from '../types'

interface ClientLinkFieldProps {
  value: LinkedClient | null
  required?: boolean
  error?: string
  onChange: (value: LinkedClient | null) => void
}

export function ClientLinkField({
  value,
  required,
  error,
  onChange,
}: ClientLinkFieldProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const searchQuery = useClientSearchQuery(query, open || query.length > 0)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>
        Cliente operativo
        {required ? <span className='text-destructive'> *</span> : null}
      </label>

      {value ? (
        <div className='flex items-center justify-between rounded-md border bg-slate-50 px-3 py-2'>
          <div>
            <p className='text-sm font-medium'>
              {value.clientId} · {value.clientName}
            </p>
            {value.contactName ? (
              <p className='text-muted-foreground text-xs'>
                {value.contactName}
              </p>
            ) : null}
          </div>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            aria-label='Quitar cliente'
            onClick={() => onChange(null)}>
            <X className='h-4 w-4' />
          </Button>
        </div>
      ) : (
        <div className='relative' ref={containerRef}>
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            placeholder='Buscar por código o nombre…'
          />
          {open ? (
            <div className='absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-md border bg-white shadow-md'>
              {searchQuery.isLoading || searchQuery.isFetching ? (
                <p className='text-muted-foreground px-3 py-2 text-sm'>
                  Buscando…
                </p>
              ) : (
                <>
                  {(searchQuery.data ?? []).map((client) => (
                    <button
                      key={client.clientId}
                      type='button'
                      className='flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-slate-50'
                      onClick={() => {
                        onChange(client)
                        setQuery('')
                        setOpen(false)
                      }}>
                      <span className='font-medium'>
                        {client.clientId} · {client.clientName}
                      </span>
                      {client.contactName ? (
                        <span className='text-muted-foreground text-xs'>
                          {client.contactName}
                        </span>
                      ) : null}
                    </button>
                  ))}
                  {(searchQuery.data ?? []).length === 0 ? (
                    <p className='text-muted-foreground px-3 py-2 text-sm'>
                      Sin resultados
                    </p>
                  ) : null}
                </>
              )}
            </div>
          ) : null}
        </div>
      )}

      {error ? <p className='text-destructive text-sm'>{error}</p> : null}
      <p className='text-muted-foreground text-xs'>
        Al marcar ganado se vincula (mock) con el maestro de clientes.
      </p>
    </div>
  )
}
