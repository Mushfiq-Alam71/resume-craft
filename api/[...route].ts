import { handle } from '@hono/vercel'
import { app } from '../server/app'

// Vercel catch-all function: every /api/* request lands here and Hono routes it.
export const config = { runtime: 'nodejs' }

export default handle(app)
