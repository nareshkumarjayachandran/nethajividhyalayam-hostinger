import { cleanup,fireEvent,render,screen,waitFor } from '@testing-library/react';
import { afterEach,beforeAll,expect,it,vi } from 'vitest';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import DailyAutomationPanel from '@/components/celebration/DailyAutomationPanel';
import { checkMetaAccess } from '../../supabase/functions/test-daily-broadcast/checks';
const {invoke}=vi.hoisted(()=>({invoke:vi.fn()}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{functions:{invoke},from:()=>({select:()=>({order:async()=>({data:[],error:null})})})}}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
beforeAll(()=>{Object.defineProperty(AbortSignal,'timeout',{configurable:true,value:()=>new AbortController().signal});});
const initial={data:{settings:{enabled:true,categories:['daily'],platforms:['facebook','instagram'],website:true,language:'en',broadcast_hour:4},runs:[],today:[]},error:null};
it('manual test uses only the testing endpoint and shows results without publishing',async()=>{
 invoke.mockResolvedValueOnce(initial).mockResolvedValueOnce({data:{checkedAt:'2026-12-31T07:00:00Z',message:'Testing only — nothing published.',checks:[{label:'Facebook',status:'fail',detail:'Access token expired.'}]},error:null});
 render(<QueryClientProvider client={new QueryClient()}><DailyAutomationPanel/></QueryClientProvider>);
 fireEvent.click(await screen.findByRole('button',{name:'Test Daily Auto-Broadcast'}));
 expect(await screen.findByRole('status',{name:'Daily broadcast test results'})).toHaveTextContent('Access token expired.');
 expect(invoke.mock.calls).toEqual([['daily-celebration-broadcast',{body:{action:'status'}}],['test-daily-broadcast',{body:{action:'test'}}]]);
 fireEvent.click(screen.getByRole('button',{name:'Hide results'}));expect(screen.queryByRole('status',{name:'Daily broadcast test results'})).not.toBeInTheDocument();
});
it('failed test can be retried without invoking run or save',async()=>{
 invoke.mockResolvedValueOnce(initial).mockResolvedValueOnce({error:new Error('network')}).mockResolvedValueOnce({data:{checkedAt:new Date().toISOString(),message:'Testing only',checks:[]}});
 render(<QueryClientProvider client={new QueryClient()}><DailyAutomationPanel/></QueryClientProvider>);
 fireEvent.click(await screen.findByRole('button',{name:'Test Daily Auto-Broadcast'}));expect(await screen.findByRole('alert')).toHaveTextContent('Could not complete');
 fireEvent.click(screen.getByRole('button',{name:'Test Daily Auto-Broadcast'}));await screen.findByRole('status',{name:'Daily broadcast test results'});
 expect(invoke.mock.calls.slice(1).every(([name])=>name==='test-daily-broadcast')).toBe(true);
});
it('locks the test against duplicate requests while checking',async()=>{
 invoke.mockResolvedValueOnce(initial).mockImplementationOnce(()=>new Promise(()=>{}));
 render(<QueryClientProvider client={new QueryClient()}><DailyAutomationPanel/></QueryClientProvider>);
 const button=await screen.findByRole('button',{name:'Test Daily Auto-Broadcast'});fireEvent.click(button);expect(button).toBeDisabled();fireEvent.click(button);expect(invoke).toHaveBeenCalledTimes(2);
});
it('Meta checks use only GET and do not expose token or claim delivery success',async()=>{
 const request=vi.fn().mockResolvedValue(new Response(JSON.stringify({id:'1527636107094348'})));
 const result=await checkMetaAccess('facebook','1527636107094348','test-token-long-enough-123',request);
 expect(request.mock.calls[0][1].method).toBe('GET');expect(result.status).toBe('pass');expect(result.detail).toContain('not tested');expect(JSON.stringify(result)).not.toContain('test-token');
});
it('rejects personal token identity, expiry, invalid config and network errors honestly',async()=>{
 expect((await checkMetaAccess('facebook','1527636107094348','test-token-long-enough-123',vi.fn().mockResolvedValue(new Response(JSON.stringify({id:'999999'}))))).status).toBe('fail');
 expect((await checkMetaAccess('instagram','123456','test-token-long-enough-123',vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code:190}}),{status:400})))).detail).toContain('expired');
 const request=vi.fn();expect((await checkMetaAccess('facebook','','',request)).status).toBe('fail');expect(request).not.toHaveBeenCalled();
 expect((await checkMetaAccess('instagram','123456','test-token-long-enough-123',vi.fn().mockRejectedValue(new Error('network')))).status).toBe('fail');
});
