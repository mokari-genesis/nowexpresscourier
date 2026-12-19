import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as pipelineRepoModule from '@/features/pipeline/api/pipelineRepo'

import { renderWithProviders } from '../../../../tests/helpers/renderWithProviders'
import { PipelineBoardPage } from './PipelineBoardPage'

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

const sampleOpportunity = {
  id: 'opp-001',
  publicCode: 'OPP-2026-0001',
  title: 'Cuenta courier B2B San José',
  companyName: 'Norte Distribuciones',
  contactName: 'Paula Jiménez',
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

describe('PipelineBoardPage', () => {
  beforeEach(() => {
    vi.spyOn(
      pipelineRepoModule.pipelineRepo,
      'listOpportunities'
    ).mockResolvedValue([sampleOpportunity])

    vi.spyOn(pipelineRepoModule.pipelineRepo, 'getKpis').mockResolvedValue({
      openCount: 4,
      wonCount: 2,
      lostCount: 1,
      conversionRateLabel: '67%',
      nuevos: 2,
      retenidos: 2,
      perdidos: 1,
      pipelineValue: 5000,
    })
  })

  it('renders board cards and filters by search', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PipelineBoardPage />, {
      initialRoute: '/app/pipeline',
    })

    await screen.findByText('Cuenta courier B2B San José')
    expect(
      screen.getByRole('link', { name: /cuenta courier b2b san josé/i })
    ).toHaveAttribute('href', '/app/pipeline/opp-001')
    expect(screen.getByText('Conversión')).toBeInTheDocument()
    expect(screen.getByText(/valor abierto \$/i)).toBeInTheDocument()
    expect(screen.getByText(/inactivos 90d/i)).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText(
      /buscar por código, título o empresa/i
    )
    await user.type(searchInput, 'Norte')

    expect(
      pipelineRepoModule.pipelineRepo.listOpportunities
    ).toHaveBeenCalledWith(expect.objectContaining({ search: 'Norte' }))
  })
})
