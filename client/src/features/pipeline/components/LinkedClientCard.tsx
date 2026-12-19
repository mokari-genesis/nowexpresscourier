import { Building2 } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'

import type { LinkedClient } from '../types'

interface LinkedClientCardProps {
  linkedClient: LinkedClient | null
}

export function LinkedClientCard({ linkedClient }: LinkedClientCardProps) {
  return (
    <Card className='shadow-none'>
      <CardHeader className='pb-3'>
        <CardTitle className='flex items-center gap-2 text-base'>
          <Building2 className='h-4 w-4' />
          Cliente vinculado
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-2 text-sm'>
        {!linkedClient ? (
          <p className='text-muted-foreground'>
            Sin cliente operativo. Aparece al marcar ganado.
          </p>
        ) : (
          <>
            <p className='font-mono text-sm font-semibold'>
              {linkedClient.clientId}
            </p>
            <p>{linkedClient.clientName}</p>
            {linkedClient.contactName ? (
              <p className='text-muted-foreground'>
                {linkedClient.contactName}
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}
