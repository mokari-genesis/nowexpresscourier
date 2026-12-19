import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as pipelineRepoModule from '@/features/pipeline/api/pipelineRepo'

import { renderWithProviders } from '../../../../tests/helpers/renderWithProviders'
import { OpportunityCreatePage } from './OpportunityCreatePage'

const toast = vi.fn()
const navigate = vi.fn()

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
    useNavigate: () => navigate,
  }
})

describe('OpportunityCreatePage', () => {
  beforeEach(() => {
    toast.mockClear()
    navigate.mockClear()
    vi.spyOn(
      pipelineRepoModule.pipelineRepo,
      'createOpportunity'
    ).mockResolvedValue({
      id: 'opp-new',
      publicCode: 'OPP-2026-0011',
      title: 'Cuenta B2B zona industrial',
      companyName: 'Demo SA',
      contactName: 'Ana Demo',
      stage: 'nuevo',
      source: 'web',
      ownerName: 'Carlos Montero',
      estimatedValue: 1500,
      currency: 'USD',
      notes: [],
      linkedClient: null,
      lossReason: null,
      lastActivityAt: '2026-03-20T12:00:00Z',
      createdAt: '2026-03-20T12:00:00Z',
      updatedAt: '2026-03-20T12:00:00Z',
    })
  })

  it('shows validation errors when required fields are empty', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OpportunityCreatePage />, {
      initialRoute: '/app/pipeline/new',
    })

    await user.click(screen.getByRole('button', { name: /crear oportunidad/i }))

    expect(
      await screen.findByText(/el título es requerido/i)
    ).toBeInTheDocument()
    expect(screen.getByText(/la empresa es requerida/i)).toBeInTheDocument()
    expect(screen.getByText(/el contacto es requerido/i)).toBeInTheDocument()
    expect(
      pipelineRepoModule.pipelineRepo.createOpportunity
    ).not.toHaveBeenCalled()
  })

  it('creates an opportunity and navigates to detail', async () => {
    const user = userEvent.setup()

    renderWithProviders(<OpportunityCreatePage />, {
      initialRoute: '/app/pipeline/new',
    })

    await user.type(
      screen.getByLabelText(/título/i),
      'Cuenta B2B zona industrial'
    )
    await user.type(screen.getByLabelText(/empresa/i), 'Demo SA')
    await user.type(screen.getByLabelText(/contacto/i), 'Ana Demo')

    const valueInput = screen.getByLabelText(/valor estimado/i)
    await user.clear(valueInput)
    await user.type(valueInput, '1500')

    await user.click(screen.getByRole('button', { name: /crear oportunidad/i }))

    await waitFor(() => {
      expect(
        pipelineRepoModule.pipelineRepo.createOpportunity
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Cuenta B2B zona industrial',
          companyName: 'Demo SA',
          contactName: 'Ana Demo',
          estimatedValue: 1500,
          source: 'web',
          ownerName: 'Carlos Montero',
        })
      )
    })

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'OPP-2026-0011 registrada.',
      })
    )
    expect(navigate).toHaveBeenCalledWith('/app/pipeline/opp-new')
  })
})
