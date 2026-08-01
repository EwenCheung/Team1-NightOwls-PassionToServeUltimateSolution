import { describe, expect, it, vi } from 'vitest'

const get = vi.fn()
vi.mock('@/utils/api', () => ({ apiClient: { get } }))

const deferred = () => {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useAuth request ordering', () => {
  it('does not let a stale pre-login check overwrite a successful refresh', async () => {
    const storage = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    })
    const staleCheck = deferred()
    const signedInCheck = deferred()
    get
      .mockReturnValueOnce(staleCheck.promise)
      .mockReturnValueOnce(signedInCheck.promise)

    const { useAuth } = await import('./useAuth.js')
    const auth = useAuth()
    const staleResult = auth.loadOnce().catch((error) => error)
    const refreshResult = auth.refresh()

    signedInCheck.resolve({ type: 'beneficiary', beneficiary_id: 7, name: 'Member' })
    await refreshResult
    staleCheck.reject(Object.assign(new Error('Unauthorized'), { code: 401 }))
    await staleResult

    expect(auth.user.value).toMatchObject({
      role: 'beneficiary',
      beneficiary_id: 7,
    })
    expect(await auth.loadOnce()).toBe(auth.user.value)
    expect(get).toHaveBeenCalledTimes(2)
  })
})
