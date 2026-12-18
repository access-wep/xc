/** Pulls the amount and the sender wallet number out of a wallet SMS/notification. */
export function parseWalletMessage(text: string): { amount: number | null; sender: string | null } {
  const normalized = text.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  const numbers = normalized.match(/\d+(?:[.,]\d{1,2})?/g) || []

  const sender = normalized.match(/\b01\d{9}\b/)?.[0] || null
  const amountToken = numbers.find(token => {
    if (token.replace(/[.,]\d+$/, '').length > 7) return false // phone numbers and long references
    if (sender && token === sender) return false
    return true
  })

  const amount = amountToken ? Number(amountToken.replace(',', '.')) : null
  return { amount: amount && amount > 0 ? amount : null, sender }
}

/** Stable short fingerprint so the same notification posted twice is stored once. */
export async function walletFingerprint(parts: string[]): Promise<string> {
  const data = new TextEncoder().encode(parts.join('|'))
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40)
}
