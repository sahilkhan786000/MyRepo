// app/instruments/page.tsx
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'

export default async function Instruments() {
  const supabase = createServerComponentClient({ cookies })

  const { data: instruments, error } = await supabase
    .from("instruments")
    .select()

  if (error) {
    return <pre>Error: {error.message}</pre>
  }

  return <pre>{JSON.stringify(instruments, null, 2)}</pre>
}
