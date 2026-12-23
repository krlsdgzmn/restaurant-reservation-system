import { useEffect, useState, type FormEvent } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  ShieldPlus,
  UtensilsCrossed,
} from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import { AppCheckbox } from '../../components/ui/Checkbox'
import { useAdminSession } from '../../lib/adminSession'
import { parseAppError } from '../../lib/errors'

export const Route = createFileRoute('/admin/login')({
  component: AdminLoginPage,
})

function AdminLoginPage() {
  const navigate = useNavigate()
  const { user, isLoading, setSessionToken } = useAdminSession()
  const hasAnyStaff = useQuery(api.auth.hasAnyStaffUser)
  const loginMutation = useMutation(api.auth.login)
  const setupInitialAdmin = useMutation(api.auth.setupInitialAdmin)
  const seedRestaurant = useMutation(api.seed.seedInitialRestaurantData)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [seedSampleTables, setSeedSampleTables] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoading && user) {
      void navigate({ to: '/admin' })
    }
  }, [isLoading, user, navigate])

  const isInitialSetup = hasAnyStaff === false

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (isInitialSetup) {
        const res = await setupInitialAdmin({
          name,
          email,
          password,
        })
        if (seedSampleTables) {
          await seedRestaurant({ sessionToken: res.sessionToken })
        }
        setSessionToken(res.sessionToken)
        await navigate({ to: '/admin' })
      } else {
        const res = await loginMutation({ email, password })
        if (!res.ok) {
          setError(res.message)
          return
        }
        setSessionToken(res.sessionToken)
        await navigate({ to: '/admin' })
      }
    } catch (err) {
      setError(parseAppError(err).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 transition-colors hover:text-[#e7c57c]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Guest Reservations
        </Link>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161412] shadow-[0_24px_80px_rgba(0,0,0,0.7)]">
          <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#d4a853]/70 to-transparent" />
          <div className="p-8">
            <div className="mb-7 flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d4a853]/40 bg-[#d4a853]/12 text-[#e7c57c]">
                {isInitialSetup ? (
                  <ShieldPlus className="h-5 w-5" />
                ) : (
                  <UtensilsCrossed className="h-5 w-5" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-[#f5f0e8]">
                  {isInitialSetup ? 'Initial Admin Setup' : 'Staff Sign In'}
                </h1>
                <p className="text-xs text-stone-400">
                  {isInitialSetup
                    ? 'Create the first administrator account for your restaurant.'
                    : 'Authorized restaurant personnel only.'}
                </p>
              </div>
            </div>

            {hasAnyStaff === undefined ? (
              <div className="flex items-center justify-center py-10 text-sm text-stone-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#d4a853]" />
                Checking restaurant configuration...
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{error}</span>
                  </div>
                )}

                {isInitialSetup && (
                  <div>
                    <label
                      htmlFor="admin-name"
                      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
                    >
                      Full Name
                    </label>
                    <input
                      id="admin-name"
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-white/10 bg-[#1c1916] px-3.5 py-2.5 text-sm text-[#f5f0e8] placeholder:text-stone-500 focus:border-[#d4a853]/80 focus:outline-none focus:ring-2 focus:ring-[#d4a853]/25"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
                  >
                    Staff Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full rounded-xl border border-white/10 bg-[#1c1916] px-3.5 py-2.5 text-sm text-[#f5f0e8] placeholder:text-stone-500 focus:border-[#d4a853]/80 focus:outline-none focus:ring-2 focus:ring-[#d4a853]/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
                  >
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={
                      isInitialSetup ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-[#1c1916] px-3.5 py-2.5 text-sm text-[#f5f0e8] placeholder:text-stone-500 focus:border-[#d4a853]/80 focus:outline-none focus:ring-2 focus:ring-[#d4a853]/25"
                  />
                  {isInitialSetup && (
                    <p className="mt-1.5 text-xs text-stone-500">
                      Minimum 8 characters. Public setup locks automatically
                      once created.
                    </p>
                  )}
                </div>

                {isInitialSetup && (
                  <div className="rounded-xl border border-white/8 bg-black/25 p-3.5">
                    <AppCheckbox
                      id="seed-starter-tables"
                      checked={seedSampleTables}
                      onCheckedChange={setSeedSampleTables}
                      className="text-xs text-stone-300"
                    >
                      <strong className="font-semibold text-[#f5f0e8]">
                        Load starter 3D floor plan (11 tables)
                      </strong>{' '}
                      across Window, Main Dining, Patio, and Private zones.
                    </AppCheckbox>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4a853] px-4 py-3 text-sm font-semibold text-[#141210] shadow-[0_8px_24px_rgba(212,168,83,0.22)] transition-colors hover:bg-[#e7c57c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {isInitialSetup ? 'Creating Account...' : 'Signing In...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>
                        {isInitialSetup ? 'Create Admin & Continue' : 'Sign In'}
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
