'use server'

import https from 'https'

export async function fetchPincodeInfo(pincode: string): Promise<{ success: boolean; city?: string; state?: string }> {
  if (!/^\d{6}$/.test(pincode)) return { success: false }
  return new Promise((resolve) => {
    https.get(`https://api.postalpincode.in/pincode/${pincode}`, { rejectUnauthorized: false }, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          if (json && json[0] && json[0].Status === 'Success' && json[0].PostOffice && json[0].PostOffice.length > 0) {
            const { District, State } = json[0].PostOffice[0]
            resolve({ success: true, city: District, state: State })
          } else {
            resolve({ success: false })
          }
        } catch (err) {
          console.error('Error parsing pincode JSON:', err)
          resolve({ success: false })
        }
      })
    }).on('error', (err) => {
      console.error('HTTPS Get Error:', err)
      resolve({ success: false })
    })
  })
}
