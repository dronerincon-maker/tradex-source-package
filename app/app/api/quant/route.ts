import { quantGateway, isLocalRequest } from '@/packages/quant-workbench/server'
import { getViewer } from '@/lib/auth/server'
export const runtime='nodejs'
export const dynamic='force-dynamic'
async function handle(request:Request){return quantGateway(request,isLocalRequest(request)?null:(await getViewer())?.userId??null)}
export {handle as GET,handle as POST,handle as DELETE}
