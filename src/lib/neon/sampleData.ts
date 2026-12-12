/**
 * Sample data behind "Demo logins" on localhost. Lives in memory, never reaches the database.
 */

// Helper to check if cookies are available (client vs server)
function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop()?.split(';').shift() || null
  return null
}

function setCookie(name: string, value: string, days = 7) {
  if (typeof document === 'undefined') return
  const d = new Date()
  d.setTime(d.getTime() + (days * 24 * 60 * 60 * 1000))
  const expires = `expires=${d.toUTCString()}`
  document.cookie = `${name}=${value};${expires};path=/`
}

// Global mock state persistence
const GLOBAL_KEY = '__NOVA_SAMPLE_DB__'

const defaultDB = {
  user_roles: [
    { id: 'role-student', name: 'student', permissions_level: 1 },
    { id: 'role-volunteer', name: 'volunteer', permissions_level: 2 },
    { id: 'role-oc', name: 'oc_team', permissions_level: 3 },
    { id: 'role-admin', name: 'admin', permissions_level: 4 },
    { id: 'role-super', name: 'super_admin', permissions_level: 5 }
  ],
  user_types: [
    { id: 'type-student', name: 'iimb_student', description: 'IIMB Student' },
    { id: 'type-faculty', name: 'iimb_faculty', description: 'IIMB Faculty' }
  ],
  users: [
    {
      id: 'mock-admin-id',
      full_name: 'Friend (demo admin)',
      email: 'admin@nova.test',
      phone: '+91 99999 99999',
      pincode: '560076',
      state: 'Karnataka',
      city: 'Bangalore',
      batch: '2026',
      zone: 'South',
      type_id: 'type-student',
      role_id: 'role-super',
      payment_status: 'approved',
      created_at: new Date().toISOString()
    },
    {
      id: 'mock-student-id',
      full_name: 'Friend (demo student)',
      email: 'student@nova.test',
      phone: '+91 88888 88888',
      pincode: '560076',
      state: 'Karnataka',
      city: 'Bangalore',
      batch: '2026',
      zone: 'South',
      type_id: 'type-student',
      role_id: 'role-student',
      payment_status: 'approved',
      created_at: new Date().toISOString()
    }
  ],
  categories: [] as any[],
  events: [] as any[],
  announcements: [] as any[],
  payment_submissions: [
    {
      id: 'pay-1',
      user_id: 'mock-student-id',
      utr_number: 'UTR123456789',
      screenshot_url: 'https://placeholder.svg',
      status: 'approved',
      admin_note: 'Validated',
      reviewed_by: 'mock-admin-id',
      created_at: '2026-05-24T13:00:00Z'
    }
  ],
  allowed_emails: [
    { id: '3', email: 'admin@nova.com', gmail: 'admin@nova.com' },
    { id: '4', email: 'student@nova.com', gmail: 'student@nova.com' },
  ],
  teams: [] as any[],
  team_members: [] as any[],
  registrations: [] as any[]
}

// In Next.js SSR, we want a mock DB that persists in memory or on the global object
if (!(globalThis as any)[GLOBAL_KEY]) {
  (globalThis as any)[GLOBAL_KEY] = JSON.parse(JSON.stringify(defaultDB))
}

const getMockDB = () => (globalThis as any)[GLOBAL_KEY] as typeof defaultDB
const resetMockDB = () => {
  (globalThis as any)[GLOBAL_KEY] = JSON.parse(JSON.stringify(defaultDB))
}

