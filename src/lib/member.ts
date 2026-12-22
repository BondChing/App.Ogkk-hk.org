import { initializeApp, getApps } from 'firebase/app'
import { collection, getDocs, getFirestore } from 'firebase/firestore'

/** Same public Firebase web config as 道場錄 SPA. */
const firebaseConfig = {
            apiKey: "AIzaSyC6hurGB2GU-FolZKJ6EXDxCu6jOAeuhCE",
            authDomain: "dojo-app-816e4.firebaseapp.com",
            databaseURL: "https://dojo-app-816e4-default-rtdb.asia-southeast1.firebasedatabase.app",
            projectId: "dojo-app-816e4",
            storageBucket: "dojo-app-816e4.firebasestorage.app",
            messagingSenderId: "744079980760",
            appId: "1:744079980760:web:7522851181f1b79269ffad",
            measurementId: "G-8BHCP7YEYP"
        }

export type ConfirmedMember = {
  id: string
  name: string
  rank?: string
  role?: string
}

export function getDb() {
  const app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig)
  return getFirestore(app)
}

export async function loadConfirmedMembers(): Promise<ConfirmedMember[]> {
  try {
    const snap = await getDocs(collection(getDb(), 'members'))
    const list: ConfirmedMember[] = []
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>
      if (data.status === 'pending') return
      const name = String(data.name || '').trim()
      if (!name) return
      list.push({
        id: docSnap.id,
        name,
        rank: data.rank ? String(data.rank) : undefined,
        role: data.role ? String(data.role) : undefined,
      })
    })
    list.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'))
    return list
  } catch (err) {
    console.warn('loadConfirmedMembers failed', err)
    return []
  }
}

export function getBoundMemberId(): string | null {
  try {
    return localStorage.getItem('eishinkan.memberId')
  } catch {
    return null
  }
}

export function bindMember(memberId: string | null, displayName: string) {
  try {
    if (memberId) localStorage.setItem('eishinkan.memberId', memberId)
    else localStorage.removeItem('eishinkan.memberId')
    localStorage.setItem('eishinkan.displayName', displayName)
  } catch {
    /* ignore */
  }
}

export function isGuestPlayer(displayName: string, memberId = getBoundMemberId()): boolean {
  return !memberId || displayName.trim() === ''
}

export function displayPlayerName(raw: string): string {
  const name = raw.trim()
  return name.length > 0 ? name.slice(0, 12) : '訪客'
}
