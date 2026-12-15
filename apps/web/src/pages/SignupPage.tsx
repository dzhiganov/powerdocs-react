import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PrimaryButton from '../components/PrimaryButton'
import { useAppDispatch, useAppSelector } from '../store'
import { clearAuthError, signup } from '../store/authSlice'

export default function SignupPage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const error = useAppSelector((s) => s.auth.error)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const result = await dispatch(signup({ name, email, password }))
    if (signup.fulfilled.match(result)) navigate('/')
  }

  return (
    <div className="mx-auto mt-24 w-full max-w-sm rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-semibold text-gray-900">Create your account</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900"
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900"
          required
        />
        <input
          type="password"
          placeholder="Password (8+ characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900"
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <PrimaryButton type="submit" className="w-full">
          Sign up
        </PrimaryButton>
      </form>
      <p className="mt-4 text-sm text-gray-600">
        Already have an account?{' '}
        <Link to="/login" className="text-blue-600 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  )
}
