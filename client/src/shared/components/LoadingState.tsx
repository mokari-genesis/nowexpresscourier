import { cn } from '@/shared/utils/cn'

interface LoadingStateProps {
  message?: string
  className?: string
}

export function LoadingState({
  message = 'Loading…',
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 py-12',
        className
      )}>
      <div
        className='border-primary h-8 w-8 animate-spin rounded-full border-2 border-t-transparent'
        aria-hidden
      />
      <p className='text-muted-foreground text-sm'>{message}</p>
    </div>
  )
}
