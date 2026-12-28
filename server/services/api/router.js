import healthRouter from './routes/index.js'
import reportsRouter from './routes/reports.js'
import usersRouter from './routes/users.js'

export const router = () => {
  const routes = [
    {
      proxy: 'api',
      routes: [...healthRouter, ...reportsRouter, ...usersRouter],
    },
  ]

  return routes
}
