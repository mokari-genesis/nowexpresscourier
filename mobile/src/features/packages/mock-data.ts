import type { Carrier, Customer, LabelExtraction, PackageRecord } from './types'

interface MockManifest {
  id: string
  code: string
  route: string
  detail: string
  /** Packages already in the manifest that are not part of the recent list. */
  baseCount: number
}

export const mockManifests: MockManifest[] = [
  {
    id: 'A',
    code: 'MAN-1105-A',
    route: 'Aéreo',
    detail: 'Sale hoy 6:30 p. m.',
    baseCount: 39,
  },
  {
    id: 'B',
    code: 'MAN-1105-B',
    route: 'Marítimo',
    detail: 'Cierra el lunes 9 nov.',
    baseCount: 127,
  },
  {
    id: 'C',
    code: 'MAN-1106-A',
    route: 'Aéreo',
    detail: 'Sale mañana 6:30 p. m.',
    baseCount: 0,
  },
  ...Array.from({ length: 17 }, (_, index): MockManifest => {
    const day = 7 + Math.floor(index / 3)
    const letter = String.fromCharCode(65 + (index % 3))
    const maritime = index % 3 === 2
    const destination = ['Guatemala', 'El Salvador', 'Honduras', 'Costa Rica'][index % 4]
    return {
      id: `M${index + 1}`,
      code: `MAN-11${String(day).padStart(2, '0')}-${letter}`,
      route: maritime ? 'Marítimo' : 'Aéreo',
      detail: maritime
        ? `${destination} · Cierra el ${day + 4} nov.`
        : `${destination} · Sale el ${day} nov. 6:30 p. m.`,
      baseCount: (index * 37) % 140,
    }
  }),
]

export const mockTodayBaseCount = 30

function todayAt(hours: number, minutes: number) {
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return date.toISOString()
}

const seed: [string, Carrier, string, string, string, number, number, string][] = [
  ['TBA312845670021', 'AMZ', 'María José Castillo', 'PNE-04821', '3.4', 10, 42, 'A'],
  ['1Z8V47E20398541276', 'UPS', 'Luis Fernando Ajú', 'PNE-01377', '12.8', 10, 37, 'A'],
  [
    '9400111899223047561283',
    'USPS',
    'Andrea Pérez Monterroso',
    'PNE-06590',
    '0.9',
    10,
    31,
    'A',
  ],
  ['773920164580', 'FDX', 'Carlos Estrada Ruiz', 'PNE-02214', '5.6', 10, 24, 'A'],
  ['TBA312840019873', 'AMZ', 'Gabriela Ixcot', 'PNE-07102', '2.1', 10, 18, 'A'],
  ['1Z8V47E20391177054', 'UPS', 'Diego Armando Sic', 'PNE-05960', '7.3', 10, 11, 'A'],
  ['TBA312838760412', 'AMZ', 'Lucía Fernanda Coyoy', 'PNE-03388', '1.6', 10, 5, 'A'],
  ['1Z4R85F10311240968', 'UPS', 'Héctor Samayoa', 'PNE-00942', '22.4', 9, 58, 'B'],
]

export function createSeedPackages(): PackageRecord[] {
  return seed.map(
    ([tracking, carrier, customer, locker, weightLb, h, m, manifestId]) => ({
      id: tracking,
      manifestId,
      tracking,
      carrier,
      customer,
      locker,
      weightLb,
      description: 'Mercadería general',
      notes: '',
      labelPhotoUri: null,
      scalePhotoUri: null,
      contentsPhotoUri: null,
      registeredAt: todayAt(h, m),
    })
  )
}

export const mockExtractions: LabelExtraction[] = [
  {
    fields: {
      tracking: 'TBA313002846517',
      weight: '4.2',
      description: '',
      notes: '',
      customer: 'Sofía Alejandra Rivas',
      locker: 'PNE-05318',
    },
    carrier: 'AMZ',
    carrierLabel: 'AMAZON LOGISTICS',
    labelName: 'SOFIA A. RIVAS',
    warnings: {},
    lockerOwner: 'Sofía Alejandra Rivas',
  },
  {
    fields: {
      tracking: '1Z6Y2W940364518920',
      weight: '9.7',
      description: '',
      notes: '',
      customer: 'José Rodrigo Tzul',
      locker: 'PNE-03046',
    },
    carrier: 'UPS',
    carrierLabel: 'UPS GROUND',
    labelName: 'JOSE R. TZUL',
    warnings: {},
    lockerOwner: 'José Rodrigo Tzul',
  },
  {
    fields: {
      tracking: '9405511899561234780063',
      weight: '1.3',
      description: '',
      notes: '',
      customer: 'Paola Méndez de León',
      locker: 'PNE-08127',
    },
    carrier: 'USPS',
    carrierLabel: 'USPS PRIORITY MAIL',
    labelName: 'PAOLA MENDEZ DE LEON',
    warnings: {},
    lockerOwner: 'Paola Méndez de León',
  },
]

const customerSeed: [string, string, string][] = [
  ['Sofía Alejandra Rivas', 'PNE-05318', 'Guatemala'],
  ['Sofía Rivas Monzón', 'PNE-05902', 'Guatemala'],
  ['José Rodrigo Tzul', 'PNE-03046', 'Guatemala'],
  ['José Roberto Tzul Ajú', 'PNE-03417', 'Guatemala'],
  ['Paola Méndez de León', 'PNE-08127', 'El Salvador'],
  ['María José Castillo', 'PNE-04821', 'Guatemala'],
  ['Luis Fernando Ajú', 'PNE-01377', 'Honduras'],
  ['Andrea Pérez Monterroso', 'PNE-06590', 'Guatemala'],
  ['Carlos Estrada Ruiz', 'PNE-02214', 'Costa Rica'],
  ['Gabriela Ixcot', 'PNE-07102', 'Guatemala'],
  ['Diego Armando Sic', 'PNE-05960', 'El Salvador'],
  ['Lucía Fernanda Coyoy', 'PNE-03388', 'Guatemala'],
  ['Héctor Samayoa', 'PNE-00942', 'Honduras'],
  ['Ana Lucía Barrios', 'PNE-04410', 'Guatemala'],
  ['Fernando Chávez Pineda', 'PNE-06021', 'Honduras'],
  ['Karla Alvarado', 'PNE-07755', 'Costa Rica'],
  ['Mario René Cifuentes', 'PNE-01908', 'Guatemala'],
  ['Daniela Orellana', 'PNE-08840', 'El Salvador'],
]

export const mockCustomers: Customer[] = customerSeed.map(([name, locker, country]) => ({
  id: locker,
  name,
  locker,
  country,
}))