export function getMockUserAndRole(cookieStore?: any) {
  let role = 'logged_out'
  let paymentStatus = 'approved'

  if (cookieStore) {
    role = cookieStore.get('nova_mock_role')?.value || 'logged_out'
    paymentStatus = cookieStore.get('nova_mock_payment_status')?.value || 'approved'
  } else if (typeof document !== 'undefined') {
    role = getCookie('nova_mock_role') || 'logged_out'
    paymentStatus = getCookie('nova_mock_payment_status') || 'approved'
  }

  if (role === 'logged_out') {
    return { user: null, role: null, paymentStatus: null }
  }

  const db = getMockDB()
  const user = db.users.find(u => {
    if (role === 'super_admin' || role === 'admin') {
      return u.id === 'mock-admin-id'
    }
    return u.id === 'mock-student-id'
  }) || db.users[0]

  // Update dynamic values based on cookies
  if (user) {
    if (role === 'super_admin' || role === 'admin') {
      user.role_id = 'role-super'
    } else if (role === 'volunteer') {
      user.role_id = 'role-volunteer'
    } else if (role === 'oc_team') {
      user.role_id = 'role-oc'
    } else {
      user.role_id = 'role-student'
    }
    user.payment_status = paymentStatus
  }

  return { user, role, paymentStatus }
}

class MockQueryBuilder {
  private tableName: string
  private filteredData: any[]
  private write: (() => void) | null = null

  constructor(tableName: string, data: any[]) {
    this.tableName = tableName
    this.filteredData = [...data]
  }

  select(columns = '*') {
    // If selecting user_roles or user_types nested relation, resolve them
    if (columns.includes('user_roles') || columns.includes('user_types')) {
      const db = getMockDB()
      this.filteredData = this.filteredData.map(item => {
        const newItem = { ...item }
        if (item.role_id) {
          newItem.user_roles = db.user_roles.find(r => r.id === item.role_id) || null
        }
        if (item.type_id) {
          newItem.user_types = db.user_types.find(t => t.id === item.type_id) || null
        }
        return newItem
      })
    }
    return this
  }

  eq(column: string, value: any) {
    this.filteredData = this.filteredData.filter(item => item[column] === value)
    return this
  }

  // no-op for mock: enough for the allow-list check in the layouts
  any(_filters: unknown[]) {
    return this
  }

  ilike(column: string, pattern: string) {
    const regex = new RegExp(pattern.replace(/%/g, '.*'), 'i')
    this.filteredData = this.filteredData.filter(item => regex.test(String(item[column] ?? '')))
    return this
  }

  is(column: string, value: any) {
    if (value === null) {
      this.filteredData = this.filteredData.filter(item => item[column] == null)
    } else {
      this.filteredData = this.filteredData.filter(item => item[column] === value)
    }
    return this
  }

  not(column: string, operator: string, value: any) {
    if (operator === 'is') {
      this.filteredData = this.filteredData.filter(item => item[column] != null)
    }
    return this
  }

  match(query: Record<string, any>) {
    Object.entries(query).forEach(([col, val]) => {
      this.filteredData = this.filteredData.filter(item => item[col] === val)
    })
    return this
  }

  contains(column: string, _value: any) {
    // no-op for mock — return all
    return this
  }

  textSearch(column: string, query: string) {
    const q = query.toLowerCase()
    this.filteredData = this.filteredData.filter(item => String(item[column] ?? '').toLowerCase().includes(q))
    return this
  }

  range(from: number, to: number) {
    const total = this.filteredData.length
    this.filteredData = this.filteredData.slice(from, to + 1)
    // Attach count to the then resolver
    const sliced = this.filteredData
    return {
      then: (resolve: any) => resolve({ data: sliced, error: null, count: total }),
    }
  }

  neq(column: string, value: any) {
    this.filteredData = this.filteredData.filter(item => item[column] !== value)
    return this
  }

  in(column: string, values: any[]) {
    this.filteredData = this.filteredData.filter(item => values.includes(item[column]))
    return this
  }

  gte(column: string, value: any) {
    this.filteredData = this.filteredData.filter(item => item[column] >= value)
    return this
  }

  lte(column: string, value: any) {
    this.filteredData = this.filteredData.filter(item => item[column] <= value)
    return this
  }

