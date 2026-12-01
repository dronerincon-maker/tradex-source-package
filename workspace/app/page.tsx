import { redirect } from 'next/navigation'

/** The workspace is the product. The marketing funnels live in tradex-os. */
export default function Root() {
  redirect('/app')
}
