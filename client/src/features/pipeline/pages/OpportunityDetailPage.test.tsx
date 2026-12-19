import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as pipelineRepoModule from '@/features/pipeline/api/pipelineRepo'

import { renderWithProviders } from '../../../../tests/helpers/renderWithProviders'
import { OpportunityDetailPage } from './OpportunityDetailPage'

const toast = vi.fn()

vi.mock('@/shared/hooks/use-toast', () => ({
  useToast: () => ({ toast }),
}))

vi.mock('@/features/auth/context/AuthContext', () => ({
  useAuth: vi.fn(() => ({
    user: { id: '1', email: 'u@x.com', role: 'USER' },
    role: 'USER',
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
  })),
  AuthProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}))

vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useParams: () => ({ id: 'opp-001' }),
  }
})

const openOpportunity = {
  id: 'opp-001',
  publicCode: 'OPP-2026-0001',
  title: 'Cuenta courier B2B San José',
  companyName: 'Norte Distribuciones',
  contactName: 'Paula Jiménez',
  email: 'paula@nortedist.cr',
  stage: 'nuevo' as const,
  source: 'web' as const,
  ownerName: 'Carlos Montero',
  estimatedValue: 1200,
  currency: 'USD' as const,
  notes: [],
  linkedClient: null,
  lossReason: null,
  lastActivityAt: '2026-03-19T10:00:00Z',
  createdAt: '2026-03-19T10:00:00Z',
  updatedAt: '2026-03-19T10:00:00Z',
}

describe('OpportunityDetailPage', () => {
  beforeEach(() => {
    toast.mockClear()
    vi.spyOn(
      pipelineRepoModule.pipelineRepo,
      'getOpportunity'
    ).mockResolvedValue(openOpportunity)
  })

  it('advances stage with Mover a Contacto', async () => {
    const user = userEvent.setup()
    vi.spyOn(pipelineRepoModule.pipelineRepo, 'moveStage').mockResolvedValue({
      ...openOpportunity,
      stage: 'contacto',
    })

    renderWithProviders(<OpportunityDetailPage />, {
      initialRoute: '/app/pipeline/opp-001',
    })

    await screen.findByText('Cuenta courier B2B San José')
    await user.click(screen.getByRole('button', { name: /mover a contacto/i }))

    await waitFor(() => {
      expect(pipelineRepoModule.pipelineRepo.moveStage).toHaveBeenCalledWith(
        'opp-001',
        { stage: 'contacto' }
      )
    })

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Movida a Contacto.',
      })
    )
  })

  it('requires loss reason when marking perdido', async () => {
    const user = userEvent.setup()
    vi.spyOn(pipelineRepoModule.pipelineRepo, 'moveStage').mockResolvedValue({
      ...openOpportunity,
      stage: 'perdido',
      lossReason: 'Sin respuesta',
    })

    renderWithProviders(<OpportunityDetailPage />, {
      initialRoute: '/app/pipeline/opp-001',
    })

    await screen.findByText('Cuenta courier B2B San José')
    await user.click(screen.getByRole('button', { name: /marcar perdido/i }))
    await user.type(
      screen.getByPlaceholderText(/precio, eligió otro courier/i),
      'Sin respuesta'
    )
    await user.click(screen.getByRole('button', { name: /confirmar perdido/i }))

    await waitFor(() => {
      expect(pipelineRepoModule.pipelineRepo.moveStage).toHaveBeenCalledWith(
        'opp-001',
        expect.objectContaining({
          stage: 'perdido',
          lossReason: 'Sin respuesta',
        })
      )
    })
  })

  it('marks ganado after linking a client', async () => {
    const user = userEvent.setup()
    const linkedClient = {
      clientId: 'C-10482',
      clientName: 'Acme Corp Logistics',
      contactName: 'María Soto',
    }

    vi.spyOn(
      pipelineRepoModule.pipelineRepo,
      'searchClients'
    ).mockResolvedValue([linkedClient])
    vi.spyOn(pipelineRepoModule.pipelineRepo, 'moveStage').mockResolvedValue({
      ...openOpportunity,
      stage: 'ganado',
      linkedClient,
    })

    renderWithProviders(<OpportunityDetailPage />, {
      initialRoute: '/app/pipeline/opp-001',
    })

    await screen.findByText('Cuenta courier B2B San José')
    await user.click(screen.getByRole('button', { name: /marcar ganado/i }))

    const searchInput = screen.getByPlaceholderText(
      /buscar por código o nombre/i
    )
    await user.click(searchInput)
    await user.click(
      await screen.findByRole('button', {
        name: /c-10482 · acme corp logistics/i,
      })
    )
    await user.click(screen.getByRole('button', { name: /confirmar ganado/i }))

    await waitFor(() => {
      expect(pipelineRepoModule.pipelineRepo.moveStage).toHaveBeenCalledWith(
        'opp-001',
        expect.objectContaining({
          stage: 'ganado',
          linkedClient,
        })
      )
    })

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Movida a Ganado.',
      })
    )
  })
})