  order(column: string, { ascending = true } = {}) {
    this.filteredData.sort((a, b) => {
      const valA = a[column]
      const valB = b[column]
      if (valA < valB) return ascending ? -1 : 1
      if (valA > valB) return ascending ? 1 : -1
      return 0
    })
    return this
  }

  limit(n: number) {
    this.filteredData = this.filteredData.slice(0, n)
    return this
  }

  single() {
    const data = this.filteredData[0] || null
    return {
      then: (resolve: any) => resolve({ data, error: data ? null : new Error('Not found') })
    }
  }

  maybeSingle() {
    const data = this.filteredData[0] || null
    return {
      then: (resolve: any) => resolve({ data, error: null })
    }
  }

  async insert(record: any) {
    const db = getMockDB()
    let table = (db as any)[this.tableName] as any[]
    if (!table) {
      table = []
      ;(db as any)[this.tableName] = table
    }
    const newRecord = {
      id: record.id || Math.random().toString(36).substr(2, 9),
      created_at: new Date().toISOString(),
      ...record
    }
    table.push(newRecord)
    this.filteredData = [newRecord]
    return this
  }

  async upsert(records: any, options?: any) {
    const db = getMockDB()
    let table = (db as any)[this.tableName] as any[]
    if (!table) {
      table = []
      ;(db as any)[this.tableName] = table
    }
    const items = Array.isArray(records) ? records : [records]
    const onConflict = options?.onConflict || 'id'

    for (const record of items) {
      const existingIndex = table.findIndex((t: any) => t[onConflict] === record[onConflict])
      if (existingIndex >= 0) {
        table[existingIndex] = { ...table[existingIndex], ...record }
      } else {
        const newRecord = {
          id: record.id || Math.random().toString(36).substr(2, 9),
          created_at: new Date().toISOString(),
          ...record
        }
        table.push(newRecord)
      }
    }
    this.filteredData = items
    return this
  }

  update(record: any) {
    this.write = () => {
      const table = ((getMockDB() as any)[this.tableName] || []) as any[]
      this.filteredData.forEach(item => {
        const found = table.find(t => t.id === item.id)
        if (found) Object.assign(found, record)
        Object.assign(item, record)
      })
    }
    return this
  }

  delete() {
    this.write = () => {
      const db = getMockDB() as any
      const ids = this.filteredData.map(item => item.id)
      db[this.tableName] = (db[this.tableName] || []).filter((item: any) => !ids.includes(item.id))
    }
    return this
  }

  then(onfulfilled: any, onrejected?: any) {
    this.write?.()
    this.write = null
    return Promise.resolve({ data: this.filteredData, error: null, count: this.filteredData.length }).then(onfulfilled, onrejected)
  }
}

export const sampleSignedIn = () => !['logged_out', null].includes(getCookie('nova_mock_role'))

/** Walks in as a sample admin or student. */
export const startSample = (role: 'super_admin' | 'student') => setCookie('nova_mock_role', role)

export function createSampleClient(cookieStore?: any) {
  return {
    auth: {
      getUser: async () => {
        const { user } = getMockUserAndRole(cookieStore)
        return { data: { user }, error: null }
      },
      signOut: async () => {
        if (typeof document !== 'undefined') {
          // Clear mock cookies by setting to logged_out
          setCookie('nova_mock_role', 'logged_out', 7)
          setCookie('nova_mock_payment_status', '', -1)
        }
        return { error: null }
      }
    },
    from: (tableName: string) => {
      const db = getMockDB()
      let data = db[tableName as keyof typeof db] || []
      // If querying users, apply current state from cookies
      if (tableName === 'users') {
        const { user } = getMockUserAndRole(cookieStore)
        data = db.users.map(u => {
          if (user && u.id === user.id) {
            return user
          }
          return u
        })
      }
      return new MockQueryBuilder(tableName, data)
    },
    storage: {
      from: (bucketName: string) => ({
        upload: async (path: string) => {
          return { data: { path }, error: null }
        },
        url: (path: string) => `/api/files/${bucketName}/${path}`
      })
    }
  }
}
