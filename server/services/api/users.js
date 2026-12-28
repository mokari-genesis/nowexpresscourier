const warehouseByRole = {
  warehousemiami: 'Bodega Miami',
}

export const me = async ({ request }) => {
  const { user } = request
  return {
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
    clientId: user.clientId,
    warehouse: warehouseByRole[user.role] ?? null,
    phone: user.phone,
    mainAddress: user.mainAddress,
    nit: user.nit,
  }
}
