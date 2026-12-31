export type TestCheck = { label: string; status: 'pass' | 'warning' | 'fail'; detail: string };
export async function checkMetaAccess(platform: 'facebook' | 'instagram', id: string, token: string, request: typeof fetch = fetch): Promise<TestCheck> {
 const label = platform === 'facebook' ? 'Facebook' : 'Instagram';
 if (!/^\d{5,30}$/.test(id) || token.length < 20 || /\s/.test(token)) return {label,status:'fail',detail:'Saved account ID or access token is missing or invalid.'};
 try {
  const response = await request(`https://graph.facebook.com/v21.0/${platform === 'facebook' ? 'me' : id}?fields=id`, {method:'GET',redirect:'error',headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(12000)});
  const data = await response.json().catch(()=>null);
  if (!response.ok || !data?.id) return {label,status:'fail',detail:data?.error?.code === 190 ? 'Access token expired or invalid. Update the saved Page access token.' : 'Meta rejected the access check. Check account ID, token and permissions.'};
  if (platform === 'facebook' && data.id !== id) return {label,status:'fail',detail:'The token does not identify the saved Facebook Page. Save that Page’s access token, not a personal User token.'};
  return {label,status:'pass',detail:'Saved account access verified. Publishing permissions and actual delivery are not tested by this read-only check.'};
 } catch {return {label,status:'fail',detail:'Meta access check could not finish. Try Test again.'};}
}
